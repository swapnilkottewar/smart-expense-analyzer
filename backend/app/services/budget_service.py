from app.db import get_db


def get_budget_status(user_id):
    db = get_db()
    budgets = db.execute(
        """
        SELECT category, monthly_limit
        FROM budgets
        WHERE user_id = ?
        """,
        (user_id,),
    ).fetchall()

    expenses = db.execute(
        """
        SELECT category, SUM(amount) AS spent
        FROM expenses
        WHERE user_id = ?
          AND strftime('%Y-%m', date) = strftime('%Y-%m', 'now')
        GROUP BY category
        """,
        (user_id,),
    ).fetchall()

    spending_by_category = {
        row["category"]: float(row["spent"] or 0)
        for row in expenses
    }

    statuses = []
    for budget in budgets:
        category = budget["category"]
        monthly_limit = float(budget["monthly_limit"])
        spent = spending_by_category.get(category, 0.0)
        remaining = monthly_limit - spent
        percent_used = round((spent / monthly_limit) * 100, 1)

        if percent_used >= 100:
            status = "exceeded"
        elif percent_used >= 75:
            status = "warning"
        else:
            status = "safe"

        statuses.append(
            {
                "category": category,
                "monthly_limit": monthly_limit,
                "spent": spent,
                "remaining": remaining,
                "percent_used": percent_used,
                "status": status,
            }
        )

    return sorted(statuses, key=lambda item: item["percent_used"], reverse=True)


def check_alerts(user_id):
    alerts = []

    for budget in get_budget_status(user_id):
        status = budget["status"]
        if status not in {"warning", "exceeded"}:
            continue

        category = budget["category"]
        spent = format_inr(budget["spent"])
        monthly_limit = format_inr(budget["monthly_limit"])

        if status == "exceeded":
            alerts.append(
                f"{category}: You've exceeded your budget! "
                f"Spent INR {spent} of INR {monthly_limit} limit"
            )
        else:
            alerts.append(
                f"⚠️ {category}: You've used {budget['percent_used']}% "
                f"of your monthly budget (INR {spent} of INR {monthly_limit})"
            )

    return alerts


def format_inr(amount):
    return f"{round(float(amount)):,.0f}"
