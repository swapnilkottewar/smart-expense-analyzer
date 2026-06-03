import sqlite3

from flask import Blueprint, jsonify, request

from app.db import get_db
from app.routes.auth import ensure_users_table, user_response
from app.routes.user_scope import ensure_expenses_user_id_column, get_request_user_id


user_bp = Blueprint("user", __name__)


def get_current_user(db, user_id):
    ensure_users_table(db)
    return db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()


@user_bp.get("/user")
def get_user():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    db = get_db()
    user = get_current_user(db, user_id)
    if user is None:
        return jsonify({"error": "User not found"}), 404

    return jsonify({"user": user_response(user)})


@user_bp.put("/user/update")
def update_user():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip()
    age = data.get("age")
    gender = (data.get("gender") or "").strip() or None

    if not username:
        return jsonify({"error": "username is required"}), 400

    # Build dynamic update query for only provided fields
    updates = ["username = ?"]
    params = [username]

    if full_name:
        updates.append("full_name = ?")
        params.append(full_name)
    if email:
        updates.append("email = ?")
        params.append(email)
    if age is not None:
        updates.append("age = ?")
        params.append(int(age))
    if gender:
        updates.append("gender = ?")
        params.append(gender)

    params.append(user_id)

    db = get_db()
    if get_current_user(db, user_id) is None:
        return jsonify({"error": "User not found"}), 404

    try:
        db.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", params)
        db.commit()
    except sqlite3.IntegrityError:
        return jsonify({"error": "Username already exists"}), 409

    user = get_current_user(db, user_id)
    return jsonify({"message": "Username updated successfully", "user": user_response(user)})


@user_bp.delete("/user/delete")
def delete_user():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    db = get_db()
    if get_current_user(db, user_id) is None:
        return jsonify({"error": "User not found"}), 404

    ensure_expenses_user_id_column(db)
    db.execute("DELETE FROM expenses WHERE user_id = ?", (user_id,))
    db.execute("DELETE FROM users WHERE id = ?", (user_id,))
    db.commit()

    return jsonify({"message": "Account deleted successfully"})
