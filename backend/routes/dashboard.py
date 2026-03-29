from flask import Blueprint, jsonify
from database import vendors_col, rfq_col, quotations_col, po_col, invoices_col, inventory_col
import datetime

dashboard_bp = Blueprint("dashboard", __name__)

@dashboard_bp.route("/stats", methods=["GET"])
def get_stats():
    now = datetime.datetime.utcnow()
    thirty_days_ago = (now - datetime.timedelta(days=30)).isoformat()

    total_vendors    = vendors_col.count_documents({})
    active_vendors   = vendors_col.count_documents({"status": "active"})
    blacklisted      = vendors_col.count_documents({"status": "blacklisted"})

    open_rfqs        = rfq_col.count_documents({"status": "open"})
    total_rfqs       = rfq_col.count_documents({})

    total_quotations = quotations_col.count_documents({})
    pending_quotes   = quotations_col.count_documents({"status": "submitted"})

    total_pos        = po_col.count_documents({})
    pending_pos      = po_col.count_documents({"status": "pending"})
    approved_pos     = po_col.count_documents({"status": "approved"})
    delivered_pos    = po_col.count_documents({"status": "delivered"})

    total_invoices   = invoices_col.count_documents({})
    unpaid_invoices  = invoices_col.count_documents({"status": "unpaid"})
    paid_invoices    = invoices_col.count_documents({"status": "paid"})

    # Revenue from paid invoices
    paid_docs = list(invoices_col.find({"status": "paid"}))
    total_revenue = sum(doc.get("total_amount", 0) for doc in paid_docs)

    # Pending payment amount
    unpaid_docs = list(invoices_col.find({"status": {"$in": ["unpaid", "partial"]}}))
    pending_payment = sum(doc.get("total_amount", 0) - doc.get("paid_amount", 0) for doc in unpaid_docs)

    low_stock_count = inventory_col.count_documents({"$expr": {"$lt": ["$quantity", "$min_stock"]}})

    # Vendor categories breakdown
    pipeline = [{"$group": {"_id": "$category", "count": {"$sum": 1}}}]
    category_data = list(vendors_col.aggregate(pipeline))
    vendor_categories = {doc["_id"]: doc["count"] for doc in category_data}

    # PO status breakdown
    po_pipeline = [{"$group": {"_id": "$status", "count": {"$sum": 1}}}]
    po_status = list(po_col.aggregate(po_pipeline))
    po_breakdown = {doc["_id"]: doc["count"] for doc in po_status}

    return jsonify({
        "vendors": {
            "total": total_vendors,
            "active": active_vendors,
            "blacklisted": blacklisted,
            "by_category": vendor_categories
        },
        "rfq": {"total": total_rfqs, "open": open_rfqs},
        "quotations": {"total": total_quotations, "pending": pending_quotes},
        "purchase_orders": {
            "total": total_pos,
            "pending": pending_pos,
            "approved": approved_pos,
            "delivered": delivered_pos,
            "breakdown": po_breakdown
        },
        "invoices": {
            "total": total_invoices,
            "unpaid": unpaid_invoices,
            "paid": paid_invoices
        },
        "financials": {
            "total_revenue": round(total_revenue, 2),
            "pending_payment": round(pending_payment, 2)
        },
        "inventory": {"low_stock_alerts": low_stock_count}
    }), 200
