# app/routes_reviews.py
from flask import Blueprint, request, jsonify, current_app
from sqlalchemy import text
from functools import wraps
from datetime import datetime
import jwt as _jwt
import json

reviews_bp = Blueprint("reviews_bp", __name__)

def _get_db():
    from . import db
    return db

# -----------------------------
# JWT token validation decorator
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

# -----------------------------
# GET all reviews
@reviews_bp.route("/", methods=["GET"])
@token_required
def get_reviews(current_user):
    db = _get_db()
    user_id = current_user.get("user_id")
    role_id = int(current_user.get("role_id", 0))

    try:
        if role_id == 1:  # admin sees all
            rows = db.session.execute(text("SELECT * FROM performance_reviews")).mappings().all()
        else:  # employee sees only their reviews
            rows = db.session.execute(
                text("SELECT * FROM performance_reviews WHERE employee_id=:emp_id"),
                {"emp_id": user_id}
            ).mappings().all()
        results = [dict(r) for r in rows]
        return jsonify(results), 200
    except Exception as e:
        current_app.logger.exception("GET reviews failed")
        return jsonify({"error": "Database error"}), 500

# -----------------------------
# POST - add review
@reviews_bp.route("/", methods=["POST"])
@token_required
def add_review(current_user):
    db = _get_db()
    role_id = int(current_user.get("role_id", 0))
    if role_id != 1:
        return jsonify({"error": "Only admin can add reviews"}), 403

    data = request.get_json(silent=True) or {}
    employee_id = data.get("employee_id")
    reviewer_id = current_user.get("user_id")
    period_start = data.get("period_start")
    period_end = data.get("period_end")
    rating = data.get("rating")
    summary = data.get("summary")
    action_items = json.dumps(data.get("action_items", {}))

    if not employee_id or not period_start or not period_end:
        return jsonify({"error": "Employee and period are required"}), 400

    try:
        db.session.execute(
            text("""
                INSERT INTO performance_reviews(employee_id, reviewer_id, period_start, period_end, rating, summary, action_items, created_at)
                VALUES(:emp_id, :rev_id, :start, :end, :rating, :summary, :action_items, :created)
            """),
            {
                "emp_id": employee_id,
                "rev_id": reviewer_id,
                "start": period_start,
                "end": period_end,
                "rating": rating,
                "summary": summary,
                "action_items": action_items,
                "created": datetime.utcnow()
            }
        )
        db.session.commit()
        return jsonify({"message": "Performance review added"}), 201
    except Exception as e:
        current_app.logger.exception("POST review failed")
        db.session.rollback()
        return jsonify({"error": "Database error"}), 500

# -----------------------------
# PUT - update review
@reviews_bp.route("/", methods=["PUT"])
@token_required
def update_review(current_user):
    db = _get_db()
    role_id = int(current_user.get("role_id", 0))
    if role_id != 1:
        return jsonify({"error": "Only admin can update reviews"}), 403

    data = request.get_json(silent=True) or {}
    review_id = data.get("id")
    if not review_id:
        return jsonify({"error": "Review id required"}), 400

    try:
        existing = db.session.execute(
            text("SELECT * FROM performance_reviews WHERE id=:id"),
            {"id": review_id}
        ).first()
        if not existing:
            return jsonify({"error": "Review not found"}), 404

        db.session.execute(
            text("""
                UPDATE performance_reviews
                SET employee_id=:emp_id,
                    reviewer_id=:rev_id,
                    period_start=:start,
                    period_end=:end,
                    rating=:rating,
                    summary=:summary,
                    action_items=:action_items
                WHERE id=:id
            """),
            {
                "emp_id": data.get("employee_id", existing.employee_id),
                "rev_id": data.get("reviewer_id", existing.reviewer_id),
                "start": data.get("period_start", existing.period_start),
                "end": data.get("period_end", existing.period_end),
                "rating": data.get("rating", existing.rating),
                "summary": data.get("summary", existing.summary),
                "action_items": json.dumps(data.get("action_items", json.loads(existing.action_items) if existing.action_items else {})),
                "id": review_id
            }
        )
        db.session.commit()
        return jsonify({"message": "Performance review updated"}), 200
    except Exception as e:
        current_app.logger.exception("PUT review failed")
        db.session.rollback()
        return jsonify({"error": "Database error"}), 500

# -----------------------------
# DELETE - remove review
@reviews_bp.route("/", methods=["DELETE"])
@token_required
def delete_review(current_user):
    db = _get_db()
    role_id = int(current_user.get("role_id", 0))
    if role_id != 1:
        return jsonify({"error": "Only admin can delete reviews"}), 403

    data = request.get_json(silent=True) or {}
    review_id = data.get("id")
    if not review_id:
        return jsonify({"error": "Review id required"}), 400

    try:
        db.session.execute(
            text("DELETE FROM performance_reviews WHERE id=:id"),
            {"id": review_id}
        )
        db.session.commit()
        return jsonify({"message": "Performance review deleted"}), 200
    except Exception as e:
        current_app.logger.exception("DELETE review failed")
        db.session.rollback()
        return jsonify({"error": "Database error"}), 500
    
@reviews_bp.route("/last_month_avg", methods=["GET"])
@token_required
def last_month_avg(current_user):
    db = _get_db()
    try:
        today = datetime.today()
        # handle January wrap-around
        last_month = today.month - 1 if today.month > 1 else 12
        year = today.year if today.month > 1 else today.year - 1
        first_day = datetime(year, last_month, 1)
        if last_month == 12:
            next_month_first_day = datetime(year + 1, 1, 1)
        else:
            next_month_first_day = datetime(year, last_month + 1, 1)

        rows = db.session.execute(
            text("""
                SELECT rating FROM performance_reviews
                WHERE period_start >= :start AND period_start < :end
            """),
            {"start": first_day, "end": next_month_first_day}
        ).fetchall()

        ratings = [r[0] for r in rows if r[0] is not None]
        avg_rating = round(sum(ratings)/len(ratings), 2) if ratings else 0

        return jsonify({"avg_rating": avg_rating}), 200
    except Exception as e:
        current_app.logger.exception("last_month_avg failed")
        return jsonify({"avg_rating": 0, "error": str(e)}), 500

