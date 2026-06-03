from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
import io
import calendar
from datetime import datetime
from app.db import get_db

def generate_monthly_report(user_id, month, year):
    """Generate a PDF monthly expense report. Returns bytes."""
    
    db = get_db()
    month_str = f"{year}-{month:02d}"
    month_name = calendar.month_name[month]
    
    # --- fetch data ---
    # Total spending this month
    total_row = db.execute(
        "SELECT COALESCE(SUM(amount), 0) FROM expenses "
        "WHERE user_id=? AND strftime('%Y-%m', date)=?",
        (user_id, month_str)
    ).fetchone()
    total = float(total_row[0])

    # Category breakdown
    categories = db.execute(
        "SELECT category, SUM(amount) as cat_total, COUNT(*) as cnt "
        "FROM expenses WHERE user_id=? AND strftime('%Y-%m', date)=? "
        "GROUP BY category ORDER BY cat_total DESC",
        (user_id, month_str)
    ).fetchall()

    # Top 5 expenses
    top_expenses = db.execute(
        "SELECT title, category, amount, date FROM expenses "
        "WHERE user_id=? AND strftime('%Y-%m', date)=? "
        "ORDER BY amount DESC LIMIT 5",
        (user_id, month_str)
    ).fetchall()

    # Last month comparison
    if month == 1:
        prev_month, prev_year = 12, year - 1
    else:
        prev_month, prev_year = month - 1, year
    prev_month_str = f"{prev_year}-{prev_month:02d}"
    prev_row = db.execute(
        "SELECT COALESCE(SUM(amount), 0) FROM expenses "
        "WHERE user_id=? AND strftime('%Y-%m', date)=?",
        (user_id, prev_month_str)
    ).fetchone()
    prev_total = float(prev_row[0])

    # --- build PDF ---
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        rightMargin=2*cm, leftMargin=2*cm,
        topMargin=2*cm, bottomMargin=2*cm
    )

    styles = getSampleStyleSheet()
    section_style = ParagraphStyle('Section', parent=styles['Normal'],
        fontSize=13, fontName='Helvetica-Bold',
        textColor=colors.HexColor('#1e293b'), spaceBefore=16, spaceAfter=8)
    normal_style = ParagraphStyle('Normal2', parent=styles['Normal'],
        fontSize=10, textColor=colors.HexColor('#334155'))

    story = []

    # Header
    header_data = [
        [Paragraph("Smart Expense Analyzer",
            ParagraphStyle('t', parent=styles['Normal'],
            fontSize=22, fontName='Helvetica-Bold',
            textColor=colors.white, alignment=TA_CENTER))],
        [Paragraph(f"Monthly Report &mdash; {month_name} {year}",
            ParagraphStyle('s', parent=styles['Normal'],
            fontSize=12, textColor=colors.HexColor('#94a3b8'),
            alignment=TA_CENTER))],
        [Paragraph(
            f"Generated on {datetime.now().strftime('%d %b %Y, %I:%M %p')}",
            ParagraphStyle('g', parent=styles['Normal'],
            fontSize=9, textColor=colors.HexColor('#64748b'),
            alignment=TA_CENTER))],
    ]
    header_table = Table(header_data, colWidths=[16.5*cm])
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,0), colors.HexColor('#1e293b')),
        ('BACKGROUND', (0,1), (0,1), colors.HexColor('#1e293b')),
        ('BACKGROUND', (0,2), (0,2), colors.HexColor('#f8fafc')),
        ('TOPPADDING',    (0,0), (0,0), 22),
        ('BOTTOMPADDING', (0,0), (0,0), 6),
        ('TOPPADDING',    (0,1), (0,1), 6),
        ('BOTTOMPADDING', (0,1), (0,1), 22),
        ('TOPPADDING',    (0,2), (0,2), 8),
        ('BOTTOMPADDING', (0,2), (0,2), 8),
        ('LEFTPADDING',  (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 0.4*cm))

    # Summary cards row (as a table)
    diff = total - prev_total
    diff_text = f"▲ INR {diff:,.0f} more" if diff > 0 else f"▼ INR {abs(diff):,.0f} less"
    diff_color = colors.HexColor('#ef4444') if diff > 0 else colors.HexColor('#22c55e')

    summary_data = [
        [Paragraph("Total Spent", ParagraphStyle('c', parent=styles['Normal'],
            fontSize=9, textColor=colors.HexColor('#64748b'), alignment=TA_CENTER)),
         Paragraph("Transactions", ParagraphStyle('c', parent=styles['Normal'],
            fontSize=9, textColor=colors.HexColor('#64748b'), alignment=TA_CENTER)),
         Paragraph("vs Last Month", ParagraphStyle('c', parent=styles['Normal'],
            fontSize=9, textColor=colors.HexColor('#64748b'), alignment=TA_CENTER))],
        [Paragraph(f"INR {total:,.0f}", ParagraphStyle('v', parent=styles['Normal'],
            fontSize=18, fontName='Helvetica-Bold',
            textColor=colors.HexColor('#1e293b'), alignment=TA_CENTER)),
         Paragraph(str(sum(r[2] for r in categories)), ParagraphStyle('v', parent=styles['Normal'],
            fontSize=16, fontName='Helvetica-Bold',
            textColor=colors.HexColor('#1e293b'), alignment=TA_CENTER)),
         Paragraph(diff_text if prev_total > 0 else "No prior data",
            ParagraphStyle('v', parent=styles['Normal'],
            fontSize=12, fontName='Helvetica-Bold',
            textColor=diff_color, alignment=TA_CENTER))],
    ]
    summary_table = Table(summary_data, colWidths=[5.5*cm, 5.5*cm, 5.5*cm])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#f1f5f9')),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('ROWBACKGROUNDS', (0,1), (-1,1), [colors.white]),
        ('LINEABOVE', (0,0), (0,-1), 3, colors.HexColor('#3b82f6')),
        ('LINEABOVE', (1,0), (1,-1), 3, colors.HexColor('#8b5cf6')),
        ('LINEABOVE', (2,0), (2,-1), 3, colors.HexColor('#22c55e')),
        ('ROUNDEDCORNERS', [4]),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 0.5*cm))

    # Category breakdown
    if categories:
        story.append(Paragraph("Spending by Category", section_style))
        cat_data = [[
            Paragraph("Category", ParagraphStyle('h', parent=styles['Normal'],
                fontSize=9, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#64748b'))),
            Paragraph("Transactions", ParagraphStyle('h', parent=styles['Normal'],
                fontSize=9, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#64748b'), alignment=TA_CENTER)),
            Paragraph("Amount (INR)", ParagraphStyle('h', parent=styles['Normal'],
                fontSize=9, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#64748b'), alignment=TA_RIGHT)),
            Paragraph("% of Total", ParagraphStyle('h', parent=styles['Normal'],
                fontSize=9, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#64748b'), alignment=TA_RIGHT)),
        ]]
        for cat, amt, cnt in categories:
            pct = (amt / total * 100) if total > 0 else 0
            cat_data.append([
                Paragraph(cat or "Other", normal_style),
                Paragraph(str(cnt), ParagraphStyle('c', parent=styles['Normal'],
                    fontSize=10, textColor=colors.HexColor('#334155'),
                    alignment=TA_CENTER)),
                Paragraph(f"{amt:,.0f}", ParagraphStyle('r', parent=styles['Normal'],
                    fontSize=10, textColor=colors.HexColor('#334155'),
                    alignment=TA_RIGHT)),
                Paragraph(f"{pct:.1f}%", ParagraphStyle('r', parent=styles['Normal'],
                    fontSize=10, textColor=colors.HexColor('#64748b'),
                    alignment=TA_RIGHT)),
            ])
        # Total row
        cat_data.append([
            Paragraph("TOTAL", ParagraphStyle('tb', parent=styles['Normal'],
                fontSize=10, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#1e293b'))),
            Paragraph(str(sum(r[2] for r in categories)),
                ParagraphStyle('tb', parent=styles['Normal'],
                fontSize=10, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#1e293b'), alignment=TA_CENTER)),
            Paragraph(f"{total:,.0f}", ParagraphStyle('tb', parent=styles['Normal'],
                fontSize=10, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#1e293b'), alignment=TA_RIGHT)),
            Paragraph("100%", ParagraphStyle('tb', parent=styles['Normal'],
                fontSize=10, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#1e293b'), alignment=TA_RIGHT)),
        ])
        cat_table = Table(cat_data, colWidths=[6*cm, 3.5*cm, 4*cm, 3*cm])
        cat_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#f1f5f9')),
            ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor('#f8fafc')),
            ('LINEBELOW', (0,-1), (-1,-1), 1, colors.HexColor('#e2e8f0')),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
            ('INNERGRID', (0,0), (-1,-1), 0.3, colors.HexColor('#f1f5f9')),
            ('TOPPADDING', (0,0), (-1,-1), 8),
            ('BOTTOMPADDING', (0,0), (-1,-1), 8),
            ('LEFTPADDING', (0,0), (-1,-1), 10),
            ('RIGHTPADDING', (0,0), (-1,-1), 10),
            ('ROWBACKGROUNDS', (0,1), (-1,-2),
                [colors.white, colors.HexColor('#fafafa')]),
            ('LINEBEFORE', (0,1), (0,1), 4, colors.HexColor('#3b82f6')),
            ('FONTNAME', (0,-1), (-1,-1), 'Helvetica-Bold'),
            ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor('#f1f5f9')),
            ('LINEABOVE', (0,-1), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ]))
        story.append(cat_table)
        story.append(Spacer(1, 0.5*cm))

    # Top 5 expenses
    if top_expenses:
        story.append(Paragraph("Top 5 Expenses", section_style))
        top_data = [[
            Paragraph("#  Title", ParagraphStyle('h', parent=styles['Normal'],
                fontSize=9, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#64748b'))),
            Paragraph("Category", ParagraphStyle('h', parent=styles['Normal'],
                fontSize=9, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#64748b'))),
            Paragraph("Date", ParagraphStyle('h', parent=styles['Normal'],
                fontSize=9, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#64748b'), alignment=TA_CENTER)),
            Paragraph("Amount (INR)", ParagraphStyle('h', parent=styles['Normal'],
                fontSize=9, fontName='Helvetica-Bold',
                textColor=colors.HexColor('#64748b'), alignment=TA_RIGHT)),
        ]]
        for i, (title, cat, amt, date) in enumerate(top_expenses, 1):
            top_data.append([
                Paragraph(f"{i}.  {str(title)[:32]}", normal_style),
                Paragraph(str(cat or "Other"), normal_style),
                Paragraph(str(date), ParagraphStyle('c', parent=styles['Normal'],
                    fontSize=10, textColor=colors.HexColor('#64748b'),
                    alignment=TA_CENTER)),
                Paragraph(f"{amt:,.0f}", ParagraphStyle('r', parent=styles['Normal'],
                    fontSize=10, textColor=colors.HexColor('#334155'),
                    alignment=TA_RIGHT)),
            ])
        top_table = Table(top_data, colWidths=[6.5*cm, 3.5*cm, 3*cm, 3.5*cm])
        top_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#f1f5f9')),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
            ('INNERGRID', (0,0), (-1,-1), 0.3, colors.HexColor('#f1f5f9')),
            ('TOPPADDING', (0,0), (-1,-1), 8),
            ('BOTTOMPADDING', (0,0), (-1,-1), 8),
            ('LEFTPADDING', (0,0), (-1,-1), 10),
            ('RIGHTPADDING', (0,0), (-1,-1), 10),
            ('ROWBACKGROUNDS', (0,1), (-1,-1),
                [colors.white, colors.HexColor('#fafafa')]),
            ('FONTNAME', (0,1), (0,-1), 'Helvetica-Bold'),
            ('TEXTCOLOR', (0,1), (0,-1), colors.HexColor('#1e293b')),
        ]))
        story.append(top_table)

    # Footer
    story.append(Spacer(1, 0.5*cm))
    footer_table = Table([[
        Paragraph(
            "Generated by Smart Expense Analyzer  •  For personal use only  •  Confidential",
            ParagraphStyle('ft', parent=styles['Normal'],
            fontSize=8, textColor=colors.HexColor('#94a3b8'),
            alignment=TA_CENTER))
    ]], colWidths=[16.5*cm])
    footer_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
    ]))
    story.append(footer_table)

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
