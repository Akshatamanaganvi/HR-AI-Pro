# test_db.py
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
import os
from dotenv import load_dotenv

load_dotenv()
app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv("DATABASE_URI")
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

try:
    with app.app_context():
        with db.engine.connect() as conn:
            result = conn.execute("SELECT 1")
            print("✅ DB Connection successful:", list(result))
except Exception as e:
    print("❌ DB Connection failed:", e)
# test_db.py
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
import os
from dotenv import load_dotenv
from sqlalchemy import text  # <-- import text

load_dotenv()
app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv("DATABASE_URI")
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

try:
    with app.app_context():
        with db.engine.connect() as conn:
            result = conn.execute(text("SELECT 1"))  # <-- wrap query in text()
            print("✅ DB Connection successful:", list(result))
except Exception as e:
    print("❌ DB Connection failed:", e)
