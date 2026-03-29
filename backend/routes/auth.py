from flask import Blueprint, request, jsonify
from database import users_col, serialize
from werkzeug.security import generate_password_hash, check_password_hash
import jwt, datetime, os

auth_bp = Blueprint("auth", __name__)
SECRET = os.environ.get("SECRET_KEY", "vendor-erp-secret-key-2024")

def make_token(user_id, role):
    payload = {
        "user_id": str(user_id),
        "role": role,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=24)
    }
    return jwt.encode(payload, SECRET, algorithm="HS256")

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.json
    required = ["name", "email", "password", "role"]
    for f in required:
        if not data.get(f):
            return jsonify({"error": f"{f} is required"}), 400

    if users_col.find_one({"email": data["email"]}):
        return jsonify({"error": "Email already registered"}), 409

    user = {
        "name": data["name"],
        "email": data["email"],
        "password": generate_password_hash(data["password"]),
        "role": data["role"],  # admin | vendor | manager
        "created_at": datetime.datetime.utcnow().isoformat()
    }
    result = users_col.insert_one(user)
    token = make_token(result.inserted_id, user["role"])
    return jsonify({"token": token, "role": user["role"], "name": user["name"]}), 201

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.json
    user = users_col.find_one({"email": data.get("email")})
    if not user or not check_password_hash(user["password"], data.get("password", "")):
        return jsonify({"error": "Invalid credentials"}), 401
    token = make_token(user["_id"], user["role"])
    return jsonify({"token": token, "role": user["role"], "name": user["name"]}), 200
