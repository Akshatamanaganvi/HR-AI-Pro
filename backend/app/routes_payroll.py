# backend/app/routes_payroll.py
from flask import Blueprint, request, jsonify, current_app
from sqlalchemy import text
from functools import wraps
import jwt as _jwt
import json

payroll_bp = Blueprint("payroll_bp", __name__)

def _get_db():
    from . import db
    return db

# JWT decorator
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header:
            return jsonify({"error": "Token is missing"}), 401

        parts = header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer":
            return jsonify({"error": "Invalid authorization header"}), 401

        token = parts[1]
        secret = current_app.config.get("JWT_SECRET_KEY")
        if not secret:
            return jsonify({"error": "Server JWT key not configured"}), 500

        try:
            payload = _jwt.decode(token, secret, algorithms=["HS256"])
        except _jwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired"}), 401
        except _jwt.InvalidTokenError as e:
            return jsonify({"error": "Invalid token: " + str(e)}), 401

        return f(payload, *args, **kwargs)
    return decorated

# GET payrolls
@payroll_bp.route("/", methods=["GET"])
@token_required
def get_payrolls(current_user):
    db = _get_db()
    role_map = {"admin": 1, "hr": 2, "manager": 3, "employee": 4}

    try:
        user_id = int(current_user.get("sub"))  # 'sub' from JWT
        role_str = current_user.get("role", "employee")
        role_id = role_map.get(role_str, 4)
        print(f"Current user ID: {user_id}, Role: {role_str}, Role ID: {role_id}")
    except Exception:
        return jsonify({"error": "Invalid token payload"}), 401

    try:
        # Admin / HR: see all payrolls
        if role_id in (1, 2):
            print("Fetching payrolls for Admin/HR")
            sql = text("""
                SELECT p.id, p.employee_id, e.name AS employee_name, d.name AS department_name,
                       p.period_start, p.period_end, p.net_pay, p.status, p.details
                FROM payroll p
                LEFT JOIN employees e ON p.employee_id = e.id
                LEFT JOIN departments d ON e.department_id = d.id
                ORDER BY p.period_end DESC
            """)
            rows = db.session.execute(sql).mappings().all()
        
        # Employee: see only their payroll
        else:
            print("Fetching payrolls for Employee")
            sql_emp = text("SELECT id FROM employees WHERE user_id = :uid")
            emp_row = db.session.execute(sql_emp, {"uid": user_id}).mappings().fetchone()
            if not emp_row:
                print("No employee record found for this user")
                return jsonify({"payrolls": [], "totalBonus": 0}), 200
            
            employee_id = emp_row["id"]
            print(f"Employee ID: {employee_id}")

            sql = text("""
                SELECT p.id, p.employee_id, e.name AS employee_name, d.name AS department_name,
                       p.period_start, p.period_end, p.net_pay, p.status, p.details
                FROM payroll p
                LEFT JOIN employees e ON p.employee_id = e.id
                LEFT JOIN departments d ON e.department_id = d.id
                WHERE p.employee_id = :emp_id
                ORDER BY p.period_end DESC
            """)
            rows = db.session.execute(sql, {"emp_id": employee_id}).mappings().all()

        # Prepare JSON response
        data = []
        total_bonus = 0
        for r in rows:
            bonus = 0
            if r["details"]:
                try:
                    details = r["details"]
                    if isinstance(details, str):
                        details = json.loads(details)
                    bonus = float(details.get("bonus", 0))
                except Exception as ex:
                    print(f"Error parsing payroll details: {ex}")
                    bonus = 0
            total_bonus += bonus

            data.append({
                "id": r["id"],
                "employeeId": r["employee_id"],
                "employeeName": r["employee_name"] or "",
                "departmentName": r["department_name"] or "",
                "periodStart": r["period_start"].isoformat() if r["period_start"] else "",
                "periodEnd": r["period_end"].isoformat() if r["period_end"] else "",
                "netPay": float(r["net_pay"] or 0),
                "status": r["status"] or "Pending",
                "bonus": bonus,
                "details": r["details"]
            })

        return jsonify({"payrolls": data, "totalBonus": total_bonus}), 200

    except Exception as e:
        current_app.logger.exception("GET payroll failed")
        print(f"Exception occurred: {e}")
        return jsonify({"error": "Database error"}), 500
