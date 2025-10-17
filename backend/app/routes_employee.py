# backend/app/routes_employee.py
from flask import Blueprint, request, jsonify, current_app
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from . import db
from functools import wraps
from datetime import datetime

# create blueprint WITHOUT url_prefix here; register in create_app()
employee_bp = Blueprint("employee_bp", __name__)

# If you need token auth, re-add it — for now keep endpoints accessible for testing
def token_required_optional(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        # optional: you can enforce token validation here if needed
        return f(*args, **kwargs)
    return decorated

# GET all employees — note route is '' (empty) so /api/employees won't redirect
@employee_bp.route('', methods=['GET'])
@token_required_optional
def get_employees():
    try:
        query = text("""
            SELECT e.id, e.name, e.email, e.department_id, d.name AS department_name, e.role, IFNULL(e.status, 'active') AS status
            FROM employees e
            LEFT JOIN departments d ON e.department_id = d.id
        """)
        rows = db.session.execute(query).mappings().all()
        results = [dict(r) for r in rows]
        return jsonify(results), 200
    except SQLAlchemyError as e:
        current_app.logger.exception("get_employees failed")
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# GET employee by ID
@employee_bp.route('/<int:emp_id>', methods=['GET'])
@token_required_optional
def get_employee(emp_id):
    try:
        query = text("""
            SELECT e.id, e.name, e.email, e.department_id, d.name AS department_name, e.role, IFNULL(e.status, 'active') AS status
            FROM employees e
            LEFT JOIN departments d ON e.department_id = d.id
            WHERE e.id = :id
        """)
        row = db.session.execute(query, {"id": emp_id}).mappings().first()
        if not row:
            return jsonify({"error": "Employee not found"}), 404
        return jsonify(dict(row)), 200
    except SQLAlchemyError as e:
        current_app.logger.exception("get_employee failed")
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# POST create employee
@employee_bp.route('', methods=['POST'])
@token_required_optional
def add_employee():
    try:
        data = request.get_json() or {}
        query = text("""
            INSERT INTO employees (name, email, department_id, role, status, created_at)
            VALUES (:name, :email, :department_id, :role, :status, NOW())
        """)
        params = {
            "name": data.get("name"),
            "email": data.get("email"),
            "department_id": data.get("department_id"),
            "role": data.get("role"),
            "status": data.get("status", "active")
        }
        db.session.execute(query, params)
        db.session.commit()
        return jsonify({"message": "Employee created"}), 201
    except SQLAlchemyError as e:
        current_app.logger.exception("add_employee failed")
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# PUT update employee
@employee_bp.route('/<int:emp_id>', methods=['PUT'])
@token_required_optional
def update_employee(emp_id):
    try:
        data = request.get_json() or {}
        query = text("""
            UPDATE employees SET
                name = :name,
                email = :email,
                department_id = :department_id,
                role = :role,
                status = :status,
                updated_at = NOW()
            WHERE id = :id
        """)
        params = {
            "id": emp_id,
            "name": data.get("name"),
            "email": data.get("email"),
            "department_id": data.get("department_id"),
            "role": data.get("role"),
            "status": data.get("status", "active")
        }
        result = db.session.execute(query, params)
        db.session.commit()
        if result.rowcount == 0:
            return jsonify({"error": "Employee not found"}), 404
        return jsonify({"message": "Employee updated"}), 200
    except SQLAlchemyError as e:
        current_app.logger.exception("update_employee failed")
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# DELETE employee
@employee_bp.route('/<int:emp_id>', methods=['DELETE'])
@token_required_optional
def delete_employee(emp_id):
    try:
        query = text("DELETE FROM employees WHERE id = :id")
        result = db.session.execute(query, {"id": emp_id})
        db.session.commit()
        if result.rowcount == 0:
            return jsonify({"error": "Employee not found"}), 404
        return jsonify({"message": "Employee deleted"}), 200
    except SQLAlchemyError as e:
        current_app.logger.exception("delete_employee failed")
        db.session.rollback()
        return jsonify({"error": str(e)}), 500
