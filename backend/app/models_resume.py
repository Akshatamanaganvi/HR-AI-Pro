# backend/app/models_resume.py

from . import db
from sqlalchemy.dialects.mysql import JSON
from datetime import datetime

class Candidate(db.Model):
    __tablename__ = "candidates"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), nullable=True)
    resumes = db.relationship("Resume", backref="candidate", lazy=True)


class Resume(db.Model):
    __tablename__ = "resumes"
    id = db.Column(db.Integer, primary_key=True)
    candidate_id = db.Column(db.Integer, db.ForeignKey("candidates.id"), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    s3_path = db.Column(db.String(255), nullable=True)
    uploaded_by = db.Column(db.Integer, nullable=True)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)
    extracted_text = db.Column(db.Text, nullable=True)
    extracted_fields = db.Column(JSON, nullable=True)
    match_score = db.Column(db.Float, default=0.0)
    skills = db.relationship("ResumeSkill", backref="resume", lazy=True)


class Skill(db.Model):
    __tablename__ = "skills"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False, unique=True)
    resume_skills = db.relationship("ResumeSkill", backref="skill", lazy=True)


class ResumeSkill(db.Model):
    __tablename__ = "resume_skills"
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey("resumes.id"), nullable=False)
    skill_id = db.Column(db.Integer, db.ForeignKey("skills.id"), nullable=False)
    confidence = db.Column(db.Float, default=1.0)

class JobDescription(db.Model):
    __tablename__ = "job_descriptions"
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=False)
    uploaded_by = db.Column(db.Integer, nullable=True)  # HR user ID
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)
