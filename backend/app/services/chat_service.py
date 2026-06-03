import calendar
import logging
import os
import re
from collections import defaultdict, deque
from datetime import datetime

from app.db import get_db
from app.services.budget_service import check_alerts, get_budget_status
from groq import Groq
from ml.data_processor import get_monthly_total_spending
from ml.predictor import train_model, predict_with_model

logger = logging.getLogger(__name__)

SUPPORTED_INTENTS = {
    "total_expense",
    "highest_category",
    "spending_trend",
    "saving_advice",
    "category_advice",
    "monthly_summary",
    "prediction",
    "greetings",
    "unknown",
}

CATEGORY_ADVICE = {
    "food": "Try planning meals ahead, limiting delivery orders, and setting a weekly dining budget.",
    "shopping": "Set a monthly shopping cap, wait 24 hours before non-essential purchases, and track impulse buys.",
    "travel": "Compare commute options, book earlier when possible, and group errands into fewer trips.",
    "entertainment": "Review subscriptions, pick a fixed entertainment allowance, and prioritize free or low-cost plans.",
    "bills": "Check recurring charges, compare providers, and reduce usage where it makes sense.",
    "health": "Keep preventive expenses planned and compare routine pharmacy or service costs.",
    "education": "Separate required learning costs from optional purchases and budget them monthly.",
}

CHAT_MEMORY = {}
MAX_HISTORY = 8
_chat_history_table_ready = False

_groq_client = None


def get_groq_client():
    global _groq_client
    if _groq_client is None:
        api_key = os.environ.get("GROQ_API_KEY", "")
        if api_key:
            _groq_client = Groq(api_key=api_key)
    return _groq_client


def normalize_query(message):
    text = (message or "").lower().strip()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def detect_intent(query):
    if not query:
        return "unknown", 0.0

    if re.search(r"\b(hi|hello|hey|good morning|good evening)\b", query):
        return "greetings", 0.96

    if any(word in query for word in ["summary", "month summary", "monthly summary", "this month"]):
        return "monthly_summary", 0.9

    if any(word in query for word in ["predict", "forecast", "future", "next month", "upcoming"]):
        return "prediction", 0.9

    if any(word in query for word in ["trend", "increase", "decrease", "changed", "month", "stable"]):
        return "spending_trend", 0.88

    if any(word in query for word in ["save", "saving", "reduce", "cut", "control", "lower"]):
        if any(word in query for word in ["that", "this", "category"]) or extract_category(query):
            return "category_advice", 0.9
        return "saving_advice", 0.88

    if any(word in query for word in ["highest", "most", "largest", "top", "where am i spending"]):
        return "highest_category", 0.92

    if any(word in query for word in ["total", "overall", "spent", "expense", "expenses", "spend"]):
        category = extract_category(query)
        if category:
            return "category_advice", 0.84
        return "total_expense", 0.86

    if extract_category(query):
        return "category_advice", 0.78

    return "unknown", 0.35


def analyze_chat(message, expenses, user_id=None):
    query = normalize_query(message)
    memory_key = str(user_id or "anonymous")
    memory = get_memory(memory_key)
    memory["user_id"] = user_id
    clean_expenses = normalize_expenses(expenses)
    stats = build_stats(clean_expenses)
    budget_status = []
    budget_alerts = []

    try:
        budget_alerts = check_alerts(user_id) if user_id is not None else []
        budget_requested = any(
            keyword in query
            for keyword in ["budget", "alert", "limit", "over budget", "exceeded"]
        )
        if user_id is not None:
            budget_status = get_budget_status(user_id)
        if budget_requested and budget_alerts:
            stats["budget_alerts"] = budget_alerts
    except Exception:
        logger.exception("Unable to load budget status for chat user_id=%s", user_id)

    reply = ask_groq(
        message,
        build_expense_context(stats, budget_status),
        list(memory["recent_conversation"]),
    )
    if reply:
        intent = "llm"
        confidence = 0.99
        update_memory(memory_key, message, reply, intent, stats.get("top_category"))
        return {"reply": reply, "intent": intent, "confidence": confidence}

    intent, confidence = detect_intent(query)
    logger.info("Detected chat intent: %s confidence=%s query=%s", intent, confidence, query)

    if intent == "unknown":
        intent, confidence = infer_follow_up_intent(query, memory, confidence)

    if not clean_expenses and intent != "greetings":
        reply = "I need some expense data before I can analyze your spending. Add a few expenses and ask me again."
        update_memory(memory_key, message, reply, intent, None)
        return {"reply": reply, "intent": intent, "confidence": confidence}

    category = resolve_category(query, stats, memory)

    handlers = {
        "greetings": handle_greeting,
        "total_expense": handle_total_expense,
        "highest_category": handle_highest_category,
        "spending_trend": handle_spending_trend,
        "saving_advice": handle_saving_advice,
        "category_advice": handle_category_advice,
        "monthly_summary": handle_monthly_summary,
        "prediction": handle_prediction,
        "unknown": handle_unknown,
    }

    reply = handlers.get(intent, handle_unknown)(query, stats, category, memory)
    last_category = category or stats.get("top_category")
    update_memory(memory_key, message, reply, intent, last_category)

    return {"reply": reply, "intent": intent, "confidence": round(confidence, 2)}


def build_expense_context(stats, budget_status=None):
    total = stats.get("total", 0)
    expenses = stats.get("expenses", [])
    category_totals = stats.get("category_totals", {})
    monthly_totals = stats.get("monthly_totals", {})
    top_category = stats.get("top_category") or "None"

    lines = [
        f"Total spending: {money(total)}",
        f"Number of transactions: {len(expenses)}",
        "",
        "Categories:",
    ]

    if category_totals:
        sorted_categories = sorted(category_totals.items(), key=lambda item: item[1], reverse=True)
        for category, amount in sorted_categories[:5]:
            lines.append(f"- {category}: {money(amount)} ({percentage(amount, total):.1f}% of total)")
    else:
        lines.append("- No category spending recorded.")

    lines.extend(["", "Monthly totals:"])
    if monthly_totals:
        for month, amount in list(monthly_totals.items())[-6:]:
            lines.append(f"- {format_month(month)}: {money(amount)}")
    else:
        lines.append("- No monthly spending recorded.")

    lines.extend(["", f"Highest spending category: {top_category}"])

    budget_alerts = stats.get("budget_alerts") or []
    if budget_alerts:
        lines.extend(["", "IMPORTANT BUDGET ALERTS:"])
        lines.extend(f"- {alert}" for alert in budget_alerts)

    lines.extend(["", "BUDGET STATUS THIS MONTH:"])
    if budget_status:
        for budget in budget_status:
            lines.append(
                "- {category}: {status}, {percent_used:.1f}% used, "
                "{spent} spent of {monthly_limit} limit, {remaining} remaining".format(
                    category=budget["category"],
                    status=budget["status"],
                    percent_used=budget["percent_used"],
                    spent=money(budget["spent"]),
                    monthly_limit=money(budget["monthly_limit"]),
                    remaining=money(budget["remaining"]),
                )
            )
    else:
        lines.append("BUDGETS: No budgets configured yet.")

    return "\n".join(lines)


def ask_groq(user_message, expense_context, conversation_history):
    client = get_groq_client()
    if client is None:
        return None

    system_prompt = (
        "You are a helpful personal finance assistant for an Indian user. The user's expense data is below. "
        "Answer ONLY finance-related questions using this data. Be concise, friendly, and specific with numbers. "
        "Always show amounts in INR. If asked something unrelated to expenses or finance, politely redirect. "
        "Do not make up data not present below.\n\n"
        f"EXPENSE DATA:\n{expense_context}"
    )
    messages = [{"role": "system", "content": system_prompt}]
    prior_messages = []

    for turn in conversation_history or []:
        user_text = turn.get("user")
        assistant_text = turn.get("assistant")
        if user_text:
            prior_messages.append({"role": "user", "content": user_text})
        if assistant_text:
            prior_messages.append({"role": "assistant", "content": assistant_text})

    messages.extend(prior_messages[-6:])
    messages.append({"role": "user", "content": user_message})

    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=messages,
            max_tokens=300,
            temperature=0.4,
        )
        return response.choices[0].message.content.strip()
    except Exception:
        logger.exception("Groq chat completion failed")
        return None


def ensure_chat_history_table():
    global _chat_history_table_ready
    if _chat_history_table_ready:
        return

    db = get_db()
    db.execute(
        """
        CREATE TABLE IF NOT EXISTS chat_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            role TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        )
        """
    )
    db.commit()
    _chat_history_table_ready = True


def get_memory(memory_key):
    try:
        ensure_chat_history_table()
    except Exception:
        logger.exception("Unable to initialize chat history table")

    if memory_key not in CHAT_MEMORY:
        CHAT_MEMORY[memory_key] = {
            "last_intent": None,
            "last_category": None,
            "user_id": None,
            "recent_conversation": deque(maxlen=MAX_HISTORY),
        }

        try:
            rows = get_db().execute(
                """
                SELECT role, message
                FROM (
                    SELECT role, message, id
                    FROM chat_history
                    WHERE user_id = ?
                    ORDER BY id DESC
                    LIMIT 8
                )
                ORDER BY id ASC
                """,
                (memory_key,),
            ).fetchall()

            pending_user = None
            for row in rows:
                role = row["role"]
                message = row["message"]
                if role == "user":
                    pending_user = message
                elif role == "assistant" and pending_user is not None:
                    CHAT_MEMORY[memory_key]["recent_conversation"].append(
                        {"user": pending_user, "assistant": message}
                    )
                    pending_user = None
        except Exception:
            logger.exception("Unable to load chat history for user_id=%s", memory_key)

    return CHAT_MEMORY[memory_key]


def update_memory(memory_key, message, reply, intent, category):
    memory = get_memory(memory_key)
    memory["last_intent"] = intent
    if category:
        memory["last_category"] = category
    memory["recent_conversation"].append({"user": message, "assistant": reply})

    try:
        ensure_chat_history_table()
        db = get_db()
        db.execute(
            "INSERT INTO chat_history (user_id, role, message) VALUES (?, ?, ?)",
            (memory_key, "user", message),
        )
        db.execute(
            "INSERT INTO chat_history (user_id, role, message) VALUES (?, ?, ?)",
            (memory_key, "assistant", reply),
        )
        db.execute(
            """
            DELETE FROM chat_history
            WHERE user_id = ?
              AND id NOT IN (
                  SELECT id
                  FROM chat_history
                  WHERE user_id = ?
                  ORDER BY id DESC
                  LIMIT 50
              )
            """,
            (memory_key, memory_key),
        )
        db.commit()
    except Exception:
        logger.exception("Unable to persist chat history for user_id=%s", memory_key)


def infer_follow_up_intent(query, memory, confidence):
    last_category = memory.get("last_category")
    if last_category and any(word in query for word in ["that", "this", "it", "there"]):
        if any(word in query for word in ["reduce", "save", "cut", "lower", "control"]):
            return "category_advice", 0.82
        if any(word in query for word in ["trend", "increase", "decrease"]):
            return "spending_trend", 0.78
    return "unknown", confidence


def normalize_expenses(expenses):
    normalized = []
    for expense in expenses or []:
        try:
            amount = float(expense.get("amount") or 0)
        except (TypeError, ValueError):
            amount = 0.0

        if amount <= 0:
            continue

        normalized.append(
            {
                "amount": amount,
                "category": (expense.get("category") or "Other").strip() or "Other",
                "date": parse_date(expense.get("date")),
                "title": expense.get("title") or "Expense",
            }
        )
    return normalized


def parse_date(value):
    if isinstance(value, datetime):
        return value.date()
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d", "%d/%m/%Y"):
        try:
            return datetime.strptime(str(value), fmt).date()
        except (TypeError, ValueError):
            continue
    return None


def build_stats(expenses):
    total = sum(item["amount"] for item in expenses)
    category_totals = defaultdict(float)
    monthly_totals = defaultdict(float)

    for item in expenses:
        category_totals[item["category"]] += item["amount"]
        if item["date"]:
            monthly_totals[item["date"].strftime("%Y-%m")] += item["amount"]

    top_category = max(category_totals, key=category_totals.get) if category_totals else None
    return {
        "expenses": expenses,
        "total": total,
        "category_totals": dict(category_totals),
        "monthly_totals": dict(sorted(monthly_totals.items())),
        "top_category": top_category,
    }


def extract_category(query, known_categories=None):
    category_options = known_categories if known_categories is not None else set(CATEGORY_ADVICE.keys())
    words = set(query.split())

    for category in category_options:
        normalized_category = category.lower()
        if normalized_category in words or normalized_category in query:
            return category

    return None


def resolve_category(query, stats, memory):
    explicit = extract_category(query, set(stats.get("category_totals", {}).keys()))
    if explicit:
        for existing in stats.get("category_totals", {}):
            if existing.lower() == explicit.lower():
                return existing
        return explicit

    if any(word in query.split() for word in ["that", "this", "it"]):
        return memory.get("last_category")

    return None


def handle_greeting(query, stats, category, memory):
    return "Hi. Ask me about your total expenses, highest spending category, spending trends, or how to save more."


def handle_total_expense(query, stats, category, memory):
    return f"Your total recorded expenses are {money(stats['total'])} across {len(stats['expenses'])} transactions."


def handle_highest_category(query, stats, category, memory):
    top = stats["top_category"]
    amount = stats["category_totals"].get(top, 0)
    share = percentage(amount, stats["total"])
    return f"Based on your recent expenses, {top} is currently your highest spending category at {money(amount)}, which is {share:.1f}% of your total spending."


def handle_spending_trend(query, stats, category, memory):
    monthly = stats["monthly_totals"]
    if len(monthly) < 2:
        return "I need expenses from at least two months to describe a reliable spending trend."

    months = list(monthly.keys())
    previous_month, current_month = months[-2], months[-1]
    previous_total = monthly[previous_month]
    current_total = monthly[current_month]
    delta = current_total - previous_total
    change = percentage(abs(delta), previous_total) if previous_total else 0
    current_label = format_month(current_month)
    previous_label = format_month(previous_month)

    if abs(change) < 5:
        return f"Your spending is fairly stable. {current_label} is at {money(current_total)}, compared with {money(previous_total)} in {previous_label}."

    direction = "increased" if delta > 0 else "decreased"
    top = stats["top_category"]
    extra = f" {top} is the biggest contributor right now." if top else ""
    return f"Your spending {direction} by {change:.1f}% in {current_label} compared with {previous_label}.{extra}"


def handle_saving_advice(query, stats, category, memory):
    top = stats["top_category"]
    amount = stats["category_totals"].get(top, 0)
    savings = amount * 0.15
    advice = CATEGORY_ADVICE.get(top.lower(), "Set a clear monthly budget and review small recurring expenses.")
    return f"The fastest saving opportunity is {top}. {advice} Cutting it by 15% would save about {money(savings)}."


def handle_category_advice(query, stats, category, memory):
    selected = category or stats["top_category"]
    amount = stats["category_totals"].get(selected, 0)
    if amount <= 0:
        return f"I do not see recorded spending for {selected} yet. Add a few expenses in that category and I can give better advice."

    share = percentage(amount, stats["total"])
    advice = CATEGORY_ADVICE.get(
        selected.lower(),
        "Review your largest transactions in this category first. Setting a monthly cap and tracking weekly spending can help you stay within budget.",
    )
    return f"{selected} accounts for {money(amount)}, or {share:.1f}% of your spending. {advice}"


def handle_monthly_summary(query, stats, category, memory):
    monthly = stats["monthly_totals"]
    if not monthly:
        return "I need dated expenses before I can summarize monthly spending."

    latest_month = list(monthly.keys())[-1]
    latest_total = monthly[latest_month]
    latest_label = format_month(latest_month)
    category_totals = defaultdict(float)

    for item in stats["expenses"]:
        if item["date"] and item["date"].strftime("%Y-%m") == latest_month:
            category_totals[item["category"]] += item["amount"]

    if not category_totals:
        return f"Your total spending for {latest_label} is {money(latest_total)}."

    top_category = max(category_totals, key=category_totals.get)
    top_amount = category_totals[top_category]
    return f"For {latest_label}, you spent {money(latest_total)}. Your biggest category was {top_category} at {money(top_amount)}."


def handle_prediction(query, stats, category, memory):
    try:
        user_id = memory.get("user_id")
        monthly_data = get_monthly_total_spending(user_id)

        if len(monthly_data) < 3:
            return "I need at least 3 months of expense data to make a reliable prediction. Keep adding expenses and check back later."

        model = train_model(monthly_data)
        predicted = predict_with_model(model, monthly_data)
        return f"Based on your spending trend, I estimate next month's expenses will be around {money(predicted)}. This uses your actual historical pattern from the past {len(monthly_data)} months."
    except ValueError:
        return "I need at least 3 months of expense data to make a reliable prediction. Keep adding expenses and check back later."
    except Exception:
        logger.exception("Fresh ML prediction failed")
        reply = ask_groq(query, build_expense_context(stats), list(memory.get("recent_conversation", [])))
        if reply:
            return reply
        return "I could not generate a prediction right now. Please try again after adding more recent expense data."


def handle_unknown(query, stats, category, memory):
    return "I can help with total expenses, top categories, spending trends, predictions, and saving advice. Try asking where your money is going."


def money(amount):
    return f"INR {amount:,.0f}"


def percentage(part, whole):
    if not whole:
        return 0.0
    return (part / whole) * 100


def format_month(month_key):
    year, month = month_key.split("-")
    return f"{calendar.month_name[int(month)]} {year}"
