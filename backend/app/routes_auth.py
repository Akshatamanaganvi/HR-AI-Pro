from flask import Blueprint, request, jsonify
from . import db
from sqlalchemy import text
import jwt
import os
from datetime import datetime, timedelta

auth_bp = Blueprint('auth_bp', __name__)

@auth_bp.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({"error": "Email and password required"}), 400

    print("Login attempt:", email, password)

    user = db.session.execute(
        text("SELECT id, username, email, password_hash, role  FROM users WHERE email = :email"),
        {"email": email}
    ).fetchone()

    print("User fetched from DB:", user)

    if not user:
        return jsonify({"error": "Invalid email or password"}), 401

    user_id, username, db_email, db_password, role = user

    if db_password != password:
        print("Password mismatch")
        return jsonify({"error": "Invalid email or password"}), 401

    print("Password matched")

    payload = {
        "sub": str(user_id),
        "name": username,
        "email": db_email,
        "role": role,
        "exp": datetime.utcnow() + timedelta(hours=12)
    }

    token = jwt.encode(payload, os.getenv("JWT_SECRET_KEY"), algorithm="HS256")

    print("JWT Token created:", token)

    return jsonify({"access_token": token})
