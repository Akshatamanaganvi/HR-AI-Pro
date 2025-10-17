# plot_risk_reports.py
import os
import pandas as pd
import matplotlib.pyplot as plt

# Paths
BASE = os.path.dirname(os.path.abspath(__file__))
CSV = os.path.join(BASE, "..", "csv", "attrition_risk_report.csv")
OUT_DIR = os.path.join(BASE, "plots")
os.makedirs(OUT_DIR, exist_ok=True)

# Read report
df = pd.read_csv(CSV)

# Ensure risk column exists and numeric
if "risk_percent" not in df.columns:
    # try other variants
    cols = {c.lower(): c for c in df.columns}
    if "risk_percent" in cols:
        df = df.rename(columns={cols["risk_percent"]:"risk_percent"})
    else:
        raise SystemExit("risk_percent column not found. Columns: " + ", ".join(df.columns))

df["risk_percent"] = pd.to_numeric(df["risk_percent"], errors="coerce").fillna(0)

# 1) Histogram of risk_percent
plt.figure(figsize=(8,5))
plt.hist(df["risk_percent"], bins=20)
plt.xlabel("Risk percent")
plt.ylabel("Number of employees")
plt.title("Distribution of Attrition Risk (%)")
plt.grid(axis="y", alpha=0.3)
hist_path = os.path.join(OUT_DIR, "risk_histogram.png")
plt.tight_layout()
plt.savefig(hist_path, dpi=150)
plt.close()

# 2) Top 10 high-risk employees bar chart
top10 = df.sort_values("risk_percent", ascending=False).head(10)
# Use employee_id if exists, otherwise index
label_col = "employee_id" if "employee_id" in top10.columns else None
xlabels = top10[label_col].astype(str) if label_col else top10.index.astype(str)
plt.figure(figsize=(10,6))
plt.bar(xlabels, top10["risk_percent"])
plt.xlabel("Employee ID")
plt.ylabel("Risk percent")
plt.title("Top 10 Highest-Risk Employees")
for idx, val in enumerate(top10["risk_percent"]):
    plt.text(idx, val + 1, f"{val:.1f}%", ha="center")
plt.ylim(0, min(100, top10["risk_percent"].max() + 10))
plt.tight_layout()
bar_path = os.path.join(OUT_DIR, "top10_bar.png")
plt.savefig(bar_path, dpi=150)
plt.close()

print("Saved plots:")
print(" -", hist_path)
print(" -", bar_path)
