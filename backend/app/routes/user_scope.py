from flask import request


def ensure_expenses_table(db):
    db.execute(
        """
        CREATE TABLE IF NOT EXISTS expenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            payment_method TEXT NOT NULL,
            date TEXT NOT NULL,
            description TEXT,
            confidence REAL,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
        """
    )

    columns = db.execute("PRAGMA table_info(expenses)").fetchall()
    column_names = {column["name"] for column in columns}
    user_id_column = next(
        (column for column in columns if column["name"] == "user_id"),
        None,
    )

    if "user_id" not in column_names:
        db.execute("ALTER TABLE expenses ADD COLUMN user_id INTEGER")
        db.commit()
        columns = db.execute("PRAGMA table_info(expenses)").fetchall()
        column_names = {column["name"] for column in columns}
        user_id_column = next(
            (column for column in columns if column["name"] == "user_id"),
            None,
        )

    if "confidence" not in column_names:
        db.execute("ALTER TABLE expenses ADD COLUMN confidence REAL")
        db.commit()
        columns = db.execute("PRAGMA table_info(expenses)").fetchall()
        column_names = {column["name"] for column in columns}

    required_columns = {
        "id",
        "user_id",
        "title",
        "amount",
        "category",
        "payment_method",
        "date",
        "description",
        "confidence",
    }

    if required_columns.issubset(column_names) and user_id_column["notnull"]:
        return

    db.execute(
        """
        CREATE TABLE IF NOT EXISTS expenses_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            payment_method TEXT NOT NULL,
            date TEXT NOT NULL,
            description TEXT,
            confidence REAL,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
        """
    )
    db.execute("DELETE FROM expenses_new")
    db.execute(
        """
        INSERT INTO expenses_new (
            id, user_id, title, amount, category, payment_method, date, description, confidence
        )
        SELECT
            id, user_id, title, amount, category, payment_method, date, description, confidence
        FROM expenses
        WHERE user_id IS NOT NULL
        """
    )
    db.execute("DROP TABLE expenses")
    db.execute("ALTER TABLE expenses_new RENAME TO expenses")
    db.commit()


def ensure_expenses_user_id_column(db):
    ensure_expenses_table(db)


def get_request_user_id():
    user_id = request.args.get("user_id")

    if user_id is None:
        user_id = request.form.get("user_id")

    if user_id is None and request.is_json:
        user_id = (request.get_json(silent=True) or {}).get("user_id")

    if user_id is None:
        user_id = request.headers.get("X-User-Id") or request.headers.get("User-Id")

    try:
        return int(user_id)
    except (TypeError, ValueError):
        return None
