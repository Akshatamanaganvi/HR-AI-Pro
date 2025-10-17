# backend/app/routes_resume.py


from flask import Blueprint, request, jsonify, current_app, send_file, abort

from werkzeug.utils import secure_filename
import os
import PyPDF2
import docx
import spacy
from datetime import datetime
from .models_resume import Resume, ResumeSkill, Candidate, Skill
from . import db
from .utils_resume import compute_resume_similarity
import json
import re
import traceback

# -----------------------------
# Blueprint
# -----------------------------
resume_bp = Blueprint("resume_bp", __name__)

# -----------------------------
# Config
# -----------------------------
ALLOWED_EXTENSIONS = {"pdf", "docx"}
nlp = spacy.load("en_core_web_sm")

# Default skill keywords (used only for initial matching)
SKILL_KEYWORDS = {
    "Python": ["python", "python3", "python 3"],
    "Java": ["java", "java8", "java11"],
    "C++": ["c++", "cpp"],
    "SQL": ["sql", "mysql", "postgresql"],
    "React": ["react", "react.js", "reactjs"],
    "Django": ["django", "django framework"],
    "Machine Learning": ["machine learning", "ml"],
    "Excel": ["excel", "ms excel"]
}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def clean_text(text):
    return text.replace("\n", " ").strip()

def extract_email(text):
    match = re.search(r"[\w\.-]+@[\w\.-]+", text)
    return match.group(0) if match else None

def extract_phone(text):
    match = re.search(r"\+?\d[\d -]{7,}\d", text)
    return match.group(0) if match else None

# -----------------------------
# 1️⃣ Upload Resume Endpoint
# -----------------------------
@resume_bp.route("/upload", methods=["POST"])
def upload_resume():
    try:
        file = request.files.get("file")
        uploaded_by = request.form.get("uploaded_by") or request.headers.get("uploaded_by")
        candidate_id = request.form.get("candidate_id") or request.headers.get("candidate_id")

        if not file or file.filename == "":
            return jsonify({"error": "No file selected"}), 400
        if not allowed_file(file.filename):
            return jsonify({"error": "Invalid file type"}), 400

        # Ensure candidate exists
        candidate = Candidate.query.filter_by(id=candidate_id).first()
        if not candidate:
            candidate = Candidate(
                id=candidate_id,
                name=f"Candidate {candidate_id}",
                email=f"candidate{candidate_id}@example.com"
            )
            db.session.add(candidate)
            db.session.commit()

        # Save file
        filename = secure_filename(file.filename)
        upload_folder = current_app.config.get("UPLOAD_FOLDER", "uploads")
        os.makedirs(upload_folder, exist_ok=True)
        file_path = os.path.join(upload_folder, filename)
        file.save(file_path)

        # Extract text
        text = ""
        if filename.endswith(".pdf"):
            with open(file_path, "rb") as f:
                reader = PyPDF2.PdfReader(f)
                for page in reader.pages:
                    text += page.extract_text() or ""
        elif filename.endswith(".docx"):
            doc = docx.Document(file_path)
            for para in doc.paragraphs:
                text += para.text + "\n"

        text = clean_text(text)

        # Extract fields
        extracted_fields = {
            "candidate_name": candidate.name,
            "email": extract_email(text) or candidate.email,
            "phone": extract_phone(text)
        }

        # Save resume record
        resume = Resume(
            candidate_id=candidate.id,
            filename=filename,
            s3_path=file_path,
            uploaded_by=uploaded_by,
            uploaded_at=datetime.now(),
            extracted_text=text,
            extracted_fields=json.dumps(extracted_fields),
            match_score=0.0
        )
        db.session.add(resume)
        db.session.commit()

        # Extract skills and link with `skills` table
        skills_found = []
        for skill_name, variations in SKILL_KEYWORDS.items():
            for keyword in variations:
                if keyword.lower() in text.lower():
                    # Ensure skill exists in skills table
                    skill = Skill.query.filter_by(name=skill_name).first()
                    if not skill:
                        skill = Skill(name=skill_name)
                        db.session.add(skill)
                        db.session.commit()

                    # Link resume with skill
                    rs = ResumeSkill(
                        resume_id=resume.id,
                        skill_id=skill.id,
                        confidence=1.0
                    )
                    db.session.add(rs)
                    skills_found.append(skill_name)
                    break
        db.session.commit()

        return jsonify({
            "message": "Resume uploaded successfully",
            "resume_id": resume.id,
            "extracted_fields": extracted_fields,
            "skills": skills_found,
            "filename": filename,
            "path": file_path
        }), 201

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": "Invalid JSON from server", "status_code": 500, "details": str(e)}), 500


# -----------------------------
# 2️⃣ Match Resumes Endpoint
# -----------------------------
@resume_bp.route("/match", methods=["POST"])
def match_resumes():
    try:
        data = request.json
        job_description = data.get("job_description")
        if not job_description:
            return jsonify({"error": "job_description is required"}), 400

        resumes = Resume.query.all()
        results = []

        for r in resumes:
            text = r.extracted_text or ""
            score = compute_resume_similarity(text, job_description)
            r.match_score = score
            db.session.commit()
            results.append({
                "resume_id": r.id,
                "filename": r.filename,
                "candidate_id": r.candidate_id,
                "match_score": round(score, 3)
            })

        results = sorted(results, key=lambda x: x["match_score"], reverse=True)
        return jsonify(results), 200

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# -----------------------------
# 3️⃣ List Resumes (paginated)
# GET /api/resumes?page=1&per_page=10&min_score=0.0
# -----------------------------
@resume_bp.route("", methods=["GET"])
def list_resumes():
    try:
        # Query params
        page = int(request.args.get("page", 1))
        per_page = int(request.args.get("per_page", 10))
        min_score = request.args.get("min_score", None)
        sort_by = request.args.get("sort_by", "uploaded_at")  # 'match_score' or 'uploaded_at'
        sort_order = request.args.get("sort_order", "desc")   # 'asc' or 'desc'
        skill_filter = request.args.get("skill", None)        # e.g., "Python"
        search = request.args.get("search", None)             # candidate name or filename

        # Base query
        q = Resume.query

        # Filter by min_score
        if min_score is not None:
            try:
                ms = float(min_score)
                q = q.filter(Resume.match_score >= ms)
            except ValueError:
                return jsonify({"error": "min_score must be numeric"}), 400

        # Filter by skill
        if skill_filter:
            q = q.join(Resume.skills).join(Skill).filter(Skill.name.ilike(f"%{skill_filter}%"))

        # Filter by search (candidate name or filename)
        if search:
            q = q.join(Candidate).filter(
                (Candidate.name.ilike(f"%{search}%")) | (Resume.filename.ilike(f"%{search}%"))
            )

        # Sorting
        sort_col = Resume.match_score if sort_by == "match_score" else Resume.uploaded_at
        if sort_order == "desc":
            sort_col = sort_col.desc()
        else:
            sort_col = sort_col.asc()

        # Manual pagination
        total = q.count()
        items = q.order_by(sort_col).offset((page - 1) * per_page).limit(per_page).all()
        pages = (total + per_page - 1) // per_page

        # Build results
        results = []
        for r in items:
            try:
                ef = r.extracted_fields if isinstance(r.extracted_fields, dict) else json.loads(r.extracted_fields or "{}")
            except Exception:
                ef = {}

            skills = []
            for rs in r.skills:
                if hasattr(rs, "skill") and getattr(rs, "skill", None):
                    skills.append(rs.skill.name)
                elif hasattr(rs, "skill_name"):
                    skills.append(rs.skill_name)

            results.append({
                "resume_id": r.id,
                "candidate_id": r.candidate_id,
                "filename": r.filename,
                "uploaded_at": r.uploaded_at.isoformat() if r.uploaded_at else None,
                "extracted_fields": ef,
                "skills": skills,
                "match_score": round(r.match_score or 0.0, 3),
                "download_path": r.s3_path
            })

        return jsonify({
            "page": page,
            "per_page": per_page,
            "total": total,
            "pages": pages,
            "resumes": results
        }), 200

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# -----------------------------
# 4️⃣ Candidate-specific resumes
# GET /api/candidates/<id>/resumes
# -----------------------------
@resume_bp.route("/candidate/<int:candidate_id>/resumes", methods=["GET"])
def candidate_resumes(candidate_id):
    try:
        resumes = Resume.query.filter_by(candidate_id=candidate_id).order_by(Resume.uploaded_at.desc()).all()
        results = []
        for r in resumes:
            try:
                ef = r.extracted_fields if isinstance(r.extracted_fields, dict) else json.loads(r.extracted_fields or "{}")
            except Exception:
                ef = {}
            skills = []
            for rs in r.skills:
                if hasattr(rs, "skill") and getattr(rs, "skill", None):
                    skills.append(rs.skill.name)
                else:
                    if hasattr(rs, "skill_name"):
                        skills.append(rs.skill_name)
                    elif hasattr(rs, "skill_id"):
                        skills.append(str(rs.skill_id))
            results.append({
                "resume_id": r.id,
                "filename": r.filename,
                "uploaded_at": r.uploaded_at.isoformat() if r.uploaded_at else None,
                "extracted_fields": ef,
                "skills": skills,
                "match_score": round(r.match_score or 0.0, 3),
                "download_path": r.s3_path
            })
        return jsonify(results), 200
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500
    


# GET /api/resumes/<id>/download
@resume_bp.route("/<int:resume_id>/download", methods=["GET"])
def download_resume(resume_id):
    try:
        resume = Resume.query.get(resume_id)
        if not resume:
            return jsonify({"error": "Resume not found"}), 404

        file_path = resume.s3_path
        if not file_path or not os.path.exists(file_path):
            return jsonify({"error": "File not available"}), 404

        # Use send_file to stream the file (sets correct headers)
        # In production, consider signed S3 URLs instead of serving via Flask
        return send_file(file_path, as_attachment=True, download_name=resume.filename)
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@resume_bp.route("/upload_jd", methods=["POST"])
def upload_jd():
    try:
        file = request.files.get("file")
        uploaded_by = request.form.get("uploaded_by") or request.headers.get("uploaded_by")

        if not file or file.filename == "":
            return jsonify({"error": "No JD file selected"}), 400
        if not file.filename.lower().endswith(".txt"):
            return jsonify({"error": "JD must be a .txt file"}), 400

        upload_folder = current_app.config.get("UPLOAD_FOLDER", "uploads")
        os.makedirs(upload_folder, exist_ok=True)
        file_path = os.path.join(upload_folder, file.filename)
        file.save(file_path)

        # Save JD text for later matching
        with open(file_path, "r", encoding="utf-8") as f:
            jd_text = f.read()

        # Save JD text in app config (or database if you want)
        current_app.config["LATEST_JD"] = jd_text

        # Optionally: recompute match scores for all resumes
        resumes = Resume.query.all()
        for r in resumes:
            from .utils_resume import compute_resume_similarity
            r.match_score = compute_resume_similarity(r.extracted_text, jd_text)
        db.session.commit()

        return jsonify({"message": "JD uploaded and match scores updated"}), 201

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500
