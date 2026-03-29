from flask import Flask
from flask_cors import CORS
from config import Config
from routes.vendors import vendors_bp
from routes.rfq import rfq_bp
from routes.quotations import quotations_bp
from routes.purchase_orders import po_bp
from routes.invoices import invoices_bp
from routes.inventory import inventory_bp
from routes.auth import auth_bp
from routes.dashboard import dashboard_bp

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(vendors_bp, url_prefix="/api/vendors")
    app.register_blueprint(rfq_bp, url_prefix="/api/rfq")
    app.register_blueprint(quotations_bp, url_prefix="/api/quotations")
    app.register_blueprint(po_bp, url_prefix="/api/purchase-orders")
    app.register_blueprint(invoices_bp, url_prefix="/api/invoices")
    app.register_blueprint(inventory_bp, url_prefix="/api/inventory")
    app.register_blueprint(dashboard_bp, url_prefix="/api/dashboard")

    @app.route("/")
    def health():
        return {"status": "ok", "message": "Vendor ERP API is running"}, 200

    return app

if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, port=5000)
