# backend/app/routes_department.py
from flask import Blueprint, jsonify, request, current_app
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from . import db

department_bp = Blueprint("department_bp", __name__)

# GET all departments with description, budget, head name, and employee count
@department_bp.route('', methods=['GET'])
def get_departments():
    try:
        query = text("""
            SELECT 
                d.id,
                d.name AS department_name,
                d.description,
                d.budget,
                d.head_employee_id,
                e.name AS head_employee_name,
                COUNT(emp.id) AS employee_count
            FROM departments d
            LEFT JOIN employees e ON e.id = d.head_employee_id
            LEFT JOIN employees emp ON emp.department_id = d.id
            GROUP BY d.id, e.name, d.description, d.budget, d.head_employee_id
            ORDER BY d.id
        """)
        rows = db.session.execute(query).mappings().all()
        result = [dict(r) for r in rows]
        return jsonify(result), 200
    except SQLAlchemyError as e:
        current_app.logger.exception("get_departments failed")
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

# POST create a department
@department_bp.route('', methods=['POST'])
def add_department():
    data = request.json
    try:
        query = text("""
            INSERT INTO departments (name, description, budget, head_employee_id)
            VALUES (:name, :description, :budget, :head_employee_id)
        """)
        db.session.execute(query, {
            'name': data.get('name'),
            'description': data.get('description', None),
            'budget': data.get('budget', 0),
            'head_employee_id': data.get('head_employee_id', None)
        })
        db.session.commit()
        return jsonify({"message": "Department added successfully"}), 201
    except SQLAlchemyError as e:
        db.session.rollback()
        current_app.logger.exception("add_department failed")
        return jsonify({"error": str(e)}), 500

# PUT update a department
@department_bp.route('/<int:dept_id>', methods=['PUT'])
def update_department(dept_id):
    data = request.json
    try:
        query = text("""
            UPDATE departments
            SET name=:name,
                description=:description,
                budget=:budget,
                head_employee_id=:head_employee_id
            WHERE id=:dept_id
        """)
        db.session.execute(query, {
            'name': data.get('name'),
            'description': data.get('description', None),
            'budget': data.get('budget', 0),
            'head_employee_id': data.get('head_employee_id', None),
            'dept_id': dept_id
        })
        db.session.commit()
        return jsonify({"message": "Department updated successfully"}), 200
    except SQLAlchemyError as e:
        db.session.rollback()
        current_app.logger.exception("update_department failed")
        return jsonify({"error": str(e)}), 500

# DELETE a department
@department_bp.route('/<int:dept_id>', methods=['DELETE'])
def delete_department(dept_id):
    try:
        query = text("DELETE FROM departments WHERE id=:dept_id")
        db.session.execute(query, {'dept_id': dept_id})
        db.session.commit()
        return jsonify({"message": "Department deleted"}), 200
    except SQLAlchemyError as e:
        db.session.rollback()
        current_app.logger.exception("delete_department failed")
        return jsonify({"error": str(e)}), 500
