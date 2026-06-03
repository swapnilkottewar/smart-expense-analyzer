from flask import Blueprint, Response, request
from app.routes.user_scope import get_request_user_id
from app.services.pdf_service import generate_monthly_report
from datetime import datetime

reports_bp = Blueprint("reports_bp", __name__)

@reports_bp.route("/reports/monthly-pdf", methods=["GET"])
def download_monthly_report():
    user_id = get_request_user_id()
    if user_id is None:
        from flask import jsonify
        return jsonify({"error": "Unauthorized"}), 401

    try:
        month = int(request.args.get("month", datetime.now().month))
        year  = int(request.args.get("year",  datetime.now().year))
        if not (1 <= month <= 12):
            raise ValueError("Invalid month")
        if not (2000 <= year <= 2100):
            raise ValueError("Invalid year")
    except (ValueError, TypeError):
        from flask import jsonify
        return jsonify({"error": "Invalid month or year"}), 400

    try:
        pdf_bytes = generate_monthly_report(user_id, month, year)
    except Exception as e:
        from flask import jsonify
        return jsonify({"error": f"PDF generation failed: {str(e)}"}), 500

    month_name = __import__('calendar').month_name[month]
    filename = f"expense_report_{month_name}_{year}.pdf"

    return Response(
        pdf_bytes,
        mimetype="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
            "Content-Type": "application/pdf"
        }
    )
