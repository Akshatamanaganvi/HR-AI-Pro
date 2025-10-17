import requests

BASE_URL = "http://127.0.0.1:5000/api/resumes"

def upload_jd(file_path, uploaded_by=12):
    try:
        with open(file_path, "rb") as f:
            files = {"file": f}
            data = {"uploaded_by": str(uploaded_by)}
            resp = requests.post(f"{BASE_URL}/upload_jd", files=files, data=data)
            try:
                return resp.json()
            except:
                return {"error": "Invalid JSON from server", "status_code": resp.status_code}
    except FileNotFoundError:
        return {"error": f"File not found: {file_path}"}


def upload_resume(file_path, uploaded_by=12, candidate_id=101):
    try:
        with open(file_path, "rb") as f:
            files = {"file": f}
            data = {"uploaded_by": str(uploaded_by), "candidate_id": str(candidate_id)}
            resp = requests.post(f"{BASE_URL}/upload", files=files, data=data)
            try:
                return resp.json()
            except:
                return {"error": "Invalid JSON from server", "status_code": resp.status_code}
    except FileNotFoundError:
        return {"error": f"File not found: {file_path}"}


def match_resumes():
    try:
        resp = requests.post(f"{BASE_URL}/match")
        try:
            return resp.json()
        except:
            return {"error": "Invalid JSON from server", "status_code": resp.status_code}
    except Exception as e:
        return {"error": str(e)}


if __name__ == "__main__":
    print("--- Upload Job Description ---")
    jd_response = upload_jd("sample_data/sample_job_description.txt")
    print(jd_response)

    print("\n--- Upload Resume (DOCX) ---")
    upload_response = upload_resume("sample_data/sample_resume.docx")
    print(upload_response)

    print("\n--- Upload Resume (PDF) ---")
    upload_response_pdf = upload_resume("sample_data/sample_resume.pdf", candidate_id=102)
    print(upload_response_pdf)

    print("\n--- Match Resumes ---")
    match_response = match_resumes()
    print(match_response)
