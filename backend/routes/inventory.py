from flask import Blueprint, request, jsonify
from database import inventory_col, po_col, serialize, serialize_list
from bson import ObjectId
import datetime

inventory_bp = Blueprint("inventory", __name__)

@inventory_bp.route("/", methods=["GET"])
def get_inventory():
    category = request.args.get("category")
    query = {}
    if category:
        query["category"] = category
    items = serialize_list(inventory_col.find(query).sort("updated_at", -1))
    return jsonify(items), 200

@inventory_bp.route("/<item_id>", methods=["GET"])
def get_item(item_id):
    item = inventory_col.find_one({"_id": ObjectId(item_id)})
    if not item:
        return jsonify({"error": "Item not found"}), 404
    return jsonify(serialize(item)), 200

@inventory_bp.route("/receive", methods=["POST"])
def receive_goods():
    """Record goods receipt from a PO delivery."""
    data = request.json
    po_id = data.get("po_id")
    if not po_id:
        return jsonify({"error": "po_id is required"}), 400

    po = po_col.find_one({"_id": ObjectId(po_id)})
    if not po:
        return jsonify({"error": "PO not found"}), 404

    results = []
    for item in data.get("items", []):
        product_name = item.get("product_name", "")
        quantity     = int(item.get("quantity", 0))
        quality      = item.get("quality_check", "pass")  # pass | fail
        unit         = item.get("unit", "pcs")
        category     = item.get("category", "General")

        if quality == "fail":
            results.append({
                "product":  product_name,
                "status":   "rejected",
                "quantity": quantity,
                "reason":   item.get("reject_reason", "Quality check failed")
            })
            continue

        # Update or create inventory record
        existing = inventory_col.find_one({"product_name": product_name})
        now = datetime.datetime.utcnow().isoformat()
        if existing:
            inventory_col.update_one(
                {"product_name": product_name},
                {"$inc": {"quantity": quantity},
                 "$set": {"updated_at": now},
                 "$push": {"receipt_log": {
                     "po_id": po_id, "quantity": quantity,
                     "date": now, "vendor_name": po.get("vendor_name", "")
                 }}}
            )
        else:
            inventory_col.insert_one({
                "product_name": product_name,
                "category":     category,
                "unit":         unit,
                "quantity":     quantity,
                "min_stock":    item.get("min_stock", 10),
                "po_id":        po_id,
                "vendor_name":  po.get("vendor_name", ""),
                "receipt_log":  [{
                    "po_id": po_id, "quantity": quantity,
                    "date": now, "vendor_name": po.get("vendor_name", "")
                }],
                "created_at": now,
                "updated_at": now
            })
        results.append({"product": product_name, "status": "received", "quantity": quantity})

    # Mark PO as delivered
    po_col.update_one({"_id": ObjectId(po_id)},
        {"$set": {"status": "delivered", "delivered_at": datetime.datetime.utcnow().isoformat()}})

    return jsonify({"message": "Goods received", "results": results}), 200

@inventory_bp.route("/<item_id>/return", methods=["POST"])
def return_goods(item_id):
    data = request.json
    quantity = int(data.get("quantity", 0))
    reason   = data.get("reason", "Damaged")
    inventory_col.update_one(
        {"_id": ObjectId(item_id)},
        {"$inc": {"quantity": -quantity},
         "$push": {"return_log": {
             "quantity": quantity,
             "reason": reason,
             "date": datetime.datetime.utcnow().isoformat()
         }}}
    )
    return jsonify({"message": "Goods returned", "quantity": quantity}), 200

@inventory_bp.route("/low-stock", methods=["GET"])
def low_stock():
    items = serialize_list(inventory_col.find({"$expr": {"$lt": ["$quantity", "$min_stock"]}}))
    return jsonify(items), 200
