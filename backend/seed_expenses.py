import random
import sqlite3
from datetime import date, timedelta

from config import DATABASE_PATH, SCHEMA_PATH


CATEGORIES = {
    "Food": ["Breakfast", "Lunch", "Dinner", "Groceries", "Snacks", "Coffee"],
    "Travel": ["Bus fare", "Train ticket", "Taxi ride", "Fuel", "Parking", "Metro card"],
    "Shopping": ["Clothes", "Shoes", "Accessories", "Electronics", "Home items"],
    "Bills": ["Electricity bill", "Water bill", "Internet bill", "Mobile recharge", "Rent"],
    "Entertainment": ["Movie tickets", "Streaming subscription", "Concert", "Game purchase"],
    "Healthcare": ["Doctor visit", "Medicine", "Health checkup", "Dental care"],
}

CATEGORY_AMOUNT_RANGES = {
    "Food": (50, 700),
    "Travel": (80, 1500),
    "Shopping": (100, 1800),
    "Bills": (300, 2000),
    "Entertainment": (100, 1200),
    "Healthcare": (150, 1800),
}

PAYMENT_METHODS = ["Cash", "Debit Card", "Credit Card", "UPI", "Bank Transfer"]
MIN_RECORD_COUNT = 700
MONTHS_TO_GENERATE = 18
MIN_AMOUNT = 50
MAX_AMOUNT = 2000

SEASONAL_MULTIPLIERS = {
    1: 1.08,
    2: 0.95,
    3: 1.00,
    4: 1.05,
    5: 1.02,
    6: 0.98,
    7: 0.96,
    8: 1.00,
    9: 1.04,
    10: 1.12,
    11: 1.18,
    12: 1.25,
}


def create_expenses_table(connection):
    with open(SCHEMA_PATH, "r", encoding="utf-8") as schema_file:
        connection.executescript(schema_file.read())


def keep_amount_in_range(amount):
    amount = max(MIN_AMOUNT, amount)
    amount = min(MAX_AMOUNT, amount)
    return round(amount, 2)


def random_expense(expense_date, day_number, total_days):
    category = random.choice(list(CATEGORIES.keys()))
    title = random.choice(CATEGORIES[category])
    min_category_amount, max_category_amount = CATEGORY_AMOUNT_RANGES[category]
    base_amount = random.uniform(min_category_amount, max_category_amount)
    trend_multiplier = 1 + (day_number / max(total_days - 1, 1)) * 0.18
    seasonal_multiplier = SEASONAL_MULTIPLIERS[expense_date.month]
    amount = keep_amount_in_range(base_amount * trend_multiplier * seasonal_multiplier)
    payment_method = random.choice(PAYMENT_METHODS)
    description = f"{title} paid using {payment_method}"

    return (
        title,
        amount,
        category,
        payment_method,
        expense_date.strftime("%Y-%m-%d"),
        description,
    )


def generate_expenses():
    today = date.today()
    start_date = today - timedelta(days=MONTHS_TO_GENERATE * 30)
    total_days = (today - start_date).days + 1
    records = []

    for day_number in range(total_days):
        expense_date = start_date + timedelta(days=day_number)
        daily_expense_count = random.randint(1, 2)

        for _ in range(daily_expense_count):
            records.append(random_expense(expense_date, day_number, total_days))

    while len(records) < MIN_RECORD_COUNT:
        random_day = random.randint(0, total_days - 1)
        expense_date = start_date + timedelta(days=random_day)
        records.append(random_expense(expense_date, random_day, total_days))

    random.shuffle(records)
    return records


def insert_expenses(connection, expenses):
    connection.executemany(
        """
        INSERT INTO expenses (title, amount, category, payment_method, date, description)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        expenses,
    )
    connection.commit()


def main():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(DATABASE_PATH)
    create_expenses_table(connection)

    expenses = generate_expenses()
    insert_expenses(connection, expenses)

    connection.close()
    print(f"Inserted {len(expenses)} dummy expenses into {DATABASE_PATH}")


if __name__ == "__main__":
    main()
