import os
import joblib
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, roc_auc_score
from .utils import build_preprocessor, validate_and_select

BASE_DIR = os.path.dirname(__file__)
MODEL_PATH = os.path.join(BASE_DIR, "attrition_model.pkl")

def load_data(path):
    df = pd.read_csv(path)
    if "left" not in df.columns:
        raise ValueError("CSV must contain 'left' column")
    return df

def train(data_path):
    df = load_data(data_path)
    X = validate_and_select(df)
    y = df["left"].astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    preproc = build_preprocessor()
    model = LogisticRegression(max_iter=500)

    pipeline = Pipeline([
        ("preproc", preproc),
        ("model", model)
    ])

    print("Training model...")
    pipeline.fit(X_train, y_train)

    print("Evaluating...")
    probs = pipeline.predict_proba(X_test)[:, 1]
    print(f"ROC AUC: {roc_auc_score(y_test, probs):.4f}")
    print(classification_report(y_test, pipeline.predict(X_test)))

    joblib.dump(pipeline, MODEL_PATH)
    print(f"Model saved at {MODEL_PATH}")

if __name__ == "__main__":
    csv_path = os.path.join(BASE_DIR, "..", "csv", "sample_hr_data_large.csv")
    train(csv_path)
