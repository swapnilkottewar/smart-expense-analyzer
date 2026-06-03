import sqlite3

from flask import Blueprint, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from app.db import get_db


auth_bp = Blueprint("auth", __name__)


def ensure_users_table(db):
    db.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            full_name TEXT NOT NULL DEFAULT '',
            age INTEGER DEFAULT NULL,
            gender TEXT DEFAULT NULL,
            email TEXT DEFAULT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        )
        """
    )
    db.commit()

    for col, definition in [
        ("full_name", "TEXT NOT NULL DEFAULT ''"),
        ("age",       "INTEGER DEFAULT NULL"),
        ("gender",    "TEXT DEFAULT NULL"),
        ("email",     "TEXT DEFAULT NULL"),
        ("created_at","TEXT DEFAULT (datetime('now'))"),
    ]:
        try:
            db.execute(f"ALTER TABLE users ADD COLUMN {col} {definition}")
            db.commit()
        except Exception:
            pass  # column already exists, skip


def user_response(user):
    return {
        "id": user["id"],
        "username": user["username"],
        "full_name": user["full_name"] or "",
        "age": user["age"],
        "gender": user["gender"],
        "email": user["email"] or "",
    }


@auth_bp.post("/register")
def register():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip()
    age = data.get("age")
    gender = (data.get("gender") or "").strip() or None
    allowed_genders = {"Male", "Female", "Other", "Prefer not to say"}

    if not username or not password:
        return jsonify({"error": "username and password are required"}), 400

    if not full_name:
        return jsonify({"error": "Full name is required"}), 400

    if not email or "@" not in email or "." not in email:
        return jsonify({"error": "Valid email is required"}), 400

    if age in ("", None):
        age = None
    else:
        try:
            age = int(age)
        except (TypeError, ValueError):
            return jsonify({"error": "Age must be between 13 and 100"}), 400

        if not (13 <= age <= 100):
            return jsonify({"error": "Age must be between 13 and 100"}), 400

    if gender is not None and gender not in allowed_genders:
        return jsonify({"error": "Invalid gender value"}), 400

    db = get_db()
    ensure_users_table(db)

    try:
        cursor = db.execute(
            "INSERT INTO users (username, password, full_name, email, age, gender) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (username, generate_password_hash(password), full_name, email, age, gender),
        )
        db.commit()
    except sqlite3.IntegrityError:
        return jsonify({"error": "Username already exists"}), 409

    user = db.execute("SELECT * FROM users WHERE id = ?", (cursor.lastrowid,)).fetchone()

    return (
        jsonify(
            {
                "message": "User registered successfully",
                "user": user_response(user),
            }
        ),
        201,
    )


@auth_bp.post("/login")
def login():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""

    if not username or not password:
        return jsonify({"error": "username and password are required"}), 400

    db = get_db()
    ensure_users_table(db)
    user = db.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()

    if user is None or not check_password_hash(user["password"], password):
        return jsonify({"error": "Invalid username or password"}), 401

    return jsonify(
        {
            "message": "Login successful",
            "user": user_response(user),
        }
    )
