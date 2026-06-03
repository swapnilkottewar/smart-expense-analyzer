import sqlite3
from pathlib import Path


DATABASE_PATH = Path(__file__).resolve().parents[2] / "database" / "expenses.db"


def ensure_expenses_user_id_column(connection):
    columns = connection.execute("PRAGMA table_info(expenses)").fetchall()
    column_names = {column["name"] for column in columns}

    if "user_id" not in column_names:
        connection.execute("ALTER TABLE expenses ADD COLUMN user_id INTEGER")
        connection.commit()


def get_monthly_total_spending(user_id=None):
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    ensure_expenses_user_id_column(connection)

    params = ()
    user_filter = ""

    if user_id is not None:
        user_filter = "WHERE user_id = ?"
        params = (user_id,)

    monthly_rows = connection.execute(
        f"""
        SELECT
            SUBSTR(date, 1, 7) AS month,
            ROUND(SUM(ABS(amount)), 2) AS total
        FROM expenses
        {user_filter}
        GROUP BY SUBSTR(date, 1, 7)
        ORDER BY month
        """,
        params,
    ).fetchall()

    connection.close()

    return [
        {
            "month": row["month"],
            "total": row["total"],
        }
        for row in monthly_rows
    ]


if __name__ == "__main__":
    print(get_monthly_total_spending())
