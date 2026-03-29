from flask import Blueprint, request, jsonify
from database import rfq_col, vendors_col, serialize, serialize_list
from bson import ObjectId
import datetime

rfq_bp = Blueprint("rfq", __name__)

@rfq_bp.route("/", methods=["GET"])
def get_rfqs():
    status = request.args.get("status")
    query = {}
    if status:
        query["status"] = status
    rfqs = serialize_list(rfq_col.find(query).sort("created_at", -1))
    return jsonify(rfqs), 200

@rfq_bp.route("/<rfq_id>", methods=["GET"])
def get_rfq(rfq_id):
    rfq = rfq_col.find_one({"_id": ObjectId(rfq_id)})
    if not rfq:
        return jsonify({"error": "RFQ not found"}), 404
    return jsonify(serialize(rfq)), 200

@rfq_bp.route("/", methods=["POST"])
def create_rfq():
    data = request.json
    required = ["title", "product_name", "quantity", "unit", "last_date"]
    for f in required:
        if not data.get(f):
            return jsonify({"error": f"{f} is required"}), 400

    # Auto-generate RFQ number
    count = rfq_col.count_documents({})
    rfq_number = f"RFQ-{datetime.datetime.now().year}-{str(count + 1).zfill(4)}"

    rfq = {
        "rfq_number":     rfq_number,
        "title":          data["title"],
        "product_name":   data["product_name"],
        "quantity":       data["quantity"],
        "unit":           data["unit"],
        "specifications": data.get("specifications", ""),
        "category":       data.get("category", ""),
        "last_date":      data["last_date"],
        "budget":         data.get("budget", 0),
        "vendor_ids":     data.get("vendor_ids", []),   # vendors invited
        "status":         "open",     # open | closed | cancelled
        "created_by":     data.get("created_by", "admin"),
        "created_at":     datetime.datetime.utcnow().isoformat()
    }
    result = rfq_col.insert_one(rfq)
    rfq["_id"] = str(result.inserted_id)
    return jsonify(rfq), 201

@rfq_bp.route("/<rfq_id>", methods=["PUT"])
def update_rfq(rfq_id):
    data = request.json
    rfq_col.update_one({"_id": ObjectId(rfq_id)}, {"$set": data})
    rfq = rfq_col.find_one({"_id": ObjectId(rfq_id)})
    return jsonify(serialize(rfq)), 200

@rfq_bp.route("/<rfq_id>/close", methods=["POST"])
def close_rfq(rfq_id):
    rfq_col.update_one({"_id": ObjectId(rfq_id)},
        {"$set": {"status": "closed", "closed_at": datetime.datetime.utcnow().isoformat()}})
    return jsonify({"message": "RFQ closed"}), 200

@rfq_bp.route("/<rfq_id>/cancel", methods=["POST"])
def cancel_rfq(rfq_id):
    rfq_col.update_one({"_id": ObjectId(rfq_id)},
        {"$set": {"status": "cancelled"}})
    return jsonify({"message": "RFQ cancelled"}), 200

@rfq_bp.route("/<rfq_id>", methods=["DELETE"])
def delete_rfq(rfq_id):
    rfq_col.delete_one({"_id": ObjectId(rfq_id)})
    return jsonify({"message": "RFQ deleted"}), 200
