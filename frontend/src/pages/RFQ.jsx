import React, { useEffect, useState } from "react";
import { rfqAPI, vendorAPI } from "../api";

const statusBadge = (s) => {
  const map = { open: "badge-green", closed: "badge-gray", cancelled: "badge-red" };
  return <span className={`badge ${map[s] || "badge-gray"}`}>{s}</span>;
};

const CATEGORIES = ["Raw Materials", "Services", "Equipment", "IT", "Logistics"];
const UNITS = ["pcs", "kg", "litre", "meter", "box", "set"];

function RFQModal({ rfq, onClose, onSave }) {
  const [vendors, setVendors] = useState([]);
  const [form, setForm] = useState(rfq || {
    title: "", product_name: "", quantity: "", unit: "pcs",
    specifications: "", category: "Raw Materials",
    last_date: "", budget: "", vendor_ids: [], created_by: "admin"
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    vendorAPI.getAll({ status: "active" }).then(r => setVendors(r.data)).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const toggleVendor = (id) => {
    setForm(f => ({
      ...f,
      vendor_ids: f.vendor_ids.includes(id)
        ? f.vendor_ids.filter(v => v !== id)
        : [...f.vendor_ids, id]
    }));
  };

  const handleSave = async () => {
    setLoading(true); setError("");
    try {
      if (rfq?._id) await rfqAPI.update(rfq._id, form);
      else await rfqAPI.create(form);
      onSave();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to save RFQ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{rfq?._id ? "✏️ Edit RFQ" : "📋 Create RFQ"}</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-red">⚠️ {error}</div>}

          <div className="form-section-title">RFQ Details</div>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="form-control" value={form.title} onChange={set("title")} placeholder="Procurement of Office Supplies Q3" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Product Name *</label>
              <input className="form-control" value={form.product_name} onChange={set("product_name")} placeholder="A4 Paper Reams" />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-control" value={form.category} onChange={set("category")}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Quantity *</label>
              <input className="form-control" type="number" value={form.quantity} onChange={set("quantity")} placeholder="100" />
            </div>
            <div className="form-group">
              <label className="form-label">Unit</label>
              <select className="form-control" value={form.unit} onChange={set("unit")}>
                {UNITS.map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Budget (₹)</label>
              <input className="form-control" type="number" value={form.budget} onChange={set("budget")} placeholder="50000" />
            </div>
            <div className="form-group">
              <label className="form-label">Last Date *</label>
              <input className="form-control" type="date" value={form.last_date} onChange={set("last_date")} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Specifications</label>
            <textarea className="form-control" rows={3} value={form.specifications} onChange={set("specifications")} placeholder="Detailed specifications, quality requirements..." />
          </div>

          <div className="form-section-title">Invite Vendors</div>
          {vendors.length === 0 ? (
            <div style={{ color: "var(--muted)", fontSize: 13 }}>No active vendors available</div>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {vendors.map(v => (
                <label key={v._id} style={{
                  display: "flex", alignItems: "center", gap: 6, cursor: "pointer",
                  padding: "6px 12px", borderRadius: 8, fontSize: 13,
                  background: form.vendor_ids.includes(v._id) ? "rgba(247,129,102,0.15)" : "var(--bg3)",
                  border: `1px solid ${form.vendor_ids.includes(v._id) ? "var(--accent)" : "var(--border)"}`,
                  color: form.vendor_ids.includes(v._id) ? "var(--accent)" : "var(--text)"
                }}>
                  <input type="checkbox" hidden checked={form.vendor_ids.includes(v._id)} onChange={() => toggleVendor(v._id)} />
                  {v.vendor_name}
                </label>
              ))}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : rfq?._id ? "Update RFQ" : "Create RFQ"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RFQ() {
  const [rfqs, setRfqs]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [statusF, setStatusF]   = useState("");
  const [showModal, setModal]   = useState(false);
  const [editRFQ, setEdit]      = useState(null);

  const load = () => {
    setLoading(true);
    rfqAPI.getAll({ status: statusF || undefined })
      .then(r => setRfqs(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [statusF]);

  const handleClose  = async (r) => { await rfqAPI.close(r._id); load(); };
  const handleCancel = async (r) => { if (window.confirm("Cancel this RFQ?")) { await rfqAPI.cancel(r._id); load(); } };
  const handleDelete = async (r) => { if (window.confirm("Delete this RFQ?")) { await rfqAPI.delete(r._id); load(); } };

  const filtered = rfqs.filter(r =>
    r.title?.toLowerCase().includes(search.toLowerCase()) ||
    r.product_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.rfq_number?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div><h1>📋 RFQ</h1><p>Create and manage Requests for Quotation</p></div>
        <button className="btn btn-primary" onClick={() => { setEdit(null); setModal(true); }}>
          ➕ Create RFQ
        </button>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <input className="search-input" placeholder="🔍 Search RFQs..." value={search} onChange={e => setSearch(e.target.value)} />
          <select className="filter-select" value={statusF} onChange={e => setStatusF(e.target.value)}>
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <div className="loading">⏳ Loading RFQs...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">📋</div><h3>No RFQs found</h3><p>Create your first RFQ to start procurement</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>RFQ #</th>
                <th>Title / Product</th>
                <th>Quantity</th>
                <th>Budget</th>
                <th>Last Date</th>
                <th>Vendors Invited</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r._id}>
                  <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--accent2)" }}>{r.rfq_number}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{r.title}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>{r.product_name} · {r.quantity} {r.unit}</div>
                  </td>
                  <td>{r.quantity} {r.unit}</td>
                  <td>{r.budget ? `₹${Number(r.budget).toLocaleString()}` : "–"}</td>
                  <td style={{ color: new Date(r.last_date) < new Date() ? "var(--red)" : "var(--text)" }}>
                    {r.last_date || "–"}
                  </td>
                  <td>
                    <span className="badge badge-blue">{r.vendor_ids?.length || 0} vendors</span>
                  </td>
                  <td>{statusBadge(r.status)}</td>
                  <td>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button className="btn btn-sm btn-secondary" onClick={() => { setEdit(r); setModal(true); }}>✏️</button>
                      {r.status === "open" && (
                        <button className="btn btn-sm btn-secondary" onClick={() => handleClose(r)}>🔒 Close</button>
                      )}
                      {r.status === "open" && (
                        <button className="btn btn-sm btn-red" onClick={() => handleCancel(r)}>❌</button>
                      )}
                      <button className="btn btn-sm btn-red" onClick={() => handleDelete(r)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && <RFQModal rfq={editRFQ} onClose={() => setModal(false)} onSave={() => { setModal(false); load(); }} />}
    </div>
  );
}
