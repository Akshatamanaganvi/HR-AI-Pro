# app/routes_reports.py
from flask import Blueprint, request, jsonify, current_app
from sqlalchemy import text
from functools import wraps
import jwt as _jwt
from datetime import datetime

reports_bp = Blueprint("reports_bp", __name__)

def _get_db():
    from . import db
    return db

# Reusable JWT decorator (same pattern as other modules)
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

# -------------------------
# 1) Attendance summary (monthly) - total present days per employee for a month
# Query params: year (YYYY), month (1-12)
@reports_bp.route("/attendance/monthly", methods=["GET"])
@token_required
def attendance_monthly(current_user):
    db = _get_db()
    role_id = int(current_user.get("role_id", 0))
    user_id = int(current_user.get("user_id"))
    year = request.args.get("year")
    month = request.args.get("month")
    if not year or not month:
        return jsonify({"error": "year and month query params required (e.g. ?year=2025&month=10)"}), 400
    try:
        q = text("""
            SELECT
              a.employee_id,
              e.name AS employee_name,
              SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END) AS present_days,
              SUM(CASE WHEN a.status='absent' THEN 1 ELSE 0 END) AS absent_days,
              COUNT(*) AS total_records
            FROM attendance a
            LEFT JOIN employees e ON a.employee_id = e.id
            WHERE YEAR(a.date) = :yr AND MONTH(a.date) = :mo
            GROUP BY a.employee_id
        """)
        if role_id == 1:
            rows = db.session.execute(q, {"yr": int(year), "mo": int(month)}).mappings().all()
        else:
            q2 = text("""
            SELECT
              a.employee_id,
              e.name AS employee_name,
              SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END) AS present_days,
              SUM(CASE WHEN a.status='absent' THEN 1 ELSE 0 END) AS absent_days,
              COUNT(*) AS total_records
            FROM attendance a
            LEFT JOIN employees e ON a.employee_id = e.id
            WHERE YEAR(a.date) = :yr AND MONTH(a.date) = :mo AND a.employee_id = :emp
            GROUP BY a.employee_id
            """)
            rows = db.session.execute(q2, {"yr": int(year), "mo": int(month), "emp": user_id}).mappings().all()
        return jsonify([dict(r) for r in rows]), 200
    except Exception:
        current_app.logger.exception("attendance_monthly failed")
        return jsonify({"error": "Database error"}), 500

# -------------------------
# 2) Late check-ins (simple): returns rows where checkin_time > threshold (e.g. 09:15)
# Query params: date OR year+month
@reports_bp.route("/attendance/late", methods=["GET"])
@token_required
def attendance_late(current_user):
    db = _get_db()
    role_id = int(current_user.get("role_id", 0))
    user_id = int(current_user.get("user_id"))
    cutoff = request.args.get("cutoff", "09:15:00")  # default 9:15am
    # optional date filter:
    date = request.args.get("date")
    try:
        if role_id == 1:
            if date:
                q = text("SELECT a.*, e.name FROM attendance a LEFT JOIN employees e ON a.employee_id=e.id WHERE a.checkin_time > :cutoff AND a.date = :d")
                rows = db.session.execute(q, {"cutoff": cutoff, "d": date}).mappings().all()
            else:
                q = text("SELECT a.*, e.name FROM attendance a LEFT JOIN employees e ON a.employee_id=e.id WHERE a.checkin_time > :cutoff")
                rows = db.session.execute(q, {"cutoff": cutoff}).mappings().all()
        else:
            if date:
                q = text("SELECT a.*, e.name FROM attendance a LEFT JOIN employees e ON a.employee_id=e.id WHERE a.checkin_time > :cutoff AND a.date = :d AND a.employee_id=:emp")
                rows = db.session.execute(q, {"cutoff": cutoff, "d": date, "emp": user_id}).mappings().all()
            else:
                q = text("SELECT a.*, e.name FROM attendance a LEFT JOIN employees e ON a.employee_id=e.id WHERE a.checkin_time > :cutoff AND a.employee_id=:emp")
                rows = db.session.execute(q, {"cutoff": cutoff, "emp": user_id}).mappings().all()
        return jsonify([dict(r) for r in rows]), 200
    except Exception:
        current_app.logger.exception("attendance_late failed")
        return jsonify({"error": "Database error"}), 500

# -------------------------
# 3) Leaves summary by department (count & average days)
# Query params: year optional
@reports_bp.route("/leaves/summary", methods=["GET"])
@token_required
def leaves_summary(current_user):
    db = _get_db()
    role_id = int(current_user.get("role_id", 0))
    year = request.args.get("year")
    try:
        q = text("""
            SELECT d.id AS department_id, d.name AS department_name,
                   COUNT(l.id) AS leave_count,
                   AVG(DATEDIFF(l.end_date, l.start_date) + 1) AS avg_leave_days
            FROM leave_requests l
            LEFT JOIN employees e ON l.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            {where_clause}
            GROUP BY d.id
        """.format(where_clause = "WHERE YEAR(l.start_date)=:yr" if year else ""))
        params = {"yr": int(year)} if year else {}
        rows = db.session.execute(q, params).mappings().all()
        return jsonify([dict(r) for r in rows]), 200
    except Exception:
        current_app.logger.exception("leaves_summary failed")
        return jsonify({"error": "Database error"}), 500

# -------------------------
# 4) Payroll - monthly total and average
# Query params: year, month
@reports_bp.route("/payroll/monthly", methods=["GET"])
@token_required
def payroll_monthly(current_user):
    db = _get_db()
    role_id = int(current_user.get("role_id", 0))
    user_id = int(current_user.get("user_id"))
    year = request.args.get("year")
    month = request.args.get("month")
    if not year or not month:
        return jsonify({"error": "year and month required"}), 400
    try:
        q = text("""
            SELECT SUM(gross) AS total_gross, SUM(net_pay) AS total_net, AVG(net_pay) AS avg_net
            FROM payroll
            WHERE YEAR(period_start)=:yr AND MONTH(period_start)=:mo
        """)
        # admin sees totals; employee can query own payrolls
        if role_id == 1:
            rows = db.session.execute(q, {"yr": int(year), "mo": int(month)}).mappings().all()
        else:
            q2 = text("""
                SELECT SUM(gross) AS total_gross, SUM(net_pay) AS total_net, AVG(net_pay) AS avg_net
                FROM payroll
                WHERE YEAR(period_start)=:yr AND MONTH(period_start)=:mo AND employee_id=:emp
            """)
            rows = db.session.execute(q2, {"yr": int(year), "mo": int(month), "emp": user_id}).mappings().all()
        return jsonify([dict(r) for r in rows]), 200
    except Exception:
        current_app.logger.exception("payroll_monthly failed")
        return jsonify({"error": "Database error"}), 500

# -------------------------
# 5) Performance summary - average rating per department
@reports_bp.route("/performance/summary", methods=["GET"])
@token_required
def performance_summary(current_user):
    db = _get_db()
    try:
        q = text("""
            SELECT d.id AS department_id, d.name AS department_name,
                   AVG(pr.rating) AS avg_rating, COUNT(pr.id) AS reviews_count
            FROM performance_reviews pr
            LEFT JOIN employees e ON pr.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            GROUP BY d.id
        """)
        rows = db.session.execute(q).mappings().all()
        return jsonify([dict(r) for r in rows]), 200
    except Exception:
        current_app.logger.exception("performance_summary failed")
        return jsonify({"error": "Database error"}), 500

# -------------------------
# 6) Training completion - completed vs enrolled counts per program
@reports_bp.route("/training/completion", methods=["GET"])
@token_required
def training_completion(current_user):
    db = _get_db()
    try:
        q = text("""
            SELECT tp.training_id, t.title AS training_name,
                   SUM(tp.status = 'enrolled') AS enrolled_count,
                   SUM(tp.status = 'completed') AS completed_count,
                   SUM(tp.status = 'cancelled') AS cancelled_count,
                   COUNT(tp.id) AS total_participants
            FROM training_participants tp
            LEFT JOIN training_programs t ON tp.training_id = t.id
            GROUP BY tp.training_id
        """)
        rows = db.session.execute(q).mappings().all()
        return jsonify([dict(r) for r in rows]), 200
    except Exception:
        current_app.logger.exception("training_completion failed")
        return jsonify({"error": "Database error"}), 500


@reports_bp.route("/training/active_last_month", methods=["GET"])
@token_required
def training_active_last_month(current_user):
    db = _get_db()
    try:
        today = datetime.today()
        # last month calculation
        last_month = today.month - 1 if today.month > 1 else 12
        year = today.year if today.month > 1 else today.year - 1
        first_day = datetime(year, last_month, 1)
        if last_month == 12:
            next_month_first_day = datetime(year + 1, 1, 1)
        else:
            next_month_first_day = datetime(year, last_month + 1, 1)

        # count active trainings
        rows = db.session.execute(
            text("""
                SELECT COUNT(tp.id) AS active_count
                FROM training_participants tp
                JOIN training_programs t ON tp.training_id = t.id
                WHERE tp.status IN ('enrolled', 'active')
                  AND t.start_date < :next_month AND t.end_date >= :start
            """),
            {"start": first_day, "next_month": next_month_first_day}
        ).fetchone()

        active_count = rows["active_count"] if rows else 0
        return jsonify({"active_trainings": active_count}), 200
    except Exception:
        current_app.logger.exception("training_active_last_month failed")
        return jsonify({"active_trainings": 0}), 500
