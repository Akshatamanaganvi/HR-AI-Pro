# generate_tokens.py
import os
import jwt
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET_KEY", "fallback_jwt_secret")

def generate_token(user_id, username, role_id, hours_valid=2):
    payload = {
        "user_id": user_id,
        "username": username,
        "role_id": role_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=hours_valid)
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm="HS256")
    return token

# ----------------------------
# Example usage

# Admin token (role_id = 1)
admin_token = generate_token(user_id=1, username="admin", role_id=1)
print("Admin token:", admin_token)

# Employee token (role_id = 2)
employee_token = generate_token(user_id=2, username="employee1", role_id=2)
print("Employee token:", employee_token)
