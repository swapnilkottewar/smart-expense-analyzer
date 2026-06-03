from pathlib import Path

import joblib
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import PolynomialFeatures

try:
    from .data_processor import get_monthly_total_spending
except ImportError:
    from data_processor import get_monthly_total_spending


MODEL_PATH = Path(__file__).resolve().parent / "expense_model.pkl"


def prepare_training_data(monthly_data):
    month_indexes = []
    monthly_totals = []

    for index, row in enumerate(monthly_data):
        month_indexes.append([index])
        monthly_totals.append(row["total"])

    return month_indexes, monthly_totals


def train_model(monthly_data):
    month_indexes, monthly_totals = prepare_training_data(monthly_data)

    model = Pipeline(
        [
            ("polynomial_features", PolynomialFeatures(degree=2)),
            ("linear_regression", LinearRegression()),
        ]
    )

    model.fit(month_indexes, monthly_totals)
    return model


def clamp_prediction(predicted_expense, monthly_data):
    last_three_months = monthly_data[-3:]
    recent_totals = [row["total"] for row in last_three_months]
    lower_bound = min(recent_totals) * 0.9
    upper_bound = max(recent_totals) * 1.1

    if predicted_expense < lower_bound:
        return lower_bound

    if predicted_expense > upper_bound:
        return upper_bound

    return predicted_expense


def load_trained_model():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model file not found: {MODEL_PATH}")

    return joblib.load(MODEL_PATH)


def predict_with_model(model, monthly_data):
    if len(monthly_data) < 3:
        raise ValueError("At least 3 months of expense data are required for prediction.")

    next_month_index = [[len(monthly_data)]]
    predicted_expense = model.predict(next_month_index)[0]
    stable_prediction = clamp_prediction(predicted_expense, monthly_data)

    return round(stable_prediction, 2)


def predict_next_month_expense():
    monthly_data = get_monthly_total_spending()
    model = train_model(monthly_data)
    predicted_expense = predict_with_model(model, monthly_data)

    joblib.dump(model, MODEL_PATH)
    return predicted_expense


def main():
    predicted_expense = predict_next_month_expense()
    print(f"Predicted next month's expense: {predicted_expense}")
    print(f"Trained model saved to: {MODEL_PATH}")


if __name__ == "__main__":
    main()
