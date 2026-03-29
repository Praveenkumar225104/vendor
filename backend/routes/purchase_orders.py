from flask import Blueprint, request, jsonify
from database import po_col, quotations_col, vendors_col, rfq_col, serialize, serialize_list
from bson import ObjectId
import datetime

po_bp = Blueprint("purchase_orders", __name__)

def generate_po_number():
    count = po_col.count_documents({})
    return f"PO-{datetime.datetime.now().year}-{str(count + 1).zfill(4)}"

@po_bp.route("/", methods=["GET"])
def get_pos():
    status = request.args.get("status")
    query = {}
    if status:
        query["status"] = status
    pos = serialize_list(po_col.find(query).sort("created_at", -1))
    return jsonify(pos), 200

@po_bp.route("/<po_id>", methods=["GET"])
def get_po(po_id):
    po = po_col.find_one({"_id": ObjectId(po_id)})
    if not po:
        return jsonify({"error": "Purchase Order not found"}), 404
    return jsonify(serialize(po)), 200

@po_bp.route("/", methods=["POST"])
def create_po():
    data = request.json
    required = ["quotation_id", "vendor_id", "items", "delivery_date"]
    for f in required:
        if not data.get(f):
            return jsonify({"error": f"{f} is required"}), 400

    vendor = vendors_col.find_one({"_id": ObjectId(data["vendor_id"])})
    quotation = quotations_col.find_one({"_id": ObjectId(data["quotation_id"])})

    # Calculate totals
    items = data["items"]
    subtotal = sum(float(item.get("unit_price", 0)) * int(item.get("quantity", 0)) for item in items)
    gst_rate = float(data.get("gst_rate", 18))
    gst_amount = round(subtotal * gst_rate / 100, 2)
    total_amount = round(subtotal + gst_amount, 2)

    po = {
        "po_number":      generate_po_number(),
        "quotation_id":   data["quotation_id"],
        "rfq_id":         quotation.get("rfq_id", "") if quotation else "",
        "vendor_id":      data["vendor_id"],
        "vendor_name":    vendor.get("vendor_name", "") if vendor else "",
        "vendor_email":   vendor.get("email", "") if vendor else "",
        "items":          items,
        "subtotal":       subtotal,
        "gst_rate":       gst_rate,
        "gst_amount":     gst_amount,
        "total_amount":   total_amount,
        "delivery_date":  data["delivery_date"],
        "payment_terms":  data.get("payment_terms", "Net 30"),
        "shipping_address": data.get("shipping_address", ""),
        "status":         "pending",   # pending | approved | rejected | delivered | cancelled
        "approval_log":   [],
        "created_by":     data.get("created_by", "admin"),
        "created_at":     datetime.datetime.utcnow().isoformat()
    }
    result = po_col.insert_one(po)
    po["_id"] = str(result.inserted_id)

    # Update quotation status
    quotations_col.update_one({"_id": ObjectId(data["quotation_id"])},
        {"$set": {"status": "accepted"}})

    return jsonify(po), 201

@po_bp.route("/<po_id>/approve", methods=["POST"])
def approve_po(po_id):
    data = request.json
    entry = {
        "action":     "approved",
        "by":         data.get("by", "manager"),
        "remarks":    data.get("remarks", ""),
        "timestamp":  datetime.datetime.utcnow().isoformat()
    }
    po_col.update_one({"_id": ObjectId(po_id)}, {
        "$set":  {"status": "approved"},
        "$push": {"approval_log": entry}
    })
    return jsonify({"message": "PO approved"}), 200

@po_bp.route("/<po_id>/reject", methods=["POST"])
def reject_po(po_id):
    data = request.json
    entry = {
        "action":     "rejected",
        "by":         data.get("by", "manager"),
        "remarks":    data.get("remarks", ""),
        "timestamp":  datetime.datetime.utcnow().isoformat()
    }
    po_col.update_one({"_id": ObjectId(po_id)}, {
        "$set":  {"status": "rejected"},
        "$push": {"approval_log": entry}
    })
    return jsonify({"message": "PO rejected"}), 200

@po_bp.route("/<po_id>/deliver", methods=["POST"])
def mark_delivered(po_id):
    po_col.update_one({"_id": ObjectId(po_id)}, {
        "$set": {
            "status": "delivered",
            "delivered_at": datetime.datetime.utcnow().isoformat()
        }
    })
    return jsonify({"message": "PO marked as delivered"}), 200

@po_bp.route("/<po_id>", methods=["DELETE"])
def cancel_po(po_id):
    po_col.update_one({"_id": ObjectId(po_id)}, {"$set": {"status": "cancelled"}})
    return jsonify({"message": "PO cancelled"}), 200
