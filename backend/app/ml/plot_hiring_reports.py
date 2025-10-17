import os
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# Paths
BASE_DIR = os.path.dirname(__file__)
CSV_REPORT = os.path.join(BASE_DIR, "..", "csv", "hiring_forecast_report.csv")
PLOTS_DIR = os.path.join(BASE_DIR, "plots")

# Create plots directory if it doesn't exist
os.makedirs(PLOTS_DIR, exist_ok=True)

# Load report
df = pd.read_csv(CSV_REPORT)

# --- Bar Chart: New Hires Needed by Department ---
plt.figure(figsize=(10,6))
sns.barplot(x="department", y="new_hires_needed", data=df, estimator=sum, ci=None, palette="viridis")
plt.title("Total New Hires Needed per Department")
plt.ylabel("Total New Hires Needed")
plt.xlabel("Department")
plt.tight_layout()
plt.savefig(os.path.join(PLOTS_DIR, "new_hires_per_department.png"))
plt.close()

# --- Line Chart: New Hires Needed over Months (per Department) ---
plt.figure(figsize=(12,6))
sns.lineplot(x="month", y="new_hires_needed", hue="department", data=df, marker="o")
plt.title("Monthly New Hires Needed per Department")
plt.ylabel("New Hires Needed")
plt.xlabel("Month")
plt.xticks(df["month"].unique())
plt.tight_layout()
plt.savefig(os.path.join(PLOTS_DIR, "monthly_new_hires.png"))
plt.close()

# --- Histogram: Distribution of New Hires Needed ---
plt.figure(figsize=(10,6))
sns.histplot(df["new_hires_needed"], bins=10, kde=True, color="skyblue")
plt.title("Distribution of New Hires Needed")
plt.xlabel("New Hires Needed")
plt.ylabel("Frequency")
plt.tight_layout()
plt.savefig(os.path.join(PLOTS_DIR, "new_hires_distribution.png"))
plt.close()

print(f"📊 Visualizations saved in: {PLOTS_DIR}")
