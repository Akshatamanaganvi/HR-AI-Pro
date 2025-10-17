import pandas as pd
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline

def build_preprocessor():
    cat_features = ["department"]
    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_features)
        ],
        remainder="passthrough"
    )
    return preprocessor


def load_data(csv_path):
    """Load and validate hiring forecast data."""
    df = pd.read_csv(csv_path)
    expected = [
        "month", "department", "projects_completed", "attrition_rate",
        "avg_experience_years", "training_hours", "performance_score",
        "current_employees", "new_hires_last_month", "new_hires_needed"
    ]
    for col in expected:
        if col not in df.columns:
            raise ValueError(f"Missing column: {col}")
    return df


def select_features(df):
    features = [
        "month", "department", "projects_completed", "attrition_rate",
        "avg_experience_years", "training_hours", "performance_score",
        "current_employees", "new_hires_last_month"
    ]
    X = df[features]
    y = df["new_hires_needed"]
    return X, y
