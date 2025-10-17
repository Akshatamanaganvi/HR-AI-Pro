import os
import sys
import argparse
import joblib
import pandas as pd
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score
from utils_hiring import load_hiring_data, select_hiring_features, build_hiring_preprocessor

BASE_DIR = os.path.dirname(__file__)
MODEL_PATH = os.path.join(BASE_DIR, "hiring_model.pkl")
REPORT_PATH = os.path.join(BASE_DIR, "..", "csv", "hiring_forecast_report.csv")

def train(csv_path):
    df = load_hiring_data(csv_path)
    X = select_hiring_features(df)
    y = df["new_hires_needed"].astype(float)

    # simple split (no stratify)
    from sklearn.model_selection import train_test_split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    preproc = build_hiring_preprocessor()
    model = LinearRegression()

    pipeline = Pipeline([
        ("preproc", preproc),
        ("model", model)
    ])

    print("Training hiring forecast model...")
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    print("R2:", r2_score(y_test, y_pred))
    print("MSE:", mean_squared_error(y_test, y_pred))

    joblib.dump(pipeline, MODEL_PATH)
    print("Saved hiring model to:", MODEL_PATH)

    # create report for all rows and save
    preds_all = pipeline.predict(X)
    out = df.copy()
    out["predicted_new_hires_needed"] = [float(round(x,2)) for x in preds_all]
    out.to_csv(REPORT_PATH, index=False)
    print("Saved report to:", REPORT_PATH)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", help="Path to hiring CSV", default=os.path.join(os.path.dirname(__file__), "..", "csv", "sample_hr_data_hiring.csv"))
    parser.add_argument("--report-only", action="store_true", help="Load existing model and generate report only")
    args = parser.parse_args()

    csv_path = os.path.abspath(args.csv)
    if args.report_only:
        if not os.path.exists(MODEL_PATH):
            print("Model not found, please train first.")
            sys.exit(1)
        # load model and generate report
        import joblib
        pipe = joblib.load(MODEL_PATH)
        df = load_hiring_data(csv_path)
        X = select_hiring_features(df)
        preds = pipe.predict(X)
        out = df.copy()
        out["predicted_new_hires_needed"] = [float(round(x,2)) for x in preds]
        out.to_csv(REPORT_PATH, index=False)
        print("Report regenerated to:", REPORT_PATH)
    else:
        train(csv_path)
