import random
from collections import Counter, defaultdict
from datetime import datetime


LOW_DATA_TEMPLATES = [
    "I need a few more expense records before I can give reliable financial insights.",
    "There is not enough spending history yet to spot meaningful patterns.",
    "Add a few more expenses and I can give you more useful recommendations.",
]

TOP_CATEGORY_TEMPLATES = [
    "It looks like a significant portion of your spending goes towards {category}. You might want to review this to improve savings.",
    "You seem to spend a lot on {category}. Reducing it slightly could help you manage your budget better.",
    "{category} is your top expense category right now. Keeping it under control can boost your savings.",
]

HIGH_CATEGORY_TEMPLATES = [
    "{category} is taking up about {percent}% of your expenses. A small adjustment here could make your budget more balanced.",
    "Your {category} spending is a bit concentrated at {percent}%. Reviewing these expenses could uncover quick savings.",
    "{category} currently represents {percent}% of your total spending, so it is worth reviewing first.",
]

HEAVY_CATEGORY_TEMPLATES = [
    "A large share of your money is going into {category}. Try trimming this category by 10-15% and watch the impact.",
    "You are leaning heavily on {category}. Reducing this area by even 10-15% could improve your monthly cash flow.",
    "{category} is one of the best places to look for savings right now. A modest reduction could help your budget breathe.",
]

FREQUENT_CATEGORY_TEMPLATES = [
    "{category} appears often in your expenses. Setting a monthly limit could help you stay in control.",
    "I am seeing frequent {category} transactions. A category budget may help prevent small spends from adding up.",
    "Your {category} expenses show up regularly. Consider tracking this category more closely each month.",
]

INCREASE_TEMPLATES = [
    "Your spending has increased recently. It might be a good idea to track where the extra money is going.",
    "This month is trending higher than the previous one. Reviewing recent purchases could help you spot the cause.",
    "Your expenses are up by about {percent}%. A quick review now can help prevent the increase from becoming a habit.",
]

DECREASE_TEMPLATES = [
    "Great job! Your spending has reduced compared to last month. Keep it up!",
    "Nice progress. You spent less this month, which is a strong sign of better budget control.",
    "Your spending moved down this month. Keeping the same habits can help you build savings momentum.",
]

SAVING_TEMPLATES = [
    "You could potentially save around ₹{amount} per month by cutting down on {category} expenses.",
    "Even a small reduction in {category} spending can lead to noticeable savings over time.",
    "Reducing {category} by around 15% could free up roughly ₹{amount} each month.",
]


def _to_amount(value):
    try:
        return abs(float(value or 0))
    except (TypeError, ValueError):
        return 0


def _to_month(value):
    text = str(value or "").strip()
    if not text:
        return None

    try:
        return datetime.fromisoformat(text[:10]).strftime("%Y-%m")
    except ValueError:
        return text[:7] if len(text) >= 7 else None


def _format_percent(value):
    rounded = round(value, 1)
    return int(rounded) if rounded.is_integer() else rounded


def _format_rupees(value):
    return f"{round(value):,}"


def _message(templates, **values):
    return random.choice(templates).format(**values)


def _insight(message, insight_type, confidence):
    return {
        "message": message,
        "type": insight_type,
        "confidence": round(max(0, min(float(confidence), 1.0)), 2),
    }


def _low_data_insight():
    return _insight(_message(LOW_DATA_TEMPLATES), "info", 0.3)


def generate_insights(expenses):
    if len(expenses or []) < 5:
        return [_low_data_insight()]

    category_totals = defaultdict(float)
    category_counts = Counter()
    monthly_totals = defaultdict(float)

    for expense in expenses:
        amount = _to_amount(expense.get("amount"))
        category = str(expense.get("category") or "Other").strip() or "Other"
        month = _to_month(expense.get("date"))

        category_totals[category] += amount
        category_counts[category] += 1
        if month:
            monthly_totals[month] += amount

    total_spending = sum(category_totals.values())
    if total_spending <= 0 or not category_totals:
        return [_low_data_insight()]

    insights = []
    top_category, top_total = max(category_totals.items(), key=lambda item: item[1])
    top_confidence = top_total / total_spending
    insights.append(
        _insight(
            _message(TOP_CATEGORY_TEMPLATES, category=top_category),
            "info",
            top_confidence,
        )
    )

    for category, amount in sorted(
        category_totals.items(), key=lambda item: item[1], reverse=True
    ):
        percent = (amount / total_spending) * 100
        if percent > 40:
            insights.append(
                _insight(
                    _message(
                        HEAVY_CATEGORY_TEMPLATES,
                        category=category,
                        percent=_format_percent(percent),
                    ),
                    "warning",
                    percent / 100,
                )
            )
            insights.append(
                _insight(
                    _message(
                        HIGH_CATEGORY_TEMPLATES,
                        category=category,
                        percent=_format_percent(percent),
                    ),
                    "warning",
                    0.8,
                )
            )

    frequent_threshold = max(3, round(len(expenses) * 0.3))
    for category, count in category_counts.most_common():
        if count >= frequent_threshold:
            insights.append(
                _insight(
                    _message(FREQUENT_CATEGORY_TEMPLATES, category=category),
                    "suggestion",
                    count / len(expenses),
                )
            )
            break

    sorted_months = sorted(monthly_totals)
    if len(sorted_months) >= 2:
        previous_total = monthly_totals[sorted_months[-2]]
        latest_total = monthly_totals[sorted_months[-1]]

        if previous_total > 0:
            change = ((latest_total - previous_total) / previous_total) * 100
            percent = _format_percent(abs(change))

            if change > 20:
                insights.append(
                    _insight(
                        _message(INCREASE_TEMPLATES, percent=percent),
                        "warning",
                        min(abs(change) / 100, 1.0),
                    )
                )
            elif change < 0:
                insights.append(
                    _insight(
                        _message(DECREASE_TEMPLATES),
                        "suggestion",
                        0.9,
                    )
                )

    savings_amount = top_total * 0.15
    if savings_amount > 0:
        insights.append(
            _insight(
                _message(
                    SAVING_TEMPLATES,
                    amount=_format_rupees(savings_amount),
                    category=top_category,
                ),
                "suggestion",
                min(top_confidence + 0.2, 1.0),
            )
        )

    return sorted(insights, key=lambda insight: insight["confidence"], reverse=True)
