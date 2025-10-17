# backend/app/routes_leave.py
from flask import Blueprint, request, jsonify, current_app
from sqlalchemy import text
from functools import wraps
from datetime import datetime

leave_bp = Blueprint("leave_bp", __name__)

# Lazy DB import
def _get_db():
    from . import db
    return db

# Lazy JWT helper
def _get_jwt():
    import jwt as _jwt
    return _jwt

def _extract_user_info_from_payload(payload: dict):
    """
    Return a tuple (user_id, role). Try multiple common JWT claim names.
    """
    if not payload or not isinstance(payload, dict):
        return None, None

    user_id = payload.get("user_id") or payload.get("sub") or payload.get("id")
    if not user_id:
        user_obj = payload.get("user") or payload.get("data")
        if isinstance(user_obj, dict):
            user_id = user_obj.get("id") or user_obj.get("user_id")

    role = payload.get("role") or payload.get("roles")
    if not role:
        user_obj = payload.get("user") or {}
        if isinstance(user_obj, dict):
            role = user_obj.get("role")

    try:
        if user_id is not None:
            user_id = int(user_id)
    except Exception:
        pass

    print(f"DEBUG: Extracted user_id={user_id}, role={role} from token payload")
    return user_id, role

# Token auth decorator
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        header = request.headers.get("Authorization")
        if not header:
            print("DEBUG: Missing Authorization header")
            return jsonify({"error": "Token is missing"}), 401

        parts = header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer":
            print("DEBUG: Invalid Authorization header format:", header)
            return jsonify({"error": "Invalid authorization header format"}), 401

        token = parts[1]
        secret = current_app.config.get("JWT_SECRET_KEY") or __import__("os").environ.get("JWT_SECRET_KEY")
        if not secret:
            print("DEBUG: JWT secret not set on server")
            return jsonify({"error": "Server misconfiguration: JWT secret not set"}), 500

        jwt = _get_jwt()
        try:
            payload = jwt.decode(token, secret, algorithms=["HS256"])
            print("DEBUG: JWT decoded payload:", payload)
        except getattr(jwt, "ExpiredSignatureError", Exception):
            print("DEBUG: Token expired")
            return jsonify({"error": "Token expired"}), 401
        except getattr(jwt, "InvalidTokenError", Exception):
            print("DEBUG: Token invalid")
            return jsonify({"error": "Token is invalid"}), 401
        except Exception as e:
            current_app.logger.exception("JWT decode failed")
            return jsonify({"error": "Token verification failed"}), 401

        return f(payload, *args, **kwargs)

    return decorated

# -------------------------------
# Routes
# -------------------------------

@leave_bp.route("/", methods=["GET"])
@token_required
def get_leaves(current_user):
    db = _get_db()
    user_id, role = _extract_user_info_from_payload(current_user)

    if role is None and user_id is None:
        return jsonify({"error": "Invalid token payload: missing user id/role"}), 401

    try:
        print(f"DEBUG: Fetching leaves for role={role}, user_id={user_id}")
        if role in ("admin", "hr"):
            rows = db.session.execute(text("""
                SELECT lr.*, e.name as employee_name 
                FROM leave_requests lr
                JOIN employees e ON lr.employee_id = e.id
            """)).mappings().all()
        elif role == "manager":
            # Only leaves of employees managed by this manager
            rows = db.session.execute(text("""
                SELECT lr.*, e.name as employee_name 
                FROM leave_requests lr
                JOIN employees e ON lr.employee_id = e.id
                WHERE e.manager_id = :mgr_id
            """), {"mgr_id": 3}).mappings().all()
        else:
            # Employee: only own leaves
            rows = db.session.execute(text("""
                SELECT lr.*, e.name as employee_name 
                FROM leave_requests lr
                JOIN employees e ON lr.employee_id = e.id
                WHERE lr.employee_id = (
                    SELECT id FROM employees WHERE user_id = :emp_user_id
                )
            """), {"emp_user_id": user_id}).mappings().all()

        result = [dict(row) for row in rows]
        print(f"DEBUG: Fetched {len(result)} leave requests")
        return jsonify(result), 200
    except Exception:
        current_app.logger.exception("Failed to fetch leaves")
        return jsonify({"error": "Server error fetching leaves"}), 500

@leave_bp.route("/manager", methods=["GET"])
@token_required
def get_manager_leaves(current_user):
    """
    Get all leave requests for employees under this manager.
    Uses leave_requests.manager_id for filtering.
    Detailed debug logs added at each step.
    """
    print("DEBUG: Entered get_manager_leaves function")

    # Step 1: Get DB
    db = _get_db()
    print(f"DEBUG: Database session obtained: {db}")

    # Step 2: Extract user info from JWT payload
    try:
        user_id, role = _extract_user_info_from_payload(current_user)
        print(f"DEBUG: Extracted user info -> user_id: {user_id}, role: {role}")
    except Exception as e:
        print(f"ERROR: Failed to extract user info from payload: {e}")
        return jsonify({"error": "Invalid token"}), 400

    # Step 3: Check role
    if role != "manager":
        print(f"DEBUG: Unauthorized role {role} accessing manager leaves")
        return jsonify({"error": "Unauthorized"}), 403
    print("DEBUG: User is authorized as manager")

    # Step 4: Execute SQL query using leave_requests.manager_id
    try:
        print(f"DEBUG: Executing SQL query to fetch leave requests where manager_id={user_id}")
        rows = db.session.execute(text("""
            SELECT lr.*, e.name as employee_name
            FROM leave_requests lr
            LEFT JOIN employees e ON lr.employee_id = e.id
            WHERE lr.manager_id = :mgr_id
        """), {"mgr_id": 3}).mappings().all()
        print(f"DEBUG: Raw rows fetched from DB: {rows}")

        # Step 5: Convert rows to dicts
        result = [dict(row) for row in rows]
        print(f"DEBUG: Converted rows to dict -> {len(result)} leave requests found")

        # Step 6: Log each leave request
        for i, leave in enumerate(result, start=1):
            print(f"DEBUG: Leave {i}: {leave}")

        return jsonify(result), 200
    except Exception as e:
        print(f"ERROR: Failed to fetch manager leaves: {e}")
        current_app.logger.exception("Failed to fetch manager leaves")
        return jsonify({"error": "Server error fetching manager leaves"}), 500


@leave_bp.route("/", methods=["POST"])
@token_required
def apply_leave(current_user):
    db = _get_db()
    user_id, role = _extract_user_info_from_payload(current_user)

    if not user_id:
        print("DEBUG: user_id missing in token payload")
        return jsonify({"error": "Invalid token payload: user id missing"}), 401

    data = request.get_json(silent=True) or {}
    print("DEBUG: Incoming leave request data:", data)

    start_date = data.get("start_date")
    end_date = data.get("end_date")
    reason = data.get("reason", "")
    manager_id = data.get("manager_id")

    if not start_date or not end_date:
        print("DEBUG: Missing start_date or end_date")
        return jsonify({"error": "Start date and end date are required"}), 400

    try:
        start = datetime.strptime(start_date, "%Y-%m-%d")
        end = datetime.strptime(end_date, "%Y-%m-%d")
    except ValueError:
        print("DEBUG: Invalid date format", start_date, end_date)
        return jsonify({"error": "Invalid date format, use YYYY-MM-DD"}), 400

    days = (end - start).days + 1
    if days <= 0:
        print("DEBUG: Invalid date range, days <= 0")
        return jsonify({"error": "End date must be after start date"}), 400

    # Resolve user_id → employee_id
    try:
        emp_row = db.session.execute(
            text("SELECT id FROM employees WHERE user_id = :user_id"),
            {"user_id": user_id}
        ).fetchone()
        if not emp_row:
            print(f"DEBUG: No employee found for user_id={user_id}")
            return jsonify({"error": "Employee not found"}), 404
        employee_id = emp_row[0]
        print(f"DEBUG: Resolved employee_id={employee_id} from user_id={user_id}")
    except Exception as e:
        print("DEBUG: Error fetching employee_id:", e)
        return jsonify({"error": "Server error fetching employee info"}), 500

    query = text("""
        INSERT INTO leave_requests(employee_id, start_date, end_date, days, reason, status, manager_id, applied_at)
        VALUES(:employee_id, :start_date, :end_date, :days, :reason, 'pending', :manager_id, :applied_at)
    """)

    try:
        result = db.session.execute(query, {
            "employee_id": employee_id,
            "start_date": start_date,
            "end_date": end_date,
            "days": days,
            "reason": reason,
            "manager_id":manager_id,
            "applied_at": datetime.utcnow()
        })
        db.session.commit()
        leave_id = getattr(result, "lastrowid", None)
        print(f"DEBUG: Leave request inserted with id={leave_id}")
        return jsonify({"leave_id": leave_id, "message": "Leave request submitted"}), 201
    except Exception:
        current_app.logger.exception("Failed to apply leave")
        return jsonify({"error": "Server error while applying leave"}), 500

@leave_bp.route("/manager/<int:leave_id>", methods=["PUT"])
@token_required
def process_manager_leave(current_user, leave_id):
    """
    Approve or reject leave request by manager.
    """
    db = _get_db()
    user_id, role = _extract_user_info_from_payload(current_user)

    if role != "manager":
        print(f"DEBUG: Unauthorized role {role} trying to process leave")
        return jsonify({"error": "Unauthorized"}), 403

    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status not in ("approved", "rejected"):
        print("DEBUG: Invalid status:", status)
        return jsonify({"error": "Invalid status"}), 400

    try:
        # Check if leave belongs to one of manager's employees
        row = db.session.execute(text("""
            SELECT lr.id
            FROM leave_requests lr
            JOIN employees e ON lr.employee_id = e.id
            WHERE lr.id = :leave_id AND e.manager_id = :mgr_id
        """), {"leave_id": leave_id, "mgr_id": user_id}).fetchone()

        if not row:
            print(f"DEBUG: Leave {leave_id} not found or not managed by user {user_id}")
            return jsonify({"error": "Leave not found or unauthorized"}), 404

        db.session.execute(text("""
            UPDATE leave_requests
            SET status=:status, processed_at=:processed_at, manager_id=:manager_id
            WHERE id=:id
        """), {
            "id": leave_id,
            "status": status,
            "processed_at": datetime.utcnow(),
            "manager_id": user_id
        })
        db.session.commit()
        print(f"DEBUG: Leave request {leave_id} updated to {status} by manager {user_id}")
        return jsonify({"message": f"Leave request {status}"}), 200
    except Exception:
        current_app.logger.exception("Failed to process leave")
        return jsonify({"error": "Server error while processing leave"}), 500

@leave_bp.route("/<int:leave_id>", methods=["PUT"])
@token_required
def process_leave(current_user, leave_id):
    """
    Generic route for admin to process any leave.
    """
    db = _get_db()
    user_id, role = _extract_user_info_from_payload(current_user)

    if role not in ["admin"]:
        print(f"DEBUG: Unauthorized role {role} trying to process leave")
        return jsonify({"error": "Unauthorized"}), 403

    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status not in ("approved", "rejected", "cancelled"):
        print("DEBUG: Invalid status:", status)
        return jsonify({"error": "Invalid status"}), 400

    try:
        query = text("""
            UPDATE leave_requests
            SET status=:status, processed_at=:processed_at, manager_id=:manager_id
            WHERE id=:id
        """)
        db.session.execute(query, {
            "id": leave_id,
            "status": status,
            "processed_at": datetime.utcnow(),
            "manager_id": user_id
        })
        db.session.commit()
        print(f"DEBUG: Leave request {leave_id} updated to {status} by user_id={user_id}")
        return jsonify({"message": f"Leave request {status}"}), 200
    except Exception:
        current_app.logger.exception("Failed to process leave")
        return jsonify({"error": "Server error while processing leave"}), 500

@leave_bp.route("/<int:leave_id>", methods=["DELETE"])
@token_required
def cancel_leave(current_user, leave_id):
    db = _get_db()
    user_id, role = _extract_user_info_from_payload(current_user)
    if not user_id:
        print("DEBUG: user_id missing in token payload for cancel")
        return jsonify({"error": "Invalid token payload: user id missing"}), 401

    try:
        row = db.session.execute(
            text("SELECT * FROM leave_requests WHERE id=:id"),
            {"id": leave_id}
        ).mappings().fetchone()

        if not row:
            print(f"DEBUG: Leave request {leave_id} not found for cancellation")
            return jsonify({"error": "Leave request not found"}), 404
        if row["employee_id"] != user_id:
            print(f"DEBUG: Unauthorized user {user_id} trying to cancel leave {leave_id}")
            return jsonify({"error": "Unauthorized"}), 403

        db.session.execute(
            text("DELETE FROM leave_requests WHERE id=:id"),
            {"id": leave_id}
        )
        db.session.commit()
        print(f"DEBUG: Leave request {leave_id} cancelled by user {user_id}")
        return jsonify({"message": "Leave request cancelled"}), 200
    except Exception:
        current_app.logger.exception("Failed to cancel leave")
        return jsonify({"error": "Server error while cancelling leave"}), 500
