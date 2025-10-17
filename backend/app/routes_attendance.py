# backend/app/routes_attendance.py
from flask import Blueprint, request, jsonify, current_app
from sqlalchemy import text
from functools import wraps
import traceback

attendance_bp = Blueprint("attendance_bp", __name__)

# Lazy DB import
def _get_db():
    from . import db
    return db

# Lazy JWT helper
def _get_jwt():
    import jwt as _jwt
    return _jwt

# Token auth decorator
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header:
            return jsonify({"error": "Token is missing"}), 401

        parts = header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer":
            return jsonify({"error": "Invalid authorization header format"}), 401

        token = parts[1]
        secret = current_app.config.get("JWT_SECRET_KEY") or __import__("os").environ.get("JWT_SECRET_KEY")
        if not secret:
            return jsonify({"error": "JWT secret not set"}), 500

        jwt = _get_jwt()
        try:
            payload = jwt.decode(token, secret, algorithms=["HS256"])
        except Exception as e:
            return jsonify({"error": "Token invalid or expired", "details": str(e)}), 401

        return f(payload, *args, **kwargs)

    return decorated

# Extract user id and role from payload
def _extract_user_and_role(payload: dict):
    user_id = None
    role = None

    for k in ("user_id", "sub", "id", "userid", "uid"):
        if k in payload:
            try:
                user_id = int(payload[k])
                break
            except:
                try:
                    user_id = int(str(payload[k]))
                    break
                except:
                    pass

    if user_id is None and isinstance(payload.get("user"), dict):
        try:
            user_id = int(payload["user"].get("id"))
        except:
            pass

    for rk in ("role", "role_name", "roles", "role_id"):
        if rk in payload:
            role = payload[rk]
            break

    # numeric role mapping
    if isinstance(role, (int, str)) and str(role).isdigit():
        rid = int(role)
        if rid == 1:
            role = "admin"
        elif rid == 2:
            role = "hr"
        elif rid == 3:
            role = "manager"
        else:
            role = "employee"

    if isinstance(role, (list, tuple)) and len(role) > 0:
        role = role[0]

    if role is not None:
        role = str(role).lower()

    return user_id, role

# GET attendance
# GET attendance
# GET attendance
# GET attendance
@attendance_bp.route("/", methods=["GET"])
@token_required
def get_attendance(current_user):
    db = _get_db()
    try:
        user_id, role = _extract_user_and_role(current_user)

        if not user_id:
            return jsonify({"error": "Invalid token: user id not found"}), 401

        base_sql = """
            SELECT a.id, a.employee_id, COALESCE(e.name, '') AS employee_name,
                   e.user_id AS employee_user_id,
                   a.date, a.status, a.checkin_time, a.checkout_time
            FROM attendance a
            LEFT JOIN employees e ON a.employee_id = e.id
        """

        rows = []

        # Admin / HR -> all records
        if role in ("admin", "hr"):
            q = base_sql + " ORDER BY a.date DESC, a.employee_id"
            rows = db.session.execute(text(q)).mappings().all()

        # Manager -> fetch team + optionally own records
        elif role == "manager":
            mgr_emp_id = None
            try:
                # Map JWT user_id -> employees.user_id
                r = db.session.execute(
                    text("SELECT id FROM employees WHERE user_id = :uid LIMIT 1"), 
                    {"uid": int(user_id)}
                ).fetchone()
                if r:
                    mgr_emp_id = int(r[0])
            except Exception:
                mgr_emp_id = None

            if mgr_emp_id is None:
                return jsonify([]), 200

            # Fetch all employees whose manager_id = mgr_emp_id OR manager himself
            q = base_sql + " WHERE e.manager_id = :mgr_id OR e.id = :mgr_id ORDER BY a.date DESC"
            rows = db.session.execute(text(q), {"mgr_id": mgr_emp_id}).mappings().all()

        # Employee -> only own records
        else:
            emp_id = None
            try:
                r = db.session.execute(
                    text("SELECT id FROM employees WHERE user_id = :uid LIMIT 1"),
                    {"uid": int(user_id)}
                ).fetchone()
                if r:
                    emp_id = int(r[0])
            except Exception:
                emp_id = None

            if emp_id is None:
                return jsonify({"error": "Could not map token user to an employee record"}), 400

            q = base_sql + " WHERE a.employee_id = :emp_id ORDER BY a.date DESC"
            rows = db.session.execute(text(q), {"emp_id": emp_id}).mappings().all()

        result = []
        for r in rows:
            row = dict(r)

            # Convert date to string
            d = row.get("date")
            row["date"] = d.strftime("%Y-%m-%d") if hasattr(d, "strftime") else str(d)

            # Convert check-in/out to string
            ci = row.get("checkin_time")
            co = row.get("checkout_time")
            ci = ci.strftime("%H:%M:%S") if hasattr(ci, "strftime") else (str(ci) if ci else None)
            co = co.strftime("%H:%M:%S") if hasattr(co, "strftime") else (str(co) if co else None)
            row["checkin_time"] = ci
            row["checkout_time"] = co

            # Compute hours as float
            hours = None
            try:
                if ci and co:
                    ci_parts = [int(p) for p in ci.split(":")]
                    co_parts = [int(p) for p in co.split(":")]
                    ci_seconds = ci_parts[0]*3600 + ci_parts[1]*60 + (ci_parts[2] if len(ci_parts) > 2 else 0)
                    co_seconds = co_parts[0]*3600 + co_parts[1]*60 + (co_parts[2] if len(co_parts) > 2 else 0)
                    hours = round(max(0, co_seconds - ci_seconds)/3600, 2)
            except:
                hours = None

            row["hours"] = float(hours) if hours is not None else None

            result.append(row)

        return jsonify(result), 200

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": "Server error fetching attendance", "details": str(e)}), 500
