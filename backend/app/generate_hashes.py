from werkzeug.security import generate_password_hash

pw_hash = generate_password_hash("demo123", method="scrypt")
print(pw_hash)
