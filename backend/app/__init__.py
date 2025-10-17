from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_jwt_extended import JWTManager
import os
from dotenv import load_dotenv

db = SQLAlchemy()

def create_app():
    load_dotenv()
    app = Flask(__name__)

    # ---------------- CORS ----------------
    CORS(
        app,
        resources={r"/api/*": {"origins": ["http://localhost:8080", "http://127.0.0.1:8080"]}},
        supports_credentials=True,
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"]
    )

    # ---------------- Database ----------------
    app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv("DATABASE_URI")
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    # ---------------- Secret Keys ----------------
    app.config['SECRET_KEY'] = os.getenv("SECRET_KEY")
    app.config['JWT_SECRET_KEY'] = os.getenv("JWT_SECRET_KEY")

    # ---------------- JWT Config ----------------
    app.config["JWT_TOKEN_LOCATION"] = ["headers"]
    app.config["JWT_HEADER_NAME"] = "Authorization"
    app.config["JWT_HEADER_TYPE"] = "Bearer"

    # ---------------- Initialize extensions ----------------
    db.init_app(app)
    jwt = JWTManager(app)

    # ---------------- Blueprints ----------------
    from .routes_auth import auth_bp
    from .routes_employee import employee_bp
    from .routes_department import department_bp
    from .routes_leave import leave_bp
    from .routes_attendance import attendance_bp
    from .routes_payroll import payroll_bp
    from .routes_reviews import reviews_bp
    from .routes_training import training_bp
    from .routes_reports import reports_bp
    from .routes_resume import resume_bp
    from .routes_attrition import attrition_bp
    from .routes_hiring_forecast import hiring_bp
    from .routes_dashboard import dashboard_bp
    from .routes_chat import chat_bp

  

    app.register_blueprint(auth_bp)
    app.register_blueprint(employee_bp, url_prefix="/api/employees")
    app.register_blueprint(department_bp, url_prefix="/api/departments")
    app.register_blueprint(leave_bp, url_prefix="/api/leaves")
    app.register_blueprint(attendance_bp, url_prefix="/api/attendance")
    app.register_blueprint(payroll_bp, url_prefix="/api/payrolls")
    app.register_blueprint(reviews_bp, url_prefix="/api/reviews")
    app.register_blueprint(training_bp, url_prefix="/api/training")
    app.register_blueprint(reports_bp, url_prefix="/api/reports")
    app.register_blueprint(resume_bp, url_prefix="/api/resumes")
    app.register_blueprint(attrition_bp, url_prefix="/api/attrition")
    app.register_blueprint(hiring_bp, url_prefix="/api/hiring")
    app.register_blueprint(dashboard_bp, url_prefix="/api/dashboard")
    app.register_blueprint(chat_bp, url_prefix="/api/chat")
    

    # ---------------- Upload folder ----------------
    app.config["UPLOAD_FOLDER"] = os.path.join(os.getcwd(), "uploads")

    return app
