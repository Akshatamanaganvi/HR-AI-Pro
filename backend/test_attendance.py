# test_attendance.py
import os
import requests
import jwt
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

# ----------------------------
# Load environment variables
load_dotenv()
JWT_SECRET = os.getenv("JWT_SECRET_KEY", "fallback_jwt_secret")
BASE_URL = "http://127.0.0.1:5000/api/attendance/"

# ----------------------------
# Generate a fresh JWT token for user_id=1 (Admin)
payload = {
    "user_id": 1,
    "username": "admin",
    "role_id": 1,   # admin
    "exp": datetime.now(timezone.utc) + timedelta(hours=2)
}
token = jwt.encode(payload, JWT_SECRET, algorithm="HS256")
headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}

print("Using token:", token)

# ----------------------------
# Sample attendance data
attendance_data = {
    "date": "2025-10-07",
    "status": "present",
    "checkin_time": "09:00:00",
    "checkout_time": "17:00:00"
}

# ----------------------------
# GET all attendance
try:
    response = requests.get(BASE_URL, headers=headers)
    print("GET all attendance →", response.status_code, response.json())
except Exception as e:
    print("GET error:", e)

# ----------------------------
# POST - add attendance
try:
    response = requests.post(BASE_URL, headers=headers, json=attendance_data)
    print("POST - Add attendance →", response.status_code, response.json())
except Exception as e:
    print("POST error:", e)

# ----------------------------
# PUT - update attendance
attendance_update = {
    "date": "2025-10-07",
    "status": "remote",
    "checkin_time": "10:00:00",
    "checkout_time": "16:00:00"
}
try:
    response = requests.put(BASE_URL, headers=headers, json=attendance_update)
    print("PUT - Update attendance →", response.status_code, response.json())
except Exception as e:
    print("PUT error:", e)

# ----------------------------
# DELETE - remove attendance
attendance_delete = {
    "date": "2025-10-07"
}
try:
    response = requests.delete(BASE_URL, headers=headers, json=attendance_delete)
    print("DELETE - Remove attendance →", response.status_code, response.json())
except Exception as e:
    print("DELETE error:", e)
