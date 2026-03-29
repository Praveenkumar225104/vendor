import os
from datetime import timedelta

class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "vendor-erp-secret-key-2024")
    MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017/vendor_erp")
    JWT_EXPIRATION = timedelta(hours=24)
    DEBUG = os.environ.get("FLASK_DEBUG", "True") == "True"
