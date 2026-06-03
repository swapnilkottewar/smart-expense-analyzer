from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder


BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "training_data.csv"
MODEL_PATH = BASE_DIR / "model.pkl"
VECTORIZER_PATH = BASE_DIR / "vectorizer.pkl"
LABEL_ENCODER_PATH = BASE_DIR / "label_encoder.pkl"
RANDOM_STATE = 42
TEST_SIZE = 0.2


def load_dataset():
    data = pd.read_csv(DATASET_PATH)
    required_columns = {"description", "category"}

    if not required_columns.issubset(data.columns):
        raise ValueError("training_data.csv must contain description and category columns")

    data = data.dropna(subset=["description", "category"]).copy()
    data["description"] = data["description"].astype(str).str.strip()
    data["category"] = data["category"].astype(str).str.strip()
    data = data[(data["description"] != "") & (data["category"] != "")]

    if data.empty:
        raise ValueError("training_data.csv does not contain any usable rows")

    return data


def split_dataset(data):
    return train_test_split(
        data["description"],
        data["category"],
        test_size=TEST_SIZE,
        random_state=RANDOM_STATE,
        stratify=data["category"],
    )


def train_category_model():
    data = load_dataset()
    x_train, x_test, y_train, y_test = split_dataset(data)

    vectorizer = TfidfVectorizer(
        lowercase=True,
        max_features=5000,
        ngram_range=(1, 2),
        strip_accents="unicode",
    )
    label_encoder = LabelEncoder()

    x_train_vectors = vectorizer.fit_transform(x_train)
    y_train_encoded = label_encoder.fit_transform(y_train)

    model = LogisticRegression(
        C=20,
        max_iter=200,
        random_state=RANDOM_STATE,
    )
    model.fit(x_train_vectors, y_train_encoded)

    joblib.dump(model, MODEL_PATH)
    joblib.dump(vectorizer, VECTORIZER_PATH)
    joblib.dump(label_encoder, LABEL_ENCODER_PATH)

    return {
        "data": data,
        "x_test": x_test,
        "y_test": y_test,
        "model": model,
        "vectorizer": vectorizer,
        "label_encoder": label_encoder,
    }


def main():
    result = train_category_model()

    print("Category model training complete")
    print(f"Rows loaded: {len(result['data'])}")
    print(f"Categories: {', '.join(result['label_encoder'].classes_)}")
    print(f"Model saved to: {MODEL_PATH}")
    print(f"Vectorizer saved to: {VECTORIZER_PATH}")
    print(f"Label encoder saved to: {LABEL_ENCODER_PATH}")


if __name__ == "__main__":
    main()
