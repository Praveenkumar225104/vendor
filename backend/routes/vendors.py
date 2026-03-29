from flask import Blueprint, request, jsonify
from database import vendors_col, serialize, serialize_list
from bson import ObjectId
import datetime

vendors_bp = Blueprint("vendors", __name__)

@vendors_bp.route("/", methods=["GET"])
def get_vendors():
    category = request.args.get("category")
    status = request.args.get("status")
    query = {}
    if category:
        query["category"] = category
    if status:
        query["status"] = status
    vendors = serialize_list(vendors_col.find(query))
    return jsonify(vendors), 200

@vendors_bp.route("/<vendor_id>", methods=["GET"])
def get_vendor(vendor_id):
    vendor = vendors_col.find_one({"_id": ObjectId(vendor_id)})
    if not vendor:
        return jsonify({"error": "Vendor not found"}), 404
    return jsonify(serialize(vendor)), 200

@vendors_bp.route("/", methods=["POST"])
def create_vendor():
    data = request.json
    required = ["vendor_name", "company_name", "gst_number", "pan_number",
                "email", "phone", "category"]
    for f in required:
        if not data.get(f):
            return jsonify({"error": f"{f} is required"}), 400

    if vendors_col.find_one({"gst_number": data["gst_number"]}):
        return jsonify({"error": "GST number already registered"}), 409

    vendor = {
        "vendor_name":    data["vendor_name"],
        "company_name":   data["company_name"],
        "gst_number":     data["gst_number"],
        "pan_number":     data["pan_number"],
        "email":          data["email"],
        "phone":          data["phone"],
        "category":       data["category"],   # Raw Materials | Services | Equipment
        "address":        data.get("address", ""),
        "bank_details": {
            "bank_name":    data.get("bank_name", ""),
            "account_no":   data.get("account_no", ""),
            "ifsc_code":    data.get("ifsc_code", ""),
        },
        "status":         "active",           # active | blacklisted
        "rating":         0,
        "performance_score": 100,
        "documents":      data.get("documents", []),
        "created_at":     datetime.datetime.utcnow().isoformat()
    }
    result = vendors_col.insert_one(vendor)
    vendor["_id"] = str(result.inserted_id)
    return jsonify(vendor), 201

@vendors_bp.route("/<vendor_id>", methods=["PUT"])
def update_vendor(vendor_id):
    data = request.json
    vendors_col.update_one({"_id": ObjectId(vendor_id)}, {"$set": data})
    vendor = vendors_col.find_one({"_id": ObjectId(vendor_id)})
    return jsonify(serialize(vendor)), 200

@vendors_bp.route("/<vendor_id>/blacklist", methods=["POST"])
def blacklist_vendor(vendor_id):
    reason = request.json.get("reason", "")
    vendors_col.update_one({"_id": ObjectId(vendor_id)},
        {"$set": {"status": "blacklisted", "blacklist_reason": reason}})
    return jsonify({"message": "Vendor blacklisted", "reason": reason}), 200

@vendors_bp.route("/<vendor_id>/activate", methods=["POST"])
def activate_vendor(vendor_id):
    vendors_col.update_one({"_id": ObjectId(vendor_id)},
        {"$set": {"status": "active"}})
    return jsonify({"message": "Vendor activated"}), 200

@vendors_bp.route("/<vendor_id>/rate", methods=["POST"])
def rate_vendor(vendor_id):
    rating = request.json.get("rating")
    if rating is None or not (1 <= int(rating) <= 5):
        return jsonify({"error": "Rating must be 1-5"}), 400
    vendors_col.update_one({"_id": ObjectId(vendor_id)},
        {"$set": {"rating": int(rating)}})
    return jsonify({"message": "Rating updated", "rating": int(rating)}), 200

@vendors_bp.route("/<vendor_id>", methods=["DELETE"])
def delete_vendor(vendor_id):
    vendors_col.delete_one({"_id": ObjectId(vendor_id)})
    return jsonify({"message": "Vendor deleted"}), 200

@vendors_bp.route("/categories", methods=["GET"])
def get_categories():
    return jsonify(["Raw Materials", "Services", "Equipment", "IT", "Logistics"]), 200
