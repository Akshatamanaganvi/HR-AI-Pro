\# HR AI Pro – AI-Powered HR Management System



\## Project Overview

HR AI Pro is a responsive web and mobile application designed to automate HR operations, enhance employee engagement, streamline recruitment, and provide data-driven insights for strategic decision-making. The system integrates AI/ML models, NLP features, and a chatbot for efficient HR management.



---



\## Key Features



\### Frontend / UI

\- Technologies: React + Tailwind CSS

\- Pages: Home, Features, Dashboards (Admin, HR, Manager, Employee, Analytics)

\- Interactive Elements: Add Employee form, Resume Upload, Chatbot, KPI cards, Charts, AI predictions

\- Components: Navbar, KPI cards, Tables, Buttons, Charts



\### Backend / API

\- Technologies: Flask (Python) 

\- Responsibilities: Authentication, CRUD operations, Dashboard data, ML predictions, File uploads

\- Example Endpoints:

&nbsp; - `/api/employees` → GET/POST employee data

&nbsp; - `/api/resumes/upload` → POST resumes

&nbsp; - `/api/predict/attrition` → POST employee data

&nbsp; - `/api/predict/hiring` → GET monthly forecast

&nbsp; - `/api/chatbot` → POST user query → LLM + RAG response



\### Additional Features

\- Multi-role dashboards (Admin, HR, Manager, Employee)

\- AI-powered predictions: Attrition risk, Hiring forecast

\- Resume parsing \& skills matching using NLP

\- Chatbot for HR queries (LLM + RAG)

\- CRUD operations for employees, payroll, leave, training

\- Interactive charts and KPI cards

\- PDF/Word report generation



\### Database

\- Technologies: SQLite for demo / MySQL/Postgres for production

\- Tables: Employees, LeaveRequests, Payroll, Resumes, ActivityLogs, TrainingPrograms



\### AI / ML Features

\- Attrition Risk Model: Random Forest / XGBoost

\- Hiring Forecast: Prophet

\- Resume Parsing \& Matching: Transformers

\- Chatbot: OpenAI GPT API + Retrieval-Augmented Generation



\### Dashboards

\- Admin, HR Recruiter, Manager, Employee, Analytics with KPI cards, charts, AI predictions



\### Reports \& Exports

\- PDF/Word reports using `reportlab` / `python-docx`

\- Employee data export, KPI summary, payroll reports



---



\## Folder Structure

Hr-Ai-Pro/

│

├── backend/ # Backend FastAPI or Flask code

├── frontend/ # Frontend React + Vite code

├── database/ # SQL schema \& sample data

├── docs/ # Documentation (architecture, API)

├── demo/ # Demo video \& screenshots

└── README.md # Project overview \& setup instructions





---



\## Local Setup



1\. \*\*Clone the repository\*\*

```bash

git clone https://github.com/Akshatamanaganvi/HR-AI-Pro

cd Hr-Ai-Pro



2.Install frontend dependencies



cd frontend

npm install

npm run dev





3.Install backend dependencies



cd backend

pip install -r requirements.txt

python run.py





4.Setup Database



cd database

sqlite3 hrdb.sqlite < schema.sql

sqlite3 hrdb.sqlite < seed.sql   # optional sample data





5.Access App



Frontend: Local:   http://localhost:8080/

&nbsp;         Network: http://192.168.28.244:8080/

Backend :  http://192.168.28.244:50006



6.Tech Stack



Frontend: React + Tailwind CSS



Backend: Python, Flask



Database: MySQL, SQLAlchemy



ML/NLP: scikit-learn, Prophet, Transformers, Random Forest



Reports: python-docx



7.Demo



Check the demo video

&nbsp;for a screen recording with voice-over.



<video width="600" controls> <source src="./demo/HRMS\_Demo.mp4" type="video/mp4"> Your browser does not support the video tag. </video>



8.Future Scope



MVP includes dashboards, AI predictions, resume parser, chatbot



Can be extended with advanced AI features, compliance automation, career pathing



Ready for cloud deployment (Render, Heroku, AWS)

