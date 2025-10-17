# backend/app/routes_dashboard.py
from flask import Blueprint, jsonify
from . import db
from sqlalchemy import text

dashboard_bp = Blueprint("dashboard_bp", __name__)

@dashboard_bp.route("/kpis", methods=["GET"])
def get_kpis():
    """
    Returns:
      {
        "total_employees": int,
        "last_month_employees": int,   # snapshot count at end of previous month
        "monthly_payroll": float,      # sum of net_pay for current month
        "active_trainings": int        # count of training_participants with active/enrolled status
      }
    """
    try:
        # Total active employees
        total_sql = text(
            "SELECT COUNT(*) FROM employees WHERE status = 'active'"
        )
        total_employees = db.session.execute(total_sql).scalar() or 0

        # Employees at end of last month:
        # count of employees created before the first day of the current month
        # (i.e. snapshot at end of previous month)
        last_month_sql = text(
            "SELECT COUNT(*) FROM employees WHERE created_at < DATE_FORMAT(CURDATE(), '%Y-%m-01')"
        )
        last_month_employees = db.session.execute(last_month_sql).scalar() or 0

        # Monthly payroll sum (uses period_start to detect month; adjust if your data uses different column)
        payroll_sql = text(
            "SELECT COALESCE(SUM(net_pay), 0) FROM payroll "
            "WHERE MONTH(period_start) = MONTH(CURDATE()) AND YEAR(period_start) = YEAR(CURDATE())"
        )
        monthly_payroll = db.session.execute(payroll_sql).scalar() or 0.0

        # Active trainings (count of participants with status 'enrolled' or 'active')
        trainings_sql = text(
            "SELECT COUNT(*) FROM training_participants "
            "WHERE LOWER(status) IN ('enrolled', 'active')"
        )
        active_trainings = db.session.execute(trainings_sql).scalar() or 0

        # Cast to plain types for JSON
        result = {
            "total_employees": int(total_employees),
            "last_month_employees": int(last_month_employees),
            "monthly_payroll": float(monthly_payroll),
            "active_trainings": int(active_trainings)
        }

        return jsonify(result), 200

    except Exception as e:
        # helpful error for debugging — remove or limit in production
        return jsonify({"error": str(e)}), 500
