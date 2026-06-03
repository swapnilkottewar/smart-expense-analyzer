from flask import Blueprint, jsonify, request

from app.db import get_db
from app.routes.user_scope import get_request_user_id
from app.services.budget_service import get_budget_status


budgets_bp = Blueprint("budgets_bp", __name__)


@budgets_bp.get("/budgets")
def get_budgets():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify([])

    db = get_db()
    budgets = db.execute(
        """
        SELECT id, category, monthly_limit
        FROM budgets
        WHERE user_id = ?
        ORDER BY category
        """,
        (user_id,),
    ).fetchall()

    return jsonify([dict(budget) for budget in budgets])


@budgets_bp.get("/budgets/status")
def get_budgets_status():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify([])

    return jsonify(get_budget_status(user_id))


@budgets_bp.post("/budgets")
def save_budget():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    data = request.get_json() or {}
    category = data.get("category")
    monthly_limit = data.get("monthly_limit")

    if not isinstance(category, str) or not category.strip():
        return jsonify({"error": "category must be a non-empty string"}), 400

    try:
        monthly_limit = float(monthly_limit)
    except (TypeError, ValueError):
        return jsonify({"error": "monthly_limit must be a positive number"}), 400

    if monthly_limit <= 0:
        return jsonify({"error": "monthly_limit must be a positive number"}), 400

    category = category.strip()
    db = get_db()
    db.execute(
        """
        INSERT OR REPLACE INTO budgets (
            id,
            user_id,
            category,
            monthly_limit,
            created_at,
            updated_at
        )
        VALUES (
            (SELECT id FROM budgets WHERE user_id = ? AND category = ?),
            ?,
            ?,
            ?,
            COALESCE(
                (SELECT created_at FROM budgets WHERE user_id = ? AND category = ?),
                datetime('now')
            ),
            datetime('now')
        )
        """,
        (
            user_id,
            category,
            user_id,
            category,
            monthly_limit,
            user_id,
            category,
        ),
    )
    db.commit()

    return jsonify(
        {
            "message": "Budget saved",
            "category": category,
            "monthly_limit": monthly_limit,
        }
    )


@budgets_bp.delete("/budgets/<category>")
def delete_budget(category):
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    db = get_db()
    db.execute(
        "DELETE FROM budgets WHERE user_id = ? AND category = ?",
        (user_id, category),
    )
    db.commit()

    return jsonify({"message": "Budget removed"})
