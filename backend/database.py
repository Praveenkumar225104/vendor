from pymongo import MongoClient
from bson import ObjectId
import os

MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017/vendor_erp")
client = MongoClient(MONGO_URI)
db = client["vendor_erp"]

# Collections
vendors_col     = db["vendors"]
rfq_col         = db["rfq"]
quotations_col  = db["quotations"]
po_col          = db["purchase_orders"]
invoices_col    = db["invoices"]
inventory_col   = db["inventory"]
users_col       = db["users"]

def serialize(doc):
    """Convert MongoDB document to JSON-serializable dict."""
    if doc is None:
        return None
    doc["_id"] = str(doc["_id"])
    for k, v in doc.items():
        if isinstance(v, ObjectId):
            doc[k] = str(v)
    return doc

def serialize_list(docs):
    return [serialize(d) for d in docs]
