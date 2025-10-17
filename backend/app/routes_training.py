# app/routes_training.py
from flask import Blueprint, request, jsonify, current_app
from sqlalchemy import text
from functools import wraps
import jwt as _jwt
from datetime import datetime
from email.utils import parsedate_to_datetime

training_bp = Blueprint("training_bp", __name__)

# ----------------- helper to get DB -----------------
def _get_db():
    from . import db
    return db

# ---------------- JWT decorator ----------------
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if request.method == "OPTIONS":
            return jsonify({}), 200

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

        current_user = {
            "user_id": payload.get("sub"),
            "role": payload.get("role"),
        }
        return f(current_user, *args, **kwargs)
    return decorated

# ---------------- GET training programs ----------------
@training_bp.route("/training_programs/", methods=["GET", "OPTIONS"])
@token_required
def get_training_programs(current_user):
    db = _get_db()
    try:
        rows = db.session.execute(text("SELECT * FROM training_programs")).mappings().all()
        return jsonify([dict(r) for r in rows]), 200
    except Exception:
        current_app.logger.exception("GET training_programs failed")
        return jsonify({"error": "Database error"}), 500

# ---------------- POST create training program ----------------
@training_bp.route("/training_programs/", methods=["POST", "OPTIONS"])
@token_required
def create_training_program(current_user):
    role = current_user.get("role")
    if role not in ["admin", "hr"]:
        return jsonify({"error": "Not authorized"}), 403

    db = _get_db()
    data = request.get_json() or {}
    title = data.get("title")
    description = data.get("description", "")
    start_date = data.get("start_date")
    end_date = data.get("end_date")
    capacity = data.get("capacity")
    instructor_name = data.get("instructor_name", "")

    if not title or not start_date or not end_date:
        return jsonify({"error": "title, start_date and end_date are required"}), 400

    try:
        db.session.execute(
            text("""
                INSERT INTO training_programs 
                (title, description, start_date, end_date, capacity, instructor_name)
                VALUES (:title, :description, :start_date, :end_date, :capacity, :instructor_name)
            """),
            {
                "title": title,
                "description": description,
                "start_date": start_date,
                "end_date": end_date,
                "capacity": capacity,
                "instructor_name": instructor_name
            }
        )
        db.session.commit()
        return jsonify({"message": "Training program created"}), 201
    except Exception:
        current_app.logger.exception("POST create training_program failed")
        db.session.rollback()
        return jsonify({"error": "Database error"}), 500

# ---------------- POST enroll in training ----------------
@training_bp.route("/training_participants/", methods=["POST", "OPTIONS"])
@token_required
def enroll_training(current_user):
    db = _get_db()
    user_id = current_user.get("user_id")

    data = request.get_json(silent=True) or {}
    training_id = data.get("training_id")

    if not training_id:
        return jsonify({"error": "training_id required"}), 400

    employee_record = db.session.execute(
        text("SELECT id FROM employees WHERE user_id=:uid"),
        {"uid": user_id}
    ).fetchone()
    if not employee_record:
        return jsonify({"error": "Employee not found"}), 404

    employee_id = employee_record[0]

    try:
        # Check if training exists
        training = db.session.execute(
            text("SELECT * FROM training_programs WHERE id=:tid"), {"tid": training_id}
        ).mappings().first()
        if not training:
            return jsonify({"error": "Training program not found"}), 404

        # Check capacity
        if training["capacity"]:
            enrolled_count = db.session.execute(
                text("SELECT COUNT(*) FROM training_participants WHERE training_id=:tid"),
                {"tid": training_id}
            ).scalar()
            if enrolled_count >= training["capacity"]:
                return jsonify({"error": "Training program capacity reached"}), 400

        # Check if already enrolled
        existing = db.session.execute(
            text("SELECT * FROM training_participants WHERE employee_id=:emp_id AND training_id=:train_id"),
            {"emp_id": employee_id, "train_id": training_id}
        ).first()
        if existing:
            return jsonify({"error": "Employee already enrolled"}), 400

        # Insert enrollment
        db.session.execute(
            text("""
                INSERT INTO training_participants (employee_id, training_id, status, enrolled_at)
                VALUES (:emp_id, :train_id, 'enrolled', :enrolled)
            """),
            {"emp_id": employee_id, "train_id": training_id, "enrolled": datetime.utcnow()}
        )
        db.session.commit()
        return jsonify({"message": "Enrollment successful"}), 201

    except Exception:
        current_app.logger.exception("POST enroll training failed")
        db.session.rollback()
        return jsonify({"error": "Database error"}), 500

# ---------------- GET training reports ----------------
# ---------------- GET training reports (manager sees only team) ----------------
@training_bp.route("/training_reports/", methods=["GET", "OPTIONS"])
@token_required
def get_training_reports(current_user):
    db = _get_db()
    user_id = current_user.get("user_id")
    role = current_user.get("role")

    try:
        if role in ["admin", "hr"]:
            # Admin/HR sees all
            query = text("""
                SELECT tp.id AS participant_id,
                       tp.employee_id,
                       e.name AS employee_name,
                       tp.training_id,
                       tprog.title AS training_name,
                       tp.status,
                       tp.score,
                       tp.enrolled_at
                FROM training_participants tp
                JOIN employees e ON tp.employee_id = e.id
                JOIN training_programs tprog ON tp.training_id = tprog.id
            """)
            rows = db.session.execute(query).mappings().all()

        elif role == "manager":
            # Manager sees only participants of employees reporting to them
            manager_record = db.session.execute(
                text("SELECT id FROM employees WHERE user_id=:uid"),
                {"uid": user_id}
            ).fetchone()
            if not manager_record:
                return jsonify([]), 200
            manager_emp_id = manager_record[0]

            query = text("""
                SELECT tp.id AS participant_id,
                       tp.employee_id,
                       e.name AS employee_name,
                       tp.training_id,
                       tprog.title AS training_name,
                       tp.status,
                       tp.score,
                       tp.enrolled_at
                FROM training_participants tp
                JOIN employees e ON tp.employee_id = e.id
                JOIN training_programs tprog ON tp.training_id = tprog.id
                WHERE e.manager_id=:mgr_id
            """)
            rows = db.session.execute(query, {"mgr_id": manager_emp_id}).mappings().all()

        else:
            # Employee sees only their own enrollments
            employee_record = db.session.execute(
                text("SELECT id FROM employees WHERE user_id=:uid"),
                {"uid": user_id}
            ).fetchone()
            if not employee_record:
                return jsonify([]), 200
            emp_id = employee_record[0]

            query = text("""
                SELECT tp.id AS participant_id,
                       tp.employee_id,
                       e.name AS employee_name,
                       tp.training_id,
                       tprog.title AS training_name,
                       tp.status,
                       tp.score,
                       tp.enrolled_at
                FROM training_participants tp
                JOIN employees e ON tp.employee_id = e.id
                JOIN training_programs tprog ON tp.training_id = tprog.id
                WHERE tp.employee_id=:emp_id
            """)
            rows = db.session.execute(query, {"emp_id": emp_id}).mappings().all()

        return jsonify([dict(r) for r in rows]), 200

    except Exception:
        current_app.logger.exception("GET training reports failed")
        return jsonify({"error": "Database error"}), 500


# ---------------- DELETE training participant ----------------
@training_bp.route("/training_participants/", methods=["DELETE", "OPTIONS"])
@token_required
def delete_training(current_user):
    db = _get_db()
    user_id = current_user.get("user_id")
    role = current_user.get("role")

    data = request.get_json(silent=True) or {}
    participant_id = data.get("participant_id") or data.get("id")
    if not participant_id:
        return jsonify({"error": "participant_id required"}), 400

    try:
        existing = db.session.execute(
            text("SELECT * FROM training_participants WHERE id=:pid"),
            {"pid": participant_id}
        ).mappings().first()
        if not existing:
            return jsonify({"error": "Training participant record not found"}), 404

        if role != "admin" and existing["employee_id"] != int(user_id):
            return jsonify({"error": "Not allowed to delete this record"}), 403

        db.session.execute(
            text("DELETE FROM training_participants WHERE id=:pid"),
            {"pid": participant_id}
        )
        db.session.commit()
        return jsonify({"message": "Training participant deleted"}), 200
    except Exception:
        current_app.logger.exception("DELETE training participant failed")
        db.session.rollback()
        return jsonify({"error": "Database error"}), 500
