import re
import os
import smtplib
from datetime import datetime, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from flask import Blueprint, jsonify, request

from app.db import get_db
from app.routes.auth import ensure_users_table
from app.routes.user_scope import get_request_user_id


contact_bp = Blueprint("contact", __name__)
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def ensure_contact_messages_table(db):
    db.execute(
        """
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    db.commit()


def user_exists(db, user_id):
    ensure_users_table(db)
    return db.execute("SELECT 1 FROM users WHERE id = ?", (user_id,)).fetchone() is not None


def send_contact_email(sender_name, sender_email, message):
    try:
        smtp_user = os.environ.get("SMTP_USER", "")
        smtp_pass = os.environ.get("SMTP_PASS", "")
        to_email = "swapnilkottewar323@gmail.com"

        if not smtp_user or not smtp_pass:
            return

        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"Smart Expense Analyzer - Message from {sender_name}"
        msg["From"] = smtp_user
        msg["To"] = to_email
        msg["Reply-To"] = sender_email or smtp_user

        html_body = f"""
        <div style="font-family:Inter,sans-serif;max-width:520px;margin:0 auto;
                    background:#0f1117;color:#f1f5f9;padding:32px;border-radius:16px">
          <div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);
                      border-radius:12px;padding:20px 24px;margin-bottom:24px">
            <h2 style="margin:0;color:white;font-size:18px">
              New Contact Message
            </h2>
            <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px">
              Smart Expense Analyzer
            </p>
          </div>
          <table style="width:100%;border-collapse:collapse">
            <tr>
              <td style="padding:8px 0;color:#94a3b8;font-size:13px;width:80px">
                From:
              </td>
              <td style="padding:8px 0;color:#f1f5f9;font-size:13px;font-weight:500">
                {sender_name}
              </td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#94a3b8;font-size:13px">Email:</td>
              <td style="padding:8px 0;color:#6366f1;font-size:13px">
                {sender_email or "Not provided"}
              </td>
            </tr>
          </table>
          <div style="background:#1e2435;border:1px solid rgba(255,255,255,0.06);
                      border-radius:12px;padding:16px;margin-top:16px">
            <p style="margin:0 0 8px;color:#94a3b8;font-size:12px;
                      text-transform:uppercase;letter-spacing:0.05em">
              Message
            </p>
            <p style="margin:0;color:#f1f5f9;font-size:14px;line-height:1.6">
              {message}
            </p>
          </div>
          <p style="margin-top:24px;color:#475569;font-size:11px;text-align:center">
            Sent via Smart Expense Analyzer Contact Form
          </p>
        </div>
        """

        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_user, to_email, msg.as_string())
    except Exception as e:
        print(f"Email send failed (non-critical): {e}")


@contact_bp.post("/contact")
def create_contact_message():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    message = (data.get("message") or "").strip()

    if not name or not email or not message:
        return jsonify({"error": "name, email, and message are required"}), 400

    if not EMAIL_PATTERN.match(email):
        return jsonify({"error": "email is invalid"}), 400

    db = get_db()
    if not user_exists(db, user_id):
        return jsonify({"error": "User not found"}), 404

    ensure_contact_messages_table(db)
    created_at = datetime.now(timezone.utc).isoformat()
    cursor = db.execute(
        """
        INSERT INTO contact_messages (name, email, message, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (name, email, message, created_at),
    )
    db.commit()

    try:
        send_contact_email(name, email, message)
    except Exception as e:
        print(f"Email send failed (non-critical): {e}")

    return (
        jsonify(
            {
                "message": "Contact message received",
                "id": cursor.lastrowid,
            }
        ),
        201,
    )
