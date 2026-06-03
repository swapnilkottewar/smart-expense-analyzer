from flask import Blueprint, jsonify

from app.db import get_db
from app.routes.user_scope import ensure_expenses_user_id_column, get_request_user_id
from app.services.insights_service import generate_insights


analytics_bp = Blueprint("analytics", __name__)


def empty_insights_response():
    return {
        "percentage_change": 0,
        "highest_category": None,
        "trend": "no data",
        "suggestions": [],
    }


@analytics_bp.get("/monthly")
def get_monthly_expenses():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify([])

    db = get_db()
    ensure_expenses_user_id_column(db)
    monthly_totals = db.execute(
        """
        SELECT
            SUBSTR(date, 1, 7) AS month,
            ROUND(SUM(ABS(amount)), 2) AS total
        FROM expenses
        WHERE user_id = ?
        GROUP BY SUBSTR(date, 1, 7)
        ORDER BY month
        """,
        (user_id,),
    ).fetchall()

    return jsonify([dict(row) for row in monthly_totals])


@analytics_bp.get("/categories")
def get_category_expenses():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify([])

    db = get_db()
    ensure_expenses_user_id_column(db)
    category_totals = db.execute(
        """
        SELECT
            category,
            ROUND(SUM(ABS(amount)), 2) AS total,
            ROUND(AVG(confidence), 2) AS confidence
        FROM expenses
        WHERE user_id = ?
        GROUP BY category
        ORDER BY total DESC
        """,
        (user_id,),
    ).fetchall()

    return jsonify([dict(row) for row in category_totals])


@analytics_bp.get("/insights")
def get_smart_insights():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"insights": generate_insights([])})

    db = get_db()
    ensure_expenses_user_id_column(db)
    expenses = db.execute(
        """
        SELECT amount, category, date
        FROM expenses
        WHERE user_id = ?
        ORDER BY date DESC
        """,
        (user_id,),
    ).fetchall()
    category_rows = db.execute(
        """
        SELECT
            category,
            ROUND(SUM(ABS(amount)), 2) AS total
        FROM expenses
        WHERE user_id = ?
        GROUP BY category
        ORDER BY total DESC
        """,
        (user_id,),
    ).fetchall()
    monthly_rows = db.execute(
        """
        SELECT
            SUBSTR(date, 1, 7) AS month,
            ROUND(SUM(ABS(amount)), 2) AS total
        FROM expenses
        WHERE user_id = ?
        GROUP BY SUBSTR(date, 1, 7)
        ORDER BY month
        """,
        (user_id,),
    ).fetchall()
    insights = generate_insights([dict(expense) for expense in expenses])

    if not category_rows:
        return jsonify(
            {
                **empty_insights_response(),
                "insights": insights,
                "suggestions": [insight["message"] for insight in insights],
            }
        )

    total_spending = sum(float(row["total"] or 0) for row in category_rows)
    category_percentages = {
        row["category"]: round((float(row["total"] or 0) / total_spending) * 100, 2)
        for row in category_rows
        if total_spending > 0
    }
    normalized_percentages = {
        category.lower(): percentage
        for category, percentage in category_percentages.items()
    }
    highest_category = category_rows[0]["category"]
    suggestions = []

    if normalized_percentages.get("food", 0) > 40:
        suggestions.append(
            "You are spending a lot on food. Try reducing dining out."
        )

    if normalized_percentages.get("entertainment", 0) > 30:
        suggestions.append(
            "Entertainment expenses are high. Consider limiting subscriptions or outings."
        )

    if normalized_percentages.get("travel", 0) > 25:
        suggestions.append(
            "Travel costs are high. Plan trips more efficiently."
        )

    percentage_change = 0
    trend = "stable"
    if len(monthly_rows) >= 2:
        previous_total = float(monthly_rows[-2]["total"] or 0)
        latest_total = float(monthly_rows[-1]["total"] or 0)

        if previous_total > 0:
            percentage_change = round(
                ((latest_total - previous_total) / previous_total) * 100,
                2,
            )

        if percentage_change > 0:
            trend = "increased"
        elif percentage_change < 0:
            trend = "decreased"

        if percentage_change > 15:
            suggestions.append(
                "Your spending has increased recently. Review your expenses."
            )
    elif len(monthly_rows) == 1:
        trend = "not enough history"

    suggestions = [insight["message"] for insight in insights]

    return jsonify(
        {
            "insights": insights,
            "percentage_change": percentage_change,
            "highest_category": highest_category,
            "trend": trend,
            "suggestions": suggestions,
            "category_percentages": category_percentages,
        }
    )
