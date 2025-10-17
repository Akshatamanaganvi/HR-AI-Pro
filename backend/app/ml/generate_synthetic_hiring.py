import pandas as pd
import random
import os

BASE = os.path.dirname(__file__)
OUT = os.path.abspath(os.path.join(BASE, "..", "csv", "sample_hr_data_hiring.csv"))

departments = ['Sales', 'IT', 'HR', 'Finance', 'Marketing', 'Support']
rows = 200
data = []
for _ in range(rows):
    dept = random.choice(departments)
    current_emp = random.randint(10, 60)
    growth = round(random.uniform(0.05, 0.2), 2)
    tenure = random.randint(1, 10)
    attrition = round(random.uniform(0.02, 0.15), 2)
    training = random.randint(max(5, int(current_emp*0.5)), current_emp)
    avg_hours = random.randint(150, 250)
    # simple synthetic target
    new_hires = max(1, int(current_emp * growth + current_emp * attrition))
    data.append([dept, current_emp, growth, tenure, attrition, training, avg_hours, new_hires])

df = pd.DataFrame(data, columns=[
    'department', 'current_employees', 'projected_growth', 'avg_tenure',
    'attrition_rate', 'training_completed', 'avg_monthly_hours', 'new_hires_needed'
])

os.makedirs(os.path.dirname(OUT), exist_ok=True)
df.to_csv(OUT, index=False)
print("Synthetic hiring CSV saved to:", OUT)
