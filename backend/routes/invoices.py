from flask import Blueprint, request, jsonify
from database import invoices_col, po_col, vendors_col, serialize, serialize_list
from bson import ObjectId
import datetime

invoices_bp = Blueprint("invoices", __name__)

def generate_invoice_number():
    count = invoices_col.count_documents({})
    return f"INV-{datetime.datetime.now().year}-{str(count + 1).zfill(4)}"

def calculate_due_date(payment_terms: str) -> str:
    days = 0
    if "30" in payment_terms:
        days = 30
    elif "60" in payment_terms:
        days = 60
    elif "15" in payment_terms:
        days = 15
    elif "immediate" in payment_terms.lower():
        days = 0
    due = datetime.datetime.utcnow() + datetime.timedelta(days=days)
    return due.strftime("%Y-%m-%d")

@invoices_bp.route("/", methods=["GET"])
def get_invoices():
    status = request.args.get("status")
    query = {}
    if status:
        query["status"] = status
    invoices = serialize_list(invoices_col.find(query).sort("created_at", -1))
    return jsonify(invoices), 200

@invoices_bp.route("/<inv_id>", methods=["GET"])
def get_invoice(inv_id):
    inv = invoices_col.find_one({"_id": ObjectId(inv_id)})
    if not inv:
        return jsonify({"error": "Invoice not found"}), 404
    return jsonify(serialize(inv)), 200

@invoices_bp.route("/generate", methods=["POST"])
def generate_invoice():
    """Auto-generate invoice from a Purchase Order."""
    data = request.json
    po_id = data.get("po_id")
    if not po_id:
        return jsonify({"error": "po_id is required"}), 400

    po = po_col.find_one({"_id": ObjectId(po_id)})
    if not po:
        return jsonify({"error": "Purchase Order not found"}), 404
    if po.get("status") not in ["approved", "delivered"]:
        return jsonify({"error": "PO must be approved or delivered to generate invoice"}), 400

    # Check if invoice already exists
    if invoices_col.find_one({"po_id": po_id}):
        return jsonify({"error": "Invoice already generated for this PO"}), 409

    vendor = vendors_col.find_one({"_id": ObjectId(po["vendor_id"])})

    subtotal     = po.get("subtotal", 0)
    gst_rate     = po.get("gst_rate", 18)
    gst_amount   = po.get("gst_amount", 0)
    tds_rate     = float(data.get("tds_rate", 2))
    tds_amount   = round(subtotal * tds_rate / 100, 2)
    total_amount = round(subtotal + gst_amount - tds_amount, 2)

    payment_terms = po.get("payment_terms", "Net 30")

    invoice = {
        "invoice_number":  generate_invoice_number(),
        "po_id":           po_id,
        "po_number":       po.get("po_number", ""),
        "vendor_id":       po["vendor_id"],
        "vendor_name":     po.get("vendor_name", ""),
        "vendor_gst":      vendor.get("gst_number", "") if vendor else "",
        "vendor_pan":      vendor.get("pan_number", "") if vendor else "",
        "vendor_bank":     vendor.get("bank_details", {}) if vendor else {},
        "items":           po.get("items", []),
        "subtotal":        subtotal,
        "gst_rate":        gst_rate,
        "gst_amount":      gst_amount,
        "tds_rate":        tds_rate,
        "tds_amount":      tds_amount,
        "total_amount":    total_amount,
        "payment_terms":   payment_terms,
        "due_date":        calculate_due_date(payment_terms),
        "status":          "unpaid",    # unpaid | partial | paid | overdue
        "payment_history": [],
        "notes":           data.get("notes", ""),
        "created_at":      datetime.datetime.utcnow().isoformat()
    }
    result = invoices_col.insert_one(invoice)
    invoice["_id"] = str(result.inserted_id)
    return jsonify(invoice), 201

@invoices_bp.route("/<inv_id>/pay", methods=["POST"])
def record_payment(inv_id):
    data = request.json
    amount = float(data.get("amount", 0))
    if amount <= 0:
        return jsonify({"error": "Payment amount must be positive"}), 400

    inv = invoices_col.find_one({"_id": ObjectId(inv_id)})
    if not inv:
        return jsonify({"error": "Invoice not found"}), 404

    payment = {
        "amount":     amount,
        "method":     data.get("method", "bank_transfer"),
        "reference":  data.get("reference", ""),
        "date":       datetime.datetime.utcnow().isoformat()
    }

    paid_so_far = sum(p["amount"] for p in inv.get("payment_history", []))
    new_paid    = paid_so_far + amount
    new_status  = "paid" if new_paid >= inv["total_amount"] else "partial"

    invoices_col.update_one({"_id": ObjectId(inv_id)}, {
        "$set":  {"status": new_status, "paid_amount": new_paid},
        "$push": {"payment_history": payment}
    })
    return jsonify({"message": "Payment recorded", "status": new_status, "paid_amount": new_paid}), 200

@invoices_bp.route("/<inv_id>/approve", methods=["POST"])
def approve_invoice(inv_id):
    invoices_col.update_one({"_id": ObjectId(inv_id)},
        {"$set": {"approved": True, "approved_at": datetime.datetime.utcnow().isoformat()}})
    return jsonify({"message": "Invoice approved"}), 200
