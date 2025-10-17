from flask import Blueprint, request, jsonify, send_file, abort
import pandas as pd
import joblib
import os
import random

attrition_bp = Blueprint("attrition", __name__)

# Paths
BASE = os.path.dirname(__file__)
MODEL_PATH = os.path.join(BASE, "ml", "attrition_model.pkl")
CSV_REPORT_PATH = os.path.join(BASE, "csv", "attrition_risk_report.csv")
PLOTS_DIR = os.path.join(BASE, "ml", "plots")

# Load model if available
try:
    model = joblib.load(MODEL_PATH) if os.path.exists(MODEL_PATH) else None
except Exception as e:
    print("⚠️ Warning: Could not load model:", e)
    model = None

# --------------------------
# Prediction route
# --------------------------
@attrition_bp.route("/predict", methods=["POST"])
def predict_attrition():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error":"Empty JSON payload"}), 400

        df = pd.DataFrame(data)
        results = []

        if model:  # real predictions
            probs = model.predict_proba(df)[:, 1] * 100
            for i, p in enumerate(probs):
                risk = round(float(p), 2)
                safe = round(100 - risk, 2)
                status = (
                    "High Risk 🔴" if risk >= 70
                    else "Moderate 🟡" if risk >= 30
                    else "Safe 🟢"
                )
                results.append({
                    "employee_index": i + 1,
                    "risk_percent": risk,
                    "safe_percent": safe,
                    "status": status
                })
        else:  # mock data
            for i in range(len(df)):
                risk = round(random.uniform(5, 95), 2)
                safe = round(100 - risk, 2)
                status = (
                    "High Risk 🔴" if risk >= 70
                    else "Moderate 🟡" if risk >= 30
                    else "Safe 🟢"
                )
                results.append({
                    "employee_index": i + 1,
                    "risk_percent": risk,
                    "safe_percent": safe,
                    "status": status
                })

        return jsonify(results)

    except Exception as e:
        return jsonify({"error": str(e)}), 400

# --------------------------
# CSV & JSON reports
# --------------------------
@attrition_bp.route("/report/csv", methods=["GET"])
def download_report_csv():
    if not os.path.exists(CSV_REPORT_PATH):
        return jsonify({"error": "Report CSV not found"}), 404
    return send_file(CSV_REPORT_PATH, as_attachment=True, download_name="attrition_risk_report.csv")

@attrition_bp.route("/report/json", methods=["GET"])
def report_json():
    if not os.path.exists(CSV_REPORT_PATH):
        return jsonify({"error": "Report CSV not found"}), 404
    df = pd.read_csv(CSV_REPORT_PATH)
    return jsonify(df.to_dict(orient="records"))

@attrition_bp.route("/report/top", methods=["GET"])
def report_top_n():
    n = request.args.get("n", default=10, type=int)
    if not os.path.exists(CSV_REPORT_PATH):
        return jsonify({"error": "Report CSV not found"}), 404
    df = pd.read_csv(CSV_REPORT_PATH)
    cols = {c.lower(): c for c in df.columns}
    risk_col = cols.get("risk_percent", None)
    if risk_col is None:
        return jsonify({"error": "risk_percent column not found in report"}), 500
    top = df.sort_values(by=risk_col, ascending=False).head(n)
    return jsonify(top.to_dict(orient="records"))

# --------------------------
# Serve plot images
# --------------------------
@attrition_bp.route("/plots/<path:filename>", methods=["GET"])
def serve_plot(filename):
    if ".." in filename or filename.startswith("/"):
        return abort(400)
    file_path = os.path.join(PLOTS_DIR, filename)
    if not os.path.exists(file_path):
        return jsonify({"error": "Plot not found"}), 404
    if not filename.lower().endswith(".png"):
        return abort(400)
    return send_file(file_path, mimetype="image/png")
