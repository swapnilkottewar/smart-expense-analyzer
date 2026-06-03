from flask import Blueprint, current_app, jsonify

from ml.data_processor import get_monthly_total_spending
from ml.predictor import load_trained_model, predict_with_model
from app.routes.user_scope import get_request_user_id


predict_bp = Blueprint("predict", __name__)


@predict_bp.get("/predict")
def predict_expense():
    try:
        user_id = get_request_user_id()
        if user_id is None:
            return jsonify({"error": "user_id is required"}), 400

        model = load_trained_model()
        monthly_data = get_monthly_total_spending(user_id)
        predicted_expense = predict_with_model(model, monthly_data)

        return jsonify({"predicted_expense": predicted_expense})

    except FileNotFoundError:
        return (
            jsonify(
                {
                    "error": "Trained model not found. Run python backend/ml/predictor.py first."
                }
            ),
            404,
        )

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception:
        current_app.logger.exception("Prediction failed")
        return jsonify({"error": "Unable to predict next month's expense"}), 500
