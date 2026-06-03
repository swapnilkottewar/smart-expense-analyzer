from pathlib import Path

import joblib
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)

try:
    from .train_model import (
        LABEL_ENCODER_PATH,
        MODEL_PATH,
        VECTORIZER_PATH,
        split_dataset,
        load_dataset,
    )
except ImportError:
    from train_model import (
        LABEL_ENCODER_PATH,
        MODEL_PATH,
        VECTORIZER_PATH,
        split_dataset,
        load_dataset,
    )


BASE_DIR = Path(__file__).resolve().parent


def load_artifacts():
    missing_paths = [
        path
        for path in [MODEL_PATH, VECTORIZER_PATH, LABEL_ENCODER_PATH]
        if not path.exists()
    ]

    if missing_paths:
        missing = ", ".join(str(path) for path in missing_paths)
        raise FileNotFoundError(f"Missing model artifact(s): {missing}. Run train_model.py first.")

    return (
        joblib.load(MODEL_PATH),
        joblib.load(VECTORIZER_PATH),
        joblib.load(LABEL_ENCODER_PATH),
    )


def evaluate_category_model():
    data = load_dataset()
    _, x_test, _, y_test = split_dataset(data)
    model, vectorizer, label_encoder = load_artifacts()

    x_test_vectors = vectorizer.transform(x_test)
    y_test_encoded = label_encoder.transform(y_test)
    y_pred_encoded = model.predict(x_test_vectors)
    y_pred = label_encoder.inverse_transform(y_pred_encoded)

    accuracy = accuracy_score(y_test, y_pred)
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_test,
        y_pred,
        average="weighted",
        zero_division=0,
    )
    report = classification_report(
        y_test_encoded,
        y_pred_encoded,
        target_names=label_encoder.classes_,
        zero_division=0,
    )
    matrix = confusion_matrix(y_test_encoded, y_pred_encoded)
    matrix_frame = pd.DataFrame(
        matrix,
        index=[f"actual_{label}" for label in label_encoder.classes_],
        columns=[f"pred_{label}" for label in label_encoder.classes_],
    )

    return {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "classification_report": report,
        "confusion_matrix": matrix_frame,
    }


def main():
    result = evaluate_category_model()

    print("Expense Category Model Evaluation")
    print("=" * 40)
    print(f"Accuracy : {result['accuracy']:.4f}")
    print(f"Precision: {result['precision']:.4f}")
    print(f"Recall   : {result['recall']:.4f}")
    print(f"F1-score : {result['f1']:.4f}")
    print()
    print("Classification Report")
    print("-" * 40)
    print(result["classification_report"])
    print("Confusion Matrix")
    print("-" * 40)
    print(result["confusion_matrix"].to_string())
    print()
    print("Result Notes")
    print("-" * 40)
    print(
        "Accuracy shows the share of correct predictions. Precision and recall "
        "show category quality from different angles, and F1-score balances them. "
        "Review the confusion matrix to see which categories are being mixed up."
    )


if __name__ == "__main__":
    main()
