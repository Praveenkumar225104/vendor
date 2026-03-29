from flask import Blueprint, request, jsonify
from database import quotations_col, rfq_col, vendors_col, serialize, serialize_list
from bson import ObjectId
import datetime

quotations_bp = Blueprint("quotations", __name__)

@quotations_bp.route("/", methods=["GET"])
def get_quotations():
    rfq_id = request.args.get("rfq_id")
    vendor_id = request.args.get("vendor_id")
    query = {}
    if rfq_id:
        query["rfq_id"] = rfq_id
    if vendor_id:
        query["vendor_id"] = vendor_id
    quotations = serialize_list(quotations_col.find(query).sort("created_at", -1))
    return jsonify(quotations), 200

@quotations_bp.route("/<q_id>", methods=["GET"])
def get_quotation(q_id):
    q = quotations_col.find_one({"_id": ObjectId(q_id)})
    if not q:
        return jsonify({"error": "Quotation not found"}), 404
    return jsonify(serialize(q)), 200

@quotations_bp.route("/", methods=["POST"])
def submit_quotation():
    data = request.json
    required = ["rfq_id", "vendor_id", "price_per_unit", "total_cost", "validity_date"]
    for f in required:
        if not data.get(f):
            return jsonify({"error": f"{f} is required"}), 400

    # Check duplicate submission
    existing = quotations_col.find_one({
        "rfq_id": data["rfq_id"],
        "vendor_id": data["vendor_id"],
        "status": {"$ne": "rejected"}
    })
    if existing:
        return jsonify({"error": "Quotation already submitted for this RFQ"}), 409

    # Fetch vendor & rfq info
    vendor = vendors_col.find_one({"_id": ObjectId(data["vendor_id"])})
    rfq = rfq_col.find_one({"_id": ObjectId(data["rfq_id"])})

    quotation = {
        "rfq_id":           data["rfq_id"],
        "rfq_number":       rfq.get("rfq_number", "") if rfq else "",
        "vendor_id":        data["vendor_id"],
        "vendor_name":      vendor.get("vendor_name", "") if vendor else "",
        "vendor_rating":    vendor.get("rating", 0) if vendor else 0,
        "price_per_unit":   float(data["price_per_unit"]),
        "total_cost":       float(data["total_cost"]),
        "delivery_days":    int(data.get("delivery_days", 7)),
        "validity_date":    data["validity_date"],
        "terms":            data.get("terms", ""),
        "notes":            data.get("notes", ""),
        "status":           "submitted",   # submitted | accepted | rejected | negotiating
        "negotiation_log":  [],
        "created_at":       datetime.datetime.utcnow().isoformat()
    }
    result = quotations_col.insert_one(quotation)
    quotation["_id"] = str(result.inserted_id)
    return jsonify(quotation), 201

@quotations_bp.route("/<q_id>/negotiate", methods=["POST"])
def negotiate(q_id):
    data = request.json
    remark = {
        "by":         data.get("by", "admin"),
        "message":    data.get("message", ""),
        "new_price":  data.get("new_price"),
        "timestamp":  datetime.datetime.utcnow().isoformat()
    }
    update = {"status": "negotiating"}
    if data.get("new_price"):
        update["total_cost"] = float(data["new_price"])
    quotations_col.update_one({"_id": ObjectId(q_id)}, {
        "$set": update,
        "$push": {"negotiation_log": remark}
    })
    return jsonify({"message": "Negotiation remark added"}), 200

@quotations_bp.route("/<q_id>/accept", methods=["POST"])
def accept_quotation(q_id):
    quotations_col.update_one({"_id": ObjectId(q_id)},
        {"$set": {"status": "accepted", "accepted_at": datetime.datetime.utcnow().isoformat()}})
    return jsonify({"message": "Quotation accepted"}), 200

@quotations_bp.route("/<q_id>/reject", methods=["POST"])
def reject_quotation(q_id):
    reason = request.json.get("reason", "")
    quotations_col.update_one({"_id": ObjectId(q_id)},
        {"$set": {"status": "rejected", "reject_reason": reason}})
    return jsonify({"message": "Quotation rejected"}), 200

@quotations_bp.route("/compare/<rfq_id>", methods=["GET"])
def compare_quotations(rfq_id):
    """Compare all quotations for an RFQ and suggest the best vendor."""
    quotes = serialize_list(quotations_col.find({"rfq_id": rfq_id, "status": {"$ne": "rejected"}}))
    if not quotes:
        return jsonify({"error": "No quotations found for this RFQ"}), 404

    # Score each quotation: lower price = better, faster delivery = better, higher rating = better
    for q in quotes:
        price_score   = 1 / q["price_per_unit"] if q["price_per_unit"] > 0 else 0
        delivery_score = 1 / q["delivery_days"] if q["delivery_days"] > 0 else 0
        rating_score  = q.get("vendor_rating", 0) / 5
        q["composite_score"] = round((price_score * 0.5 + delivery_score * 0.3 + rating_score * 0.2) * 1000, 4)

    sorted_quotes = sorted(quotes, key=lambda x: x["composite_score"], reverse=True)
    if sorted_quotes:
        sorted_quotes[0]["recommended"] = True

    return jsonify({
        "rfq_id":      rfq_id,
        "quotations":  sorted_quotes,
        "best_vendor": sorted_quotes[0]["vendor_name"] if sorted_quotes else None,
        "lowest_price": min(q["total_cost"] for q in quotes)
    }), 200
