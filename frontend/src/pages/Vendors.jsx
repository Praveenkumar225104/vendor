import React, { useEffect, useState } from "react";
import { vendorAPI } from "../api";

const CATEGORIES = ["Raw Materials", "Services", "Equipment", "IT", "Logistics"];

const statusBadge = (s) => {
  if (s === "active")      return <span className="badge badge-green">Active</span>;
  if (s === "blacklisted") return <span className="badge badge-red">Blacklisted</span>;
  return <span className="badge badge-gray">{s}</span>;
};

const Stars = ({ rating }) => (
  <div className="stars">
    {[1,2,3,4,5].map(i => (
      <span key={i} className={`star ${i <= rating ? "filled" : ""}`}>★</span>
    ))}
  </div>
);

function VendorModal({ vendor, onClose, onSave }) {
  const [form, setForm] = useState(vendor || {
    vendor_name: "", company_name: "", gst_number: "", pan_number: "",
    email: "", phone: "", category: "Raw Materials", address: "",
    bank_name: "", account_no: "", ifsc_code: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    setLoading(true); setError("");
    try {
      if (vendor?._id) {
        await vendorAPI.update(vendor._id, form);
      } else {
        await vendorAPI.create(form);
      }
      onSave();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to save vendor");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{vendor?._id ? "✏️ Edit Vendor" : "➕ Register Vendor"}</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-red">⚠️ {error}</div>}

          <div className="form-section-title">Basic Information</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Vendor Name *</label>
              <input className="form-control" value={form.vendor_name} onChange={set("vendor_name")} placeholder="John Supplies" />
            </div>
            <div className="form-group">
              <label className="form-label">Company Name *</label>
              <input className="form-control" value={form.company_name} onChange={set("company_name")} placeholder="ABC Pvt Ltd" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">GST Number *</label>
              <input className="form-control" value={form.gst_number} onChange={set("gst_number")} placeholder="22AAAAA0000A1Z5" />
            </div>
            <div className="form-group">
              <label className="form-label">PAN Number *</label>
              <input className="form-control" value={form.pan_number} onChange={set("pan_number")} placeholder="AAAAA0000A" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input className="form-control" type="email" value={form.email} onChange={set("email")} placeholder="vendor@company.com" />
            </div>
            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input className="form-control" value={form.phone} onChange={set("phone")} placeholder="+91 9876543210" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-control" value={form.category} onChange={set("category")}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-control" value={form.address} onChange={set("address")} placeholder="City, State" />
            </div>
          </div>

          <div className="form-section-title">Bank Details</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Bank Name</label>
              <input className="form-control" value={form.bank_name} onChange={set("bank_name")} placeholder="SBI" />
            </div>
            <div className="form-group">
              <label className="form-label">Account No</label>
              <input className="form-control" value={form.account_no} onChange={set("account_no")} placeholder="1234567890" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">IFSC Code</label>
            <input className="form-control" value={form.ifsc_code} onChange={set("ifsc_code")} placeholder="SBIN0001234" />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : vendor?._id ? "Update Vendor" : "Register Vendor"}
          </button>
        </div>
      </div>
    </div>
  );
}

function RateModal({ vendor, onClose, onSave }) {
  const [rating, setRating] = useState(vendor.rating || 0);
  const handleSave = async () => {
    await vendorAPI.rate(vendor._id, { rating });
    onSave();
    onClose();
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 360 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>⭐ Rate Vendor</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: "center" }}>
          <div style={{ marginBottom: 8, color: "var(--muted)" }}>{vendor.vendor_name}</div>
          <div style={{ display: "flex", justifyContent: "center", gap: 8, fontSize: 32, cursor: "pointer" }}>
            {[1,2,3,4,5].map(i => (
              <span key={i} onClick={() => setRating(i)} style={{ color: i <= rating ? "var(--yellow)" : "var(--border)" }}>★</span>
            ))}
          </div>
          <div style={{ marginTop: 8, color: "var(--muted)", fontSize: 13 }}>{rating} / 5 stars</div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save Rating</button>
        </div>
      </div>
    </div>
  );
}

export default function Vendors() {
  const [vendors, setVendors]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [catFilter, setCat]     = useState("");
  const [statFilter, setStat]   = useState("");
  const [showModal, setModal]   = useState(false);
  const [editVendor, setEdit]   = useState(null);
  const [rateVendor, setRate]   = useState(null);

  const load = () => {
    setLoading(true);
    vendorAPI.getAll({ category: catFilter || undefined, status: statFilter || undefined })
      .then(r => setVendors(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [catFilter, statFilter]);

  const handleBlacklist = async (v) => {
    const reason = prompt(`Reason for blacklisting ${v.vendor_name}?`);
    if (reason !== null) { await vendorAPI.blacklist(v._id, { reason }); load(); }
  };
  const handleActivate  = async (v) => { await vendorAPI.activate(v._id); load(); };
  const handleDelete    = async (v) => {
    if (window.confirm(`Delete vendor "${v.vendor_name}"?`)) { await vendorAPI.delete(v._id); load(); }
  };

  const filtered = vendors.filter(v =>
    v.vendor_name?.toLowerCase().includes(search.toLowerCase()) ||
    v.company_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div><h1>🏢 Vendors</h1><p>Manage all your suppliers and partners</p></div>
        <button className="btn btn-primary" onClick={() => { setEdit(null); setModal(true); }}>
          ➕ Register Vendor
        </button>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <input className="search-input" placeholder="🔍 Search vendors..." value={search} onChange={e => setSearch(e.target.value)} />
          <select className="filter-select" value={catFilter} onChange={e => setCat(e.target.value)}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select className="filter-select" value={statFilter} onChange={e => setStat(e.target.value)}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="blacklisted">Blacklisted</option>
          </select>
        </div>

        {loading ? (
          <div className="loading">⏳ Loading vendors...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">🏢</div><h3>No vendors found</h3><p>Register your first vendor to get started</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Vendor / Company</th>
                <th>Category</th>
                <th>Contact</th>
                <th>GST Number</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(v => (
                <tr key={v._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{v.vendor_name}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>{v.company_name}</div>
                  </td>
                  <td><span className="badge badge-blue">{v.category}</span></td>
                  <td>
                    <div>{v.email}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>{v.phone}</div>
                  </td>
                  <td style={{ fontFamily: "monospace", fontSize: 12 }}>{v.gst_number}</td>
                  <td><Stars rating={v.rating || 0} /></td>
                  <td>{statusBadge(v.status)}</td>
                  <td>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button className="btn btn-sm btn-secondary" title="Edit" onClick={() => { setEdit(v); setModal(true); }}>✏️</button>
                      <button className="btn btn-sm btn-secondary" title="Rate" onClick={() => setRate(v)}>⭐</button>
                      {v.status === "active"
                        ? <button className="btn btn-sm btn-red" onClick={() => handleBlacklist(v)}>🚫</button>
                        : <button className="btn btn-sm btn-green" onClick={() => handleActivate(v)}>✅</button>}
                      <button className="btn btn-sm btn-red" onClick={() => handleDelete(v)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && <VendorModal vendor={editVendor} onClose={() => setModal(false)} onSave={() => { setModal(false); load(); }} />}
      {rateVendor && <RateModal vendor={rateVendor} onClose={() => setRate(null)} onSave={load} />}
    </div>
  );
}
