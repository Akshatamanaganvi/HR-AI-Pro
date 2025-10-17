import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score, mean_squared_error
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from .utils_hiring import build_preprocessor, load_data, select_features

# File paths
CSV_PATH = r"D:\Hr-Ai-Pro\backend\app\csv\sample_hr_data_hiring.csv"
MODEL_PATH = r"D:\Hr-Ai-Pro\backend\app\ml\hiring_model.pkl"

def train_hiring_model():
    print("🔹 Loading data...")
    df = load_data(CSV_PATH)
    X, y = select_features(df)

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    preprocessor = build_preprocessor()

    # Model
    model = Pipeline([
        ("preprocessor", preprocessor),
        ("regressor", RandomForestRegressor(n_estimators=100, random_state=42))
    ])

    print("🔹 Training model...")
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)

    r2 = r2_score(y_test, y_pred)
    mse = mean_squared_error(y_test, y_pred)
    print(f"✅ R² Score: {r2:.4f}")
    print(f"✅ Mean Squared Error: {mse:.4f}")

    joblib.dump(model, MODEL_PATH)
    print(f"🎯 Model saved at {MODEL_PATH}")

if __name__ == "__main__":
    train_hiring_model()
