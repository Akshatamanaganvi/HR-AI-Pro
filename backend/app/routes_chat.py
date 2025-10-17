from flask import Blueprint, request, jsonify
from . import db
from datetime import datetime

chat_bp = Blueprint("chat", __name__, url_prefix="/api/chat")

# Import your models if you have them, or query using raw SQL
# For this example, we assume table names: employees, leave_requests, attendance, training_participants, training_programs

@chat_bp.route("/", methods=["POST"])
def chat():
    data = request.get_json()
    role = data.get("role")
    option = data.get("option")

    reply = ""
    options = []

    role_options = {
        "HR": ["Total Employees", "Department List", "All Trainings", "Attendance Report"],
        "Manager": ["Team Attendance", "Team Leaves", "Team Trainings", "Team Performance"],
        "Employee": ["My Attendance", "My Leaves", "My Trainings", "My Reviews"],
        "Admin": ["All Employees", "Departments", "Reports", "Settings"],
    }

    # Hardcoded IDs
    manager_id = 13
    employee_id = 14

    if option:
        if role == "HR":
            if option == "Total Employees":
                result = db.session.execute("SELECT COUNT(*) FROM employees").fetchone()
                count = result[0]
                reply = f"Total Employees: {count}"
            elif option == "Department List":
                depts = [d[0] for d in db.session.execute("SELECT DISTINCT department_id FROM employees").fetchall()]
                reply = "Departments: " + ", ".join(str(d) for d in depts)
            elif option == "All Trainings":
                trainings = [t[0] for t in db.session.execute("SELECT title FROM training_programs").fetchall()]
                reply = "Trainings: " + ", ".join(trainings)
            elif option == "Attendance Report":
                count = db.session.execute("SELECT COUNT(*) FROM attendance").fetchone()[0]
                reply = f"Total Attendance records: {count}"
            else:
                reply = f"HR Assistant: You selected '{option}'"

        elif role == "Manager":
            if option == "Team Attendance":
                count = db.session.execute("SELECT COUNT(*) FROM attendance WHERE employee_id IN (SELECT id FROM employees WHERE manager_id = :mid)", {"mid": manager_id}).fetchone()[0]
                reply = f"Team Attendance records: {count}"
            elif option == "Team Leaves":
                count = db.session.execute("SELECT COUNT(*) FROM leave_requests WHERE manager_id = :mid", {"mid": manager_id}).fetchone()[0]
                reply = f"Team Leaves: {count}"
            elif option == "Team Trainings":
                trainings = db.session.execute("""
                    SELECT tp.id, tp.training_id, tp.employee_id, t.title
                    FROM training_participants tp
                    JOIN training_programs t ON tp.training_id = t.id
                    WHERE tp.employee_id IN (SELECT id FROM employees WHERE manager_id = :mid)
                """, {"mid": manager_id}).fetchall()
                training_names = [t.title for t in trainings]
                reply = "Team Trainings: " + ", ".join(training_names) if training_names else "No trainings yet."
            elif option == "Team Performance":
                reply = "Team Performance data will appear here."  # Extend as needed

        elif role == "Employee":
            if option == "My Attendance":
                count = db.session.execute("SELECT COUNT(*) FROM attendance WHERE employee_id = :eid", {"eid": employee_id}).fetchone()[0]
                reply = f"My Attendance records: {count}"
            elif option == "My Leaves":
                count = db.session.execute("SELECT COUNT(*) FROM leave_requests WHERE employee_id = :eid", {"eid": employee_id}).fetchone()[0]
                reply = f"My Leaves: {count}"
            elif option == "My Trainings":
                trainings = db.session.execute("""
                    SELECT tp.id, tp.training_id, t.title
                    FROM training_participants tp
                    JOIN training_programs t ON tp.training_id = t.id
                    WHERE tp.employee_id = :eid
                """, {"eid": employee_id}).fetchall()
                training_names = [t.title for t in trainings]
                reply = "My Trainings: " + ", ".join(training_names) if training_names else "No trainings yet."
            elif option == "My Reviews":
                reply = "Your performance reviews will appear here."

        elif role == "Admin":
            if option == "All Employees":
                emps = [e[0] for e in db.session.execute("SELECT name FROM employees").fetchall()]
                reply = "Employees: " + ", ".join(emps)
            elif option == "Departments":
                depts = [d[0] for d in db.session.execute("SELECT DISTINCT department_id FROM employees").fetchall()]
                reply = "Departments: " + ", ".join(str(d) for d in depts)
            elif option == "Reports":
                reply = "Reports section will appear here."
            elif option == "Settings":
                reply = "Admin settings options."

    else:
        # Initial greeting
        reply = f"Hi, I am your {role} assistant. How can I help?"
        options = role_options.get(role, [])

    return jsonify({"reply": reply, "options": options})
