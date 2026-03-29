# 🏗️ VendorERP — Procurement & Vendor Management System

A full-stack ERP-style procurement system built with **React**, **Flask**, and **MongoDB**.
Covers the complete procurement lifecycle: Vendor Registration → RFQ → Quotation Comparison → Purchase Order → Invoice → Inventory.

---

## 📸 Modules

| Module | Features |
|--------|----------|
| 🏢 **Vendor Management** | Register, categorise, rate (1–5★), blacklist vendors |
| 📋 **RFQ** | Create Requests for Quotation, invite vendors, set deadlines |
| 💬 **Quotations** | Submit quotations, compare side-by-side, auto-rank, negotiate |
| 📦 **Purchase Orders** | Create from accepted quotations, approval workflow, delivery tracking |
| 🧾 **Invoices** | Auto-generate from PO with GST + TDS, payment recording |
| 🏭 **Inventory** | Receive goods, quality check (pass/fail), return management, low-stock alerts |
| 📊 **Dashboard** | Live stats, charts for PO status, vendor categories, revenue |

---

## 🔄 Workflow

```
Vendor Register → RFQ Created → Vendors Submit Quotations
→ Compare & Select Best → Purchase Order Created
→ Manager Approves → Goods Received → Invoice Generated → Payment Recorded
```

---

## 🏗️ Tech Stack

| Layer     | Technology       |
|-----------|-----------------|
| Frontend  | React 18, React Router, Recharts |
| Backend   | Flask 3, Flask-CORS, PyJWT |
| Database  | MongoDB (pymongo) |
| Auth      | JWT Tokens |
| Styling   | Custom CSS (dark theme) |

---

## 📁 Project Structure

```
vendor-erp/
├── backend/
│   ├── app.py              ← Flask entry point
│   ├── config.py           ← App configuration
│   ├── database.py         ← MongoDB connection & helpers
│   ├── seed.py             ← Demo data seeder
│   ├── requirements.txt
│   └── routes/
│       ├── auth.py         ← /api/auth
│       ├── vendors.py      ← /api/vendors
│       ├── rfq.py          ← /api/rfq
│       ├── quotations.py   ← /api/quotations
│       ├── purchase_orders.py  ← /api/purchase-orders
│       ├── invoices.py     ← /api/invoices
│       ├── inventory.py    ← /api/inventory
│       └── dashboard.py    ← /api/dashboard
│
├── frontend/
│   ├── public/index.html
│   ├── package.json
│   └── src/
│       ├── App.jsx         ← Router + Auth shell
│       ├── api.js          ← Axios API service layer
│       ├── styles.css      ← Global dark-theme styles
│       ├── components/
│       │   ├── Sidebar.jsx
│       │   └── Header.jsx
│       └── pages/
│           ├── Login.jsx
│           ├── Dashboard.jsx
│           ├── Vendors.jsx
│           ├── RFQ.jsx
│           ├── Quotations.jsx
│           ├── PurchaseOrders.jsx
│           ├── Invoices.jsx
│           └── Inventory.jsx
│
└── docs/
    └── VendorERP_Postman_Collection.json
```

---

## 🚀 Setup & Installation

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB (running on `localhost:27017`)

---

### Step 1 — Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/vendor-erp.git
cd vendor-erp
```

---

### Step 2 — Backend Setup

```bash
cd backend
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

**Optional: Seed demo data**
```bash
python seed.py
```

**Start Flask server:**
```bash
python app.py
```
> API runs at: http://localhost:5000

---

### Step 3 — Frontend Setup

```bash
cd frontend
npm install
npm start
```
> App runs at: http://localhost:3000

---

### Step 4 — Environment Variables (optional)

Create `backend/.env`:
```env
MONGO_URI=mongodb://localhost:27017/vendor_erp
SECRET_KEY=your-super-secret-key
FLASK_DEBUG=True
```

---

## 🔑 Demo Credentials

| Role    | Email                      | Password     |
|---------|---------------------------|--------------|
| Admin   | admin@vendorerp.com        | admin123     |
| Manager | manager@vendorerp.com      | manager123   |
| Vendor  | vendor@vendorerp.com       | vendor123    |

---

## 🗄️ Database Schema (MongoDB Collections)

### `vendors`
```json
{
  "vendor_name", "company_name", "gst_number", "pan_number",
  "email", "phone", "category", "address",
  "bank_details": { "bank_name", "account_no", "ifsc_code" },
  "status",            // active | blacklisted
  "rating",            // 0-5
  "performance_score", // 0-100
  "created_at"
}
```

### `rfq`
```json
{
  "rfq_number", "title", "product_name", "quantity", "unit",
  "specifications", "category", "last_date", "budget",
  "vendor_ids",    // invited vendors
  "status",        // open | closed | cancelled
  "created_by", "created_at"
}
```

### `quotations`
```json
{
  "rfq_id", "rfq_number", "vendor_id", "vendor_name", "vendor_rating",
  "price_per_unit", "total_cost", "delivery_days",
  "validity_date", "terms", "notes",
  "status",           // submitted | accepted | rejected | negotiating
  "negotiation_log",  // [{ by, message, new_price, timestamp }]
  "composite_score",  // auto-calculated for ranking
  "created_at"
}
```

### `purchase_orders`
```json
{
  "po_number", "quotation_id", "rfq_id",
  "vendor_id", "vendor_name", "vendor_email",
  "items": [{ "product_name", "quantity", "unit", "unit_price" }],
  "subtotal", "gst_rate", "gst_amount", "total_amount",
  "delivery_date", "payment_terms", "shipping_address",
  "status",       // pending | approved | rejected | delivered | cancelled
  "approval_log", // [{ action, by, remarks, timestamp }]
  "created_by", "created_at"
}
```

### `invoices`
```json
{
  "invoice_number", "po_id", "po_number",
  "vendor_id", "vendor_name", "vendor_gst", "vendor_pan", "vendor_bank",
  "items", "subtotal", "gst_rate", "gst_amount",
  "tds_rate", "tds_amount", "total_amount",
  "payment_terms", "due_date",
  "status",           // unpaid | partial | paid | overdue
  "paid_amount",
  "payment_history",  // [{ amount, method, reference, date }]
  "created_at"
}
```

### `inventory`
```json
{
  "product_name", "category", "unit", "quantity",
  "min_stock",    // triggers low-stock alert
  "vendor_name",
  "receipt_log",  // [{ po_id, quantity, date, vendor_name }]
  "return_log",   // [{ quantity, reason, date }]
  "created_at", "updated_at"
}
```

---

## 🔗 API Endpoints Summary

### Auth
| Method | Endpoint            | Description     |
|--------|---------------------|-----------------|
| POST   | /api/auth/register  | Register user   |
| POST   | /api/auth/login     | Login → JWT     |

### Vendors
| Method | Endpoint                        | Description       |
|--------|---------------------------------|-------------------|
| GET    | /api/vendors/                   | List all          |
| POST   | /api/vendors/                   | Register vendor   |
| PUT    | /api/vendors/:id                | Update vendor     |
| POST   | /api/vendors/:id/blacklist      | Blacklist         |
| POST   | /api/vendors/:id/rate           | Rate 1-5          |

### RFQ, Quotations, PO, Invoices, Inventory
> See `docs/VendorERP_Postman_Collection.json` for full collection.

---

## 📮 Postman Collection

Import `docs/VendorERP_Postman_Collection.json` into Postman.
1. Run **Login** first — token is auto-saved
2. Replace `VENDOR_ID`, `RFQ_ID`, `PO_ID` etc. with real IDs from responses

---

## 🧠 Quotation Ranking Algorithm

Each quotation gets a `composite_score`:

```
score = (1/price × 0.5) + (1/delivery_days × 0.3) + (rating/5 × 0.2)
```

Highest score = **recommended vendor** (shown with ✨ badge in comparison view).

---

## ✨ Bonus Features Included
- ✅ Auto GST + TDS calculation on invoices
- ✅ Payment tracking (partial/full)
- ✅ Low-stock alerts with visual health bar
- ✅ Quality check on goods receipt (pass/fail → auto return if fail)
- ✅ Negotiation log on quotations
- ✅ Approval log on purchase orders
- ✅ Dashboard with Recharts pie + bar charts
- ✅ Vendor blacklist with reason tracking

---

## 📝 License
MIT License — Free to use for academic and commercial projects.
