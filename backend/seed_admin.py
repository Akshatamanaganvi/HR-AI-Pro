from app import create_app, db
from werkzeug.security import generate_password_hash
from sqlalchemy import text
from datetime import datetime

app = create_app()

# Admin credentials
ADMIN_USERNAME = "admin"
ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "Admin@123"

with app.app_context():

    # --- ROLES ---
    role = db.session.execute(
        text("SELECT id FROM roles WHERE name='admin'")
    ).fetchone()

    if not role:
        db.session.execute(
            text("INSERT INTO roles(name, description) VALUES('admin', 'Superuser')")
        )
        db.session.commit()
        print("✅ 'admin' role created.")
    else:
        print("ℹ️ 'admin' role already exists.")

    role_id = db.session.execute(
        text("SELECT id FROM roles WHERE name='admin'")
    ).fetchone()[0]

    # --- ADMIN USER ---
    user = db.session.execute(
        text("SELECT id FROM users WHERE username=:username"),
        {"username": ADMIN_USERNAME}
    ).fetchone()

    pw_hash = generate_password_hash(ADMIN_PASSWORD)

    if not user:
        db.session.execute(
            text("""
                INSERT INTO users(username,email,password_hash,role_id,is_active)
                VALUES(:username,:email,:pw_hash,:role_id,1)
            """),
            {"username": ADMIN_USERNAME, "email": ADMIN_EMAIL, "pw_hash": pw_hash, "role_id": role_id}
        )
        db.session.commit()
        print(f"✅ Admin user '{ADMIN_USERNAME}' created.")
    else:
        db.session.execute(
            text("UPDATE users SET password_hash=:pw_hash WHERE username=:username"),
            {"pw_hash": pw_hash, "username": ADMIN_USERNAME}
        )
        db.session.commit()
        print(f"✅ Admin user '{ADMIN_USERNAME}' password updated.")

    # --- DEPARTMENTS ---
    departments = ["HR", "IT", "Finance", "Marketing", "Operations"]
    dept_map = {}

    for dept_name in departments:
        dept = db.session.execute(
            text("SELECT id FROM departments WHERE name=:name"),
            {"name": dept_name}
        ).fetchone()
        if not dept:
            db.session.execute(
                text("INSERT INTO departments(name, created_at) VALUES(:name, :created_at)"),
                {"name": dept_name, "created_at": datetime.utcnow()}
            )
            db.session.commit()
            print(f"✅ Department '{dept_name}' created.")
            dept_id = db.session.execute(
                text("SELECT id FROM departments WHERE name=:name"),
                {"name": dept_name}
            ).fetchone()[0]
        else:
            print(f"ℹ️ Department '{dept_name}' already exists.")
            dept_id = dept[0]

        dept_map[dept_name] = dept_id

    # --- EMPLOYEES ---
    employees = [
        {"name": "Admin", "email": "admin@example.com", "department_name": "HR", "role": "Head", "grade": "A", "manager_id": None, "salary": 100000},
        {"name": "John Doe", "email": "john.doe@example.com", "department_name": "IT", "role": "Developer", "grade": "B", "manager_id": 1, "salary": 60000},
        {"name": "Jane Smith", "email": "jane.smith@example.com", "department_name": "Finance", "role": "Accountant", "grade": "B", "manager_id": 1, "salary": 55000},
        {"name": "Alice Johnson", "email": "alice.johnson@example.com", "department_name": "Marketing", "role": "Marketing Exec", "grade": "B", "manager_id": 1, "salary": 50000},
        {"name": "Bob Williams", "email": "bob.williams@example.com", "department_name": "Operations", "role": "Operations Manager", "grade": "A", "manager_id": None, "salary": 90000},
    ]

    for emp in employees:
        # Get department_id dynamically
        dept_id = dept_map.get(emp["department_name"])
        if not dept_id:
            print(f"⚠️ Department '{emp['department_name']}' not found. Skipping employee '{emp['name']}'.")
            continue

        # Check if employee exists
        existing_emp = db.session.execute(
            text("SELECT id FROM employees WHERE name=:name"),
            {"name": emp["name"]}
        ).fetchone()

        if existing_emp:
            print(f"ℹ️ Employee '{emp['name']}' already exists. Skipping.")
            continue

        db.session.execute(
            text("""
                INSERT INTO employees(
                    name, email, department_id, role, grade, manager_id,
                    join_date, salary, currency, performance_score, engagement_score,
                    tenure_months, leaves_left, created_at
                )
                VALUES(
                    :name, :email, :department_id, :role, :grade, :manager_id,
                    :join_date, :salary, :currency, :performance_score, :engagement_score,
                    :tenure_months, :leaves_left, :created_at
                )
            """),
            {
                "name": emp["name"],
                "email": emp["email"],
                "department_id": dept_id,
                "role": emp["role"],
                "grade": emp["grade"],
                "manager_id": emp["manager_id"],
                "join_date": datetime.utcnow(),
                "salary": emp["salary"],
                "currency": "INR",
                "performance_score": 80,
                "engagement_score": 85,
                "tenure_months": 6,
                "leaves_left": 12,
                "created_at": datetime.utcnow()
            }
        )
        db.session.commit()
        print(f"✅ Employee '{emp['name']}' created.")
