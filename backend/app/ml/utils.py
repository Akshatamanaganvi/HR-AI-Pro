import pandas as pd
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer

def build_preprocessor():
    cat_features = ["department", "salary_level"]
    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_features)
        ],
        remainder='passthrough'
    )
    return preprocessor

def validate_and_select(df):
    features = ["age","years_at_company","monthly_hours","promotions","satisfaction","department","salary_level"]
    return df[features]
