# app/utils_resume.py
"""
Lightweight resume-job matching helper.
This is intentionally dependency-light (no sentence-transformers).
It returns a keyword-overlap score between 0.0 and 1.0.
Later you can replace this with an embeddings-based implementation.
"""

import re

# Optional: define common multi-word skills to prioritize matching
MULTI_WORD_SKILLS = [
    "machine learning",
    "react js",
    "python 3",
    "django framework"
]

def compute_resume_similarity(resume_text: str, job_description: str) -> float:
    resume_text = (resume_text or "").lower()
    job_description = (job_description or "").lower()

    # Remove punctuation for better matching
    resume_text = re.sub(r"[^\w\s]", " ", resume_text)
    job_description = re.sub(r"[^\w\s]", " ", job_description)

    # Check multi-word skills first
    matches = 0
    total_words = 0

    for phrase in MULTI_WORD_SKILLS:
        if phrase in job_description:
            total_words += 1
            if phrase in resume_text:
                matches += 1
            # Remove matched phrase from JD to avoid double counting
            job_description = job_description.replace(phrase, "")

    # Now match remaining single words
    jd_words = [w.strip() for w in job_description.split() if len(w) > 2]
    total_words += len(jd_words)
    matches += sum(1 for w in jd_words if w in resume_text)

    if total_words == 0:
        return 0.0

    score = matches / total_words
    return float(score)
