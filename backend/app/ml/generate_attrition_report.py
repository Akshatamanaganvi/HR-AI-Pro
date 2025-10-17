# generate_attrition_report.py
import os
import requests
import pandas as pd
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_INPUT = os.path.join(BASE_DIR, "..", "csv", "sample_hr_data_large.csv")
CSV_OUTPUT = os.path.join(BASE_DIR, "..", "csv", "attrition_risk_report.csv")
API_URL = "http://127.0.0.1:5000/api/attrition/predict"

# Features the model expects (must match what you used during training)
MODEL_FEATURES = ["age", "years_at_company", "monthly_hours", "promotions", "satisfaction", "department", "salary_level"]

def main():
    # 1. Load CSV
    if not os.path.exists(CSV_INPUT):
        print("ERROR: input CSV not found at:", CSV_INPUT)
        sys.exit(1)

    df = pd.read_csv(CSV_INPUT)
    # clean column names (remove stray spaces)
    df.columns = df.columns.str.strip()

    # 2. Ensure required columns exist
    missing = [c for c in MODEL_FEATURES if c not in df.columns]
    if missing:
        print("ERROR: The following required columns are missing from CSV:", missing)
        print("CSV columns:", list(df.columns))
        sys.exit(1)

    # 3. Build payload (list of dicts)
    payload = df[MODEL_FEATURES].to_dict(orient="records")

    # 4. Call API
    try:
        resp = requests.post(API_URL, json=payload, timeout=120)
    except requests.exceptions.RequestException as e:
        print("ERROR: Request to API failed:", e)
        sys.exit(1)

    # 5. Check response
    if resp.status_code != 200:
        print("ERROR: API returned status", resp.status_code)
        # print body to help debug
        try:
            print(resp.json())
        except Exception:
            print(resp.text)
        sys.exit(1)

    results = resp.json()
    # basic sanity check
    if not isinstance(results, list) or len(results) != len(payload):
        print("ERROR: Unexpected API response shape. Expected list of length", len(payload))
        print("API output (first 3 items):", results[:3])
        sys.exit(1)

    # 6. Merge and save
    out_df = pd.concat([df.reset_index(drop=True), pd.DataFrame(results)], axis=1)
    out_df.to_csv(CSV_OUTPUT, index=False)
    print("✅ Attrition risk report saved to:", CSV_OUTPUT)
    # show first 5 rows
    print(out_df.head())

if __name__ == "__main__":
    main()
