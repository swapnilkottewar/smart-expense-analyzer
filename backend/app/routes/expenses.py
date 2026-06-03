import csv
import io
import logging
import re
from datetime import datetime

from flask import Blueprint, Response, current_app, g, jsonify, request

from app.db import get_db
from app.routes.user_scope import ensure_expenses_user_id_column, get_request_user_id
from ml.category_predictor import predict_category

print(" EXPENSES FILE LOADED")


expenses_bp = Blueprint("expenses_bp", __name__)
logger = logging.getLogger(__name__)
LOW_CONFIDENCE_THRESHOLD = 0.6
VALID_CATEGORIES = {
    "Food",
    "Shopping",
    "Travel",
    "Entertainment",
    "Bills",
    "Health",
    "Education",
}


def normalize_column_name(name):
    return re.sub(r"[^a-z0-9]+", " ", (name or "").strip().lower()).strip()


def find_column(fieldnames, keywords):
    normalized = [
        (fieldname, normalize_column_name(fieldname))
        for fieldname in fieldnames
        if fieldname
    ]

    for keyword in keywords:
        normalized_keyword = normalize_column_name(keyword)
        for original, column_name in normalized:
            if normalized_keyword in column_name:
                return original.strip()

    return None


def parse_amount(value):
    text = str(value or "").strip()
    if not text or text in {"-", "--"}:
        raise ValueError("amount is empty")

    is_negative = text.startswith("(") and text.endswith(")")
    cleaned = re.sub(r"[^0-9.\-]", "", text)

    if not cleaned or cleaned in {"-", ".", "-."}:
        raise ValueError("amount is invalid")

    amount = float(cleaned)
    return -abs(amount) if is_negative else amount


def normalize_expense_amount(value):
    return abs(parse_amount(value))


def parse_bank_date(value):
    text = str(value or "").strip()
    if not text:
        raise ValueError("date is empty")

    formats = [
        "%Y-%m-%d",
        "%Y-%m-%d %H:%M:%S",
        "%d-%m-%Y",
        "%d-%m-%Y %H:%M:%S",
        "%m-%d-%Y",
        "%d/%m/%Y",
        "%d/%m/%Y %H:%M:%S",
        "%m/%d/%Y",
        "%Y/%m/%d",
        "%d.%m.%Y",
        "%d %b %Y",
        "%d-%b-%Y",
        "%d %B %Y",
        "%d-%B-%Y",
    ]

    for date_format in formats:
        try:
            return datetime.strptime(text, date_format).strftime("%Y-%m-%d")
        except ValueError:
            continue

    try:
        return datetime.fromisoformat(text).strftime("%Y-%m-%d")
    except ValueError:
        pass

    if " " in text:
        return parse_bank_date(text.split(" ")[0])

    raise ValueError("unsupported date format")


def print_ml_debug(title, result):
    message = f"ML DEBUG: {title} → {result['category']} ({result['confidence']})"
    try:
        print(message)
    except UnicodeEncodeError:
        print(
            f"ML DEBUG: {title} -> {result['category']} "
            f"({result['confidence']})"
        )


def build_upload_row(row, columns, row_number, user_id):
    date = parse_bank_date(row.get(columns["date"], ""))

    if columns["debit"] or columns["credit"]:
        debit_value = row.get(columns["debit"], "") if columns["debit"] else ""
        credit_value = row.get(columns["credit"], "") if columns["credit"] else ""

        if str(debit_value or "").strip():
            amount = normalize_expense_amount(debit_value)
        elif str(credit_value or "").strip():
            raise ValueError("credit row skipped")
        else:
            raise ValueError("debit and credit are empty")
    else:
        amount = normalize_expense_amount(row.get(columns["amount"], ""))

    description = row.get(columns["description"], "") if columns["description"] else ""
    title = row.get(columns["title"], "") if columns["title"] else ""
    payment_method = (
        row.get(columns["payment_method"], "") if columns["payment_method"] else ""
    )

    description = str(description or "").strip()
    title = str(title or description or f"Imported transaction {row_number}").strip()

    csv_category = (
        row.get(columns["category"], "") if columns["category"] else ""
    )
    csv_category = str(csv_category or "").strip().title()
    if csv_category in VALID_CATEGORIES:
        category = csv_category
        confidence = 1.0
    else:
        result = predict_category(title)
        category = result["category"] if result["confidence"] >= 0.22 else "Other"
        confidence = result["confidence"]
        print_ml_debug(title, result)

    if category == "Other":
        logger.warning(
            "Unknown CSV category prediction for row %s: %s confidence=%s",
            row_number,
            title,
            confidence,
        )
    payment_method = str(payment_method or "Unknown").strip()

    return (
        title,
        amount,
        category,
        payment_method,
        date,
        description,
        user_id,
        confidence,
    )


@expenses_bp.get("/expenses")
def get_expenses():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify([])

    db = get_db()
    ensure_expenses_user_id_column(db)
    expenses = db.execute(
        "SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC",
        (user_id,),
    ).fetchall()

    return jsonify([dict(expense) for expense in expenses])


@expenses_bp.route("/expenses/export", methods=["GET"])
def export_expenses():
    conn = get_db()
    user_id = 1

    rows = conn.execute(
        """
        SELECT date, title, category, payment_method, amount
        FROM expenses
        WHERE user_id = ?
        ORDER BY date DESC
        """,
        (user_id,),
    ).fetchall()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["date", "title", "category", "payment_method", "amount"])

    for row in rows:
        writer.writerow(
            [
                row["date"],
                row["title"],
                row["category"],
                row["payment_method"],
                row["amount"],
            ]
        )

    output.seek(0)
    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=expenses.csv"},
    )


@expenses_bp.post("/expenses")
def add_expense():
    data = request.get_json() or {}

    category = (data.get("category") or "").strip()
    title = (data.get("title") or f"{category} expense").strip()
    amount = data.get("amount")
    payment_method = (data.get("payment_method") or "Cash").strip()
    date = data.get("date")
    description = data.get("description", "")
    confidence = data.get("confidence")
    user_id = get_request_user_id()

    if (
        not title
        or amount is None
        or not category
        or not payment_method
        or not date
        or user_id is None
    ):
        return (
            jsonify(
                {
                    "error": "title, amount, category, payment_method, date, and user_id are required"
                }
            ),
            400,
        )

    db = get_db()
    ensure_expenses_user_id_column(db)
    try:
        amount = normalize_expense_amount(amount)
    except ValueError:
        return jsonify({"error": "amount must be a valid number"}), 400

    cursor = db.execute(
        """
        INSERT INTO expenses (title, amount, category, payment_method, date, user_id, description, confidence)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (title, amount, category, payment_method, date, user_id, description, confidence),
    )
    db.commit()

    return jsonify({"message": "Expense added successfully", "id": cursor.lastrowid}), 201


@expenses_bp.post("/expenses/suggest-category")
def suggest_category():
    data = request.get_json() or {}
    title = data.get("title")

    if not isinstance(title, str) or not title.strip():
        return jsonify({"error": "title must be a non-empty string"}), 400

    try:
        result = predict_category(title.strip())
        return jsonify(
            {
                "category": result.get("category"),
                "confidence": result.get("confidence", 0.0),
            }
        )
    except Exception:
        current_app.logger.exception("Category suggestion failed")
        return jsonify({"category": None, "confidence": 0.0})


@expenses_bp.post("/upload")
def upload_expenses():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    upload_file = request.files.get("file")
    if upload_file is None or upload_file.filename == "":
        return jsonify({"error": "CSV file is required"}), 400

    if not upload_file.filename.lower().endswith(".csv"):
        return jsonify({"error": "Only CSV files are supported"}), 400

    try:
        stream = io.TextIOWrapper(upload_file.stream, encoding="utf-8-sig", newline="")
        reader = csv.DictReader(stream)
        fieldnames = reader.fieldnames
    except UnicodeDecodeError:
        return jsonify({"error": "CSV file must be UTF-8 encoded"}), 400
    except csv.Error:
        return jsonify({"error": "CSV file could not be parsed"}), 400

    if not fieldnames:
        return jsonify({"error": "CSV file is empty or missing headers"}), 400

    columns = {
        "date": find_column(fieldnames, ["date", "txn date", "transaction date"]),
        "debit": find_column(fieldnames, ["debit"]),
        "credit": find_column(fieldnames, ["credit"]),
        "amount": find_column(fieldnames, ["amount"]),
        "description": find_column(
            fieldnames,
            ["description", "remarks", "narration"],
        ),
        "title": find_column(fieldnames, ["title"]),
        "category": find_column(fieldnames, ["category"]),
        "payment_method": find_column(
            fieldnames,
            ["payment method", "payment_method"],
        ),
    }

    if not columns["date"]:
        return jsonify({"error": "Could not detect a date column in the CSV"}), 400

    if not columns["amount"] and not columns["debit"] and not columns["credit"]:
        return (
            jsonify(
                {
                    "error": "Could not detect an amount, debit, or credit column in the CSV"
                }
            ),
            400,
        )

    rows = []
    rows_skipped = 0
    try:
        for row_number, row in enumerate(reader, start=2):
            normalized_row = {
                (key.strip() if key else key): (value.strip() if value else "")
                for key, value in row.items()
            }
            try:
                rows.append(build_upload_row(normalized_row, columns, row_number, user_id))
            except ValueError as error:
                rows_skipped += 1
                current_app.logger.warning(
                    "Skipping CSV row %s during upload: %s",
                    row_number,
                    error,
                )
    except UnicodeDecodeError:
        return jsonify({"error": "CSV file must be UTF-8 encoded"}), 400
    except csv.Error:
        return jsonify({"error": "CSV file could not be parsed"}), 400

    if rows:
        db = get_db()
        ensure_expenses_user_id_column(db)
        db.executemany(
            """
            INSERT INTO expenses (title, amount, category, payment_method, date, description, user_id, confidence)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            rows,
        )
        db.commit()

    return jsonify(
        {
            "message": f"Uploaded {len(rows)} records successfully",
            "rows_processed": len(rows),
            "rows_skipped": rows_skipped,
        }
    )


@expenses_bp.delete("/expenses/clear")
def clear_expenses():
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    db = get_db()
    ensure_expenses_user_id_column(db)
    cursor = db.execute("DELETE FROM expenses WHERE user_id = ?", (user_id,))
    db.commit()

    return jsonify(
        {
            "message": "Expense data cleared successfully",
            "rows_deleted": cursor.rowcount,
        }
    )


@expenses_bp.delete("/expenses/<int:expense_id>")
def delete_expense(expense_id):
    user_id = get_request_user_id()
    if user_id is None:
        return jsonify({"error": "user_id is required"}), 400

    db = get_db()
    ensure_expenses_user_id_column(db)
    cursor = db.execute(
        "DELETE FROM expenses WHERE id = ? AND user_id = ?",
        (expense_id, user_id),
    )
    db.commit()

    if cursor.rowcount == 0:
        return jsonify({"error": "Expense not found"}), 404

    return jsonify({"message": "Expense deleted successfully"})

@expenses_bp.route("/test")
def test_route():
    return "EXPENSES ROUTE WORKING"
