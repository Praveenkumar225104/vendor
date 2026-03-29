"""
seed.py – Run once to populate demo data in MongoDB
Usage: python seed.py
"""
from pymongo import MongoClient
from werkzeug.security import generate_password_hash
import datetime

client = MongoClient("mongodb://localhost:27017/vendor_erp")
db = client["vendor_erp"]

# ── Clear existing ────────────────────────────────────────
for col in ["users", "vendors", "rfq", "quotations", "purchase_orders", "invoices", "inventory"]:
    db[col].drop()
    print(f"Dropped {col}")

# ── Users ─────────────────────────────────────────────────
users = [
    {"name": "Admin User",    "email": "admin@vendorerp.com",   "password": generate_password_hash("admin123"),   "role": "admin",   "created_at": datetime.datetime.utcnow().isoformat()},
    {"name": "Mike Manager",  "email": "manager@vendorerp.com", "password": generate_password_hash("manager123"), "role": "manager", "created_at": datetime.datetime.utcnow().isoformat()},
    {"name": "Vendor User",   "email": "vendor@vendorerp.com",  "password": generate_password_hash("vendor123"),  "role": "vendor",  "created_at": datetime.datetime.utcnow().isoformat()},
]
db["users"].insert_many(users)
print("✅ Users seeded")

# ── Vendors ───────────────────────────────────────────────
vendors = [
    {
        "vendor_name": "Sharma Enterprises",
        "company_name": "Sharma Enterprises Pvt Ltd",
        "gst_number": "27AABCS1429B1ZB",
        "pan_number": "AABCS1429B",
        "email": "sharma@enterprise.com",
        "phone": "+91 9876543210",
        "category": "Raw Materials",
        "address": "MIDC, Pune, Maharashtra",
        "bank_details": {"bank_name": "SBI", "account_no": "32891234567", "ifsc_code": "SBIN0001234"},
        "status": "active",
        "rating": 4,
        "performance_score": 92,
        "documents": [],
        "created_at": datetime.datetime.utcnow().isoformat()
    },
    {
        "vendor_name": "TechParts India",
        "company_name": "TechParts India Pvt Ltd",
        "gst_number": "07AAACT2727Q1ZX",
        "pan_number": "AAACT2727Q",
        "email": "info@techparts.in",
        "phone": "+91 9123456780",
        "category": "Equipment",
        "address": "Sector 62, Noida, UP",
        "bank_details": {"bank_name": "HDFC", "account_no": "50100123456789", "ifsc_code": "HDFC0001234"},
        "status": "active",
        "rating": 5,
        "performance_score": 98,
        "documents": [],
        "created_at": datetime.datetime.utcnow().isoformat()
    },
    {
        "vendor_name": "Quick Logistics",
        "company_name": "Quick Logistics Services LLP",
        "gst_number": "33AABCQ1234P1Z5",
        "pan_number": "AABCQ1234P",
        "email": "ops@quicklogistics.com",
        "phone": "+91 8800001234",
        "category": "Logistics",
        "address": "Chennai, Tamil Nadu",
        "bank_details": {"bank_name": "ICICI", "account_no": "123456789012", "ifsc_code": "ICIC0001234"},
        "status": "active",
        "rating": 3,
        "performance_score": 78,
        "documents": [],
        "created_at": datetime.datetime.utcnow().isoformat()
    },
    {
        "vendor_name": "Bad Supplies Co",
        "company_name": "Bad Supplies Co",
        "gst_number": "29AAABZ1234A1Z1",
        "pan_number": "AAABZ1234A",
        "email": "bad@supplies.co",
        "phone": "+91 9000000000",
        "category": "Raw Materials",
        "address": "Bengaluru, Karnataka",
        "bank_details": {"bank_name": "Axis", "account_no": "912010001234567", "ifsc_code": "UTIB0001234"},
        "status": "blacklisted",
        "blacklist_reason": "Delivered damaged goods repeatedly",
        "rating": 1,
        "performance_score": 12,
        "documents": [],
        "created_at": datetime.datetime.utcnow().isoformat()
    },
]
vendor_ids = db["vendors"].insert_many(vendors).inserted_ids
print("✅ Vendors seeded")

# ── RFQs ──────────────────────────────────────────────────
rfqs = [
    {
        "rfq_number": "RFQ-2024-0001",
        "title": "Steel Rods Procurement Q1",
        "product_name": "MS Steel Rods",
        "quantity": 500,
        "unit": "kg",
        "specifications": "Grade A, 12mm diameter, IS 1786 compliant",
        "category": "Raw Materials",
        "last_date": "2024-12-31",
        "budget": 150000,
        "vendor_ids": [str(vendor_ids[0]), str(vendor_ids[1])],
        "status": "open",
        "created_by": "admin",
        "created_at": datetime.datetime.utcnow().isoformat()
    },
    {
        "rfq_number": "RFQ-2024-0002",
        "title": "Industrial Compressors",
        "product_name": "Air Compressor 5HP",
        "quantity": 3,
        "unit": "pcs",
        "specifications": "5HP single phase, 200L tank, ISI marked",
        "category": "Equipment",
        "last_date": "2024-12-20",
        "budget": 90000,
        "vendor_ids": [str(vendor_ids[1])],
        "status": "open",
        "created_by": "admin",
        "created_at": datetime.datetime.utcnow().isoformat()
    },
]
rfq_ids = db["rfq"].insert_many(rfqs).inserted_ids
print("✅ RFQs seeded")

# ── Quotations ────────────────────────────────────────────
quotations = [
    {
        "rfq_id": str(rfq_ids[0]),
        "rfq_number": "RFQ-2024-0001",
        "vendor_id": str(vendor_ids[0]),
        "vendor_name": "Sharma Enterprises",
        "vendor_rating": 4,
        "price_per_unit": 280,
        "total_cost": 140000,
        "delivery_days": 7,
        "validity_date": "2024-12-31",
        "terms": "50% advance, balance on delivery",
        "notes": "Best quality guaranteed",
        "status": "submitted",
        "negotiation_log": [],
        "created_at": datetime.datetime.utcnow().isoformat()
    },
    {
        "rfq_id": str(rfq_ids[0]),
        "rfq_number": "RFQ-2024-0001",
        "vendor_id": str(vendor_ids[1]),
        "vendor_name": "TechParts India",
        "vendor_rating": 5,
        "price_per_unit": 265,
        "total_cost": 132500,
        "delivery_days": 5,
        "validity_date": "2024-12-31",
        "terms": "Full payment after delivery",
        "notes": "ISI certified material",
        "status": "submitted",
        "negotiation_log": [],
        "created_at": datetime.datetime.utcnow().isoformat()
    },
]
q_ids = db["quotations"].insert_many(quotations).inserted_ids
print("✅ Quotations seeded")

print("\n🎉 Demo data seeded successfully!")
print("Login: admin@vendorerp.com / admin123")
