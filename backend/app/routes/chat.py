import logging
from flask import Blueprint, jsonify, request

from app.db import get_db
from app.services.chat_service import analyze_chat

chat_bp = Blueprint("chat_bp", __name__)
logger = logging.getLogger(__name__)


@chat_bp.route("/chat", methods=["POST"])
def chat():
    try:
        # Get request data
        payload = request.get_json(silent=True) or {}
        logger.info("Chat route hit with payload: %s", payload)

        # Extract values properly
        message = (payload.get("message") or "").strip()
        user_id = payload.get("user_id")

        # Validate input
        if not message:
            return jsonify({
                "reply": "Please enter a message.",
                "intent": "unknown",
                "confidence": 0.0
            }), 400

        # Fetch expenses from DB
        expenses = fetch_expenses(user_id)

        # Call chatbot logic
        result = analyze_chat(
            message=message,
            expenses=expenses,
            user_id=user_id
        )

        # Return response
        return jsonify({
            "reply": result.get("reply", "Something went wrong."),
            "intent": result.get("intent", "unknown"),
            "confidence": result.get("confidence", 0.0),
        })

    except Exception as e:
        logger.exception("Chat route failed")
        return jsonify({
            "reply": "Internal server error.",
            "intent": "error",
            "confidence": 0.0
        }), 500


# Helper function to fetch expenses
def fetch_expenses(user_id=None):
    db = get_db()

    query = "SELECT amount, category, date, title FROM expenses"
    params = ()

    if user_id:
        query += " WHERE user_id = ?"
        params = (user_id,)

    query += " ORDER BY date DESC"

    rows = db.execute(query, params).fetchall()
    return [dict(row) for row in rows]