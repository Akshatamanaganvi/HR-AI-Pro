import os
import joblib
import pandas as pd

# Paths
BASE_DIR = os.path.dirname(__file__)
MODEL_PATH = os.path.join(BASE_DIR, "hiring_model.pkl")
DATA_PATH = os.path.join(BASE_DIR, "..", "csv", "sample_hr_data_hiring.csv")
OUTPUT_PATH = os.path.join(BASE_DIR, "..", "csv", "hiring_forecast_report.csv")

# Load model
if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(f"Model not found at {MODEL_PATH}")
model = joblib.load(MODEL_PATH)

# Load data
if not os.path.exists(DATA_PATH):
    raise FileNotFoundError(f"CSV file not found at {DATA_PATH}")
df = pd.read_csv(DATA_PATH)

# Make predictions
df["new_hires_needed"] = model.predict(df)

# Optional: round values if needed
df["new_hires_needed"] = df["new_hires_needed"].round().astype(int)

# Save results
df.to_csv(OUTPUT_PATH, index=False)
print(f"✅ Hiring forecast report saved to: {OUTPUT_PATH}")
print(df.head())
