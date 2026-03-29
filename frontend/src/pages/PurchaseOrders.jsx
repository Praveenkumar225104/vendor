import React, { useEffect, useState } from "react";
import { poAPI, quotationAPI, vendorAPI } from "../api";

const statusBadge = (s) => {
  const map = {
    pending: "badge-yellow", approved: "badge-green", rejected: "badge-red",
    delivered: "badge-blue", cancelled: "badge-gray"
  };
  return <span className={`badge ${map[s] || "badge-gray"}`}>{s}</span>;
};

function CreatePOModal({ onClose, onSave }) {
  const [quotes, setQuotes] = useState([]);
  const [form, setForm] = useState({
    quotation_id: "", vendor_id: "",
    items: [{ product_name: "", quantity: 1, unit: "pcs", unit_price: 0 }],
    delivery_date: "", payment_terms: "Net 30",
    gst_rate: 18, shipping_address: "", created_by: "admin"
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    quotationAPI.getAll().then(r => setQuotes(r.data.filter(q => q.status === "accepted"))).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const setItem = (i, k) => (e) => {
    setForm(f => {
      const items = [...f.items];
      items[i] = { ...items[i], [k]: e.target.value };
      return { ...f, items };
    });
  };
  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { product_name: "", quantity: 1, unit: "pcs", unit_price: 0 }] }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));

  const onQuoteChange = (e) => {
    const qId = e.target.value;
    const q   = quotes.find(q => q._id === qId);
    setForm(f => ({
      ...f,
      quotation_id: qId,
      vendor_id: q?.vendor_id || "",
      items: q ? [{ product_name: "Refer RFQ", quantity: 1, unit: "pcs", unit_price: q.price_per_unit }] : f.items
    }));
  };

  const subtotal = form.items.reduce((s, i) => s + (parseFloat(i.unit_price || 0) * parseInt(i.quantity || 0)), 0);
  const gst      = subtotal * parseFloat(form.gst_rate) / 100;
  const total    = subtotal + gst;

  const handleSave = async () => {
    setLoading(true); setError("");
    try {
      await poAPI.create(form);
      onSave();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to create PO");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📦 Create Purchase Order</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-red">⚠️ {error}</div>}

          <div className="form-section-title">Link to Quotation</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Accepted Quotation *</label>
              <select className="form-control" value={form.quotation_id} onChange={onQuoteChange}>
                <option value="">Select Quotation</option>
                {quotes.map(q => <option key={q._id} value={q._id}>{q.vendor_name} – ₹{q.total_cost?.toLocaleString()}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Delivery Date *</label>
              <input className="form-control" type="date" value={form.delivery_date} onChange={set("delivery_date")} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Payment Terms</label>
              <select className="form-control" value={form.payment_terms} onChange={set("payment_terms")}>
                <option>Net 30</option>
                <option>Net 60</option>
                <option>Net 15</option>
                <option>Immediate</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">GST Rate (%)</label>
              <input className="form-control" type="number" value={form.gst_rate} onChange={set("gst_rate")} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Shipping Address</label>
            <input className="form-control" value={form.shipping_address} onChange={set("shipping_address")} placeholder="123, Industrial Area, City" />
          </div>

          <div className="form-section-title">
            Line Items
            <button className="btn btn-sm btn-secondary" style={{ marginLeft: 12 }} onClick={addItem}>+ Add Item</button>
          </div>
          {form.items.map((item, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr auto", gap: 8, marginBottom: 8 }}>
              <input className="form-control" placeholder="Product name" value={item.product_name} onChange={setItem(i, "product_name")} />
              <input className="form-control" type="number" placeholder="Qty" value={item.quantity} onChange={setItem(i, "quantity")} />
              <input className="form-control" placeholder="Unit" value={item.unit} onChange={setItem(i, "unit")} />
              <input className="form-control" type="number" placeholder="Unit Price" value={item.unit_price} onChange={setItem(i, "unit_price")} />
              <button className="btn-icon" onClick={() => removeItem(i)} style={{ color: "var(--red)" }}>✕</button>
            </div>
          ))}

          <div style={{ background: "var(--bg3)", borderRadius: 8, padding: 12, marginTop: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
              <span>Subtotal</span><span>₹{subtotal.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4, color: "var(--muted)" }}>
              <span>GST ({form.gst_rate}%)</span><span>₹{gst.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, borderTop: "1px solid var(--border)", paddingTop: 8 }}>
              <span>Total</span><span style={{ color: "var(--green)" }}>₹{total.toFixed(2)}</span>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? "Creating..." : "Create PO"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PurchaseOrders() {
  const [pos, setPos]         = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setModal] = useState(false);
  const [statusF, setStatusF] = useState("");

  const load = () => {
    setLoading(true);
    poAPI.getAll({ status: statusF || undefined })
      .then(r => setPos(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [statusF]);

  const handleApprove = async (po) => {
    const remarks = prompt("Approval remarks?") || "";
    await poAPI.approve(po._id, { by: "admin", remarks });
    load();
  };
  const handleReject = async (po) => {
    const remarks = prompt("Rejection reason?") || "";
    await poAPI.reject(po._id, { by: "admin", remarks });
    load();
  };
  const handleDeliver = async (po) => { await poAPI.deliver(po._id); load(); };
  const handleCancel  = async (po) => { if (window.confirm("Cancel this PO?")) { await poAPI.cancel(po._id); load(); } };

  return (
    <div>
      <div className="page-header">
        <div><h1>📦 Purchase Orders</h1><p>Create, approve and track purchase orders</p></div>
        <button className="btn btn-primary" onClick={() => setModal(true)}>➕ Create PO</button>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <select className="filter-select" value={statusF} onChange={e => setStatusF(e.target.value)}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <div className="loading">⏳ Loading purchase orders...</div>
        ) : pos.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">📦</div><h3>No Purchase Orders</h3><p>Create a PO from an accepted quotation</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>PO #</th>
                <th>Vendor</th>
                <th>Items</th>
                <th>Total Amount</th>
                <th>Delivery Date</th>
                <th>Payment Terms</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pos.map(p => (
                <tr key={p._id}>
                  <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--accent2)" }}>{p.po_number}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{p.vendor_name}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>{p.vendor_email}</div>
                  </td>
                  <td><span className="badge badge-blue">{p.items?.length || 0} items</span></td>
                  <td style={{ fontWeight: 700, color: "var(--green)" }}>₹{p.total_amount?.toLocaleString()}</td>
                  <td>{p.delivery_date}</td>
                  <td><span className="badge badge-purple">{p.payment_terms}</span></td>
                  <td>{statusBadge(p.status)}</td>
                  <td>
                    <div style={{ display: "flex", gap: 4 }}>
                      {p.status === "pending" && (
                        <>
                          <button className="btn btn-sm btn-green" onClick={() => handleApprove(p)}>✅ Approve</button>
                          <button className="btn btn-sm btn-red" onClick={() => handleReject(p)}>❌ Reject</button>
                        </>
                      )}
                      {p.status === "approved" && (
                        <button className="btn btn-sm btn-secondary" onClick={() => handleDeliver(p)}>🚚 Deliver</button>
                      )}
                      {["pending", "approved"].includes(p.status) && (
                        <button className="btn btn-sm btn-red" onClick={() => handleCancel(p)}>🗑️</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && <CreatePOModal onClose={() => setModal(false)} onSave={() => { setModal(false); load(); }} />}
    </div>
  );
}
