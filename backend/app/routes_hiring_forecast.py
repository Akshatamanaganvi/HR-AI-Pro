from flask import Blueprint, request, jsonify, send_file, send_from_directory, abort
import pandas as pd
import joblib
import os
import random
import subprocess
import sys

hiring_bp = Blueprint("hiring", __name__)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "ml", "hiring_model.pkl")
CSV_INPUT = os.path.join(os.path.dirname(__file__), "csv", "sample_hr_data_hiring.csv")
CSV_REPORT = os.path.join(os.path.dirname(__file__), "csv", "hiring_forecast_report.csv")
PLOTS_DIR = os.path.join(os.path.dirname(__file__), "ml", "plots")

# Load model
model = None
try:
    if os.path.exists(MODEL_PATH):
        model = joblib.load(MODEL_PATH)
except Exception as e:
    print("⚠️ Warning: Could not load hiring model:", e)
    model = None

# --------------------------
# Predict hiring
# --------------------------
@hiring_bp.route("/predict", methods=["POST"])
def predict_hiring():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "Empty JSON payload"}), 400

        df = pd.DataFrame(data)
        results = []

        if model:  # real predictions
            preds = model.predict(df)
            for i, p in enumerate(preds):
                results.append({
                    "row_index": i + 1,
                    "new_hires_needed": round(float(p), 2)
                })
        else:  # mock data
            for i in range(len(df)):
                new_hires = random.randint(1, 100)
                results.append({
                    "row_index": i + 1,
                    "new_hires_needed": new_hires
                })

        return jsonify(results)

    except Exception as e:
        return jsonify({"error": str(e)}), 400

# --------------------------
# Regenerate report
# --------------------------
@hiring_bp.route("/report/regenerate", methods=["POST"])
def regenerate_report():
    script_path = os.path.join(os.path.dirname(__file__), "ml", "train_hiring_forecast.py")
    if not os.path.exists(script_path):
        return jsonify({"error":"script not found"}), 500

    try:
        proc = subprocess.run([sys.executable, script_path, "--report-only"], capture_output=True, text=True, timeout=300)
        if proc.returncode != 0:
            return jsonify({"error": "generation failed", "stdout": proc.stdout, "stderr": proc.stderr}), 500

        if not os.path.exists(CSV_REPORT):
            return jsonify({"error": "report not found after generation"}), 500

        return send_file(CSV_REPORT, as_attachment=True, download_name="hiring_forecast_report.csv")
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# --------------------------
# JSON report
# --------------------------
@hiring_bp.route("/report/json", methods=["GET"])
def report_json():
    if not os.path.exists(CSV_REPORT):
        # fallback mock data for testing
        mock_data = [
            {"month": "Jan", "new_hires_needed": random.randint(10, 70)},
            {"month": "Feb", "new_hires_needed": random.randint(10, 70)},
            {"month": "Mar", "new_hires_needed": random.randint(10, 70)},
            {"month": "Apr", "new_hires_needed": random.randint(10, 70)},
            {"month": "May", "new_hires_needed": random.randint(10, 70)},
            {"month": "Jun", "new_hires_needed": random.randint(10, 70)},
        ]
        return jsonify(mock_data)

    df = pd.read_csv(CSV_REPORT)
    return jsonify(df.to_dict(orient="records"))

# --------------------------
# Serve static plots
# --------------------------
@hiring_bp.route("/plots/<path:filename>", methods=["GET"])
def serve_plot(filename):
    """Serve plots from the plots directory."""
    filepath = os.path.join(PLOTS_DIR, filename)
    if not os.path.exists(filepath):
        return jsonify({"error": "Plot not found"}), 404
    return send_file(filepath, mimetype="image/png")
