import React, { useEffect, useState } from "react";
import { quotationAPI, rfqAPI, vendorAPI } from "../api";

const statusBadge = (s) => {
  const map = { submitted: "badge-yellow", accepted: "badge-green", rejected: "badge-red", negotiating: "badge-blue" };
  return <span className={`badge ${map[s] || "badge-gray"}`}>{s}</span>;
};

function SubmitQuotationModal({ onClose, onSave }) {
  const [rfqs, setRfqs]       = useState([]);
  const [vendors, setVendors] = useState([]);
  const [form, setForm] = useState({
    rfq_id: "", vendor_id: "", price_per_unit: "", total_cost: "",
    delivery_days: "7", validity_date: "", terms: "", notes: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  useEffect(() => {
    rfqAPI.getAll({ status: "open" }).then(r => setRfqs(r.data)).catch(() => {});
    vendorAPI.getAll({ status: "active" }).then(r => setVendors(r.data)).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    setLoading(true); setError("");
    try {
      await quotationAPI.submit(form);
      onSave();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to submit quotation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>💬 Submit Quotation</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-red">⚠️ {error}</div>}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">RFQ *</label>
              <select className="form-control" value={form.rfq_id} onChange={set("rfq_id")}>
                <option value="">Select RFQ</option>
                {rfqs.map(r => <option key={r._id} value={r._id}>{r.rfq_number} - {r.product_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Vendor *</label>
              <select className="form-control" value={form.vendor_id} onChange={set("vendor_id")}>
                <option value="">Select Vendor</option>
                {vendors.map(v => <option key={v._id} value={v._id}>{v.vendor_name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Price Per Unit (₹) *</label>
              <input className="form-control" type="number" value={form.price_per_unit} onChange={set("price_per_unit")} placeholder="250" />
            </div>
            <div className="form-group">
              <label className="form-label">Total Cost (₹) *</label>
              <input className="form-control" type="number" value={form.total_cost} onChange={set("total_cost")} placeholder="25000" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Delivery Days</label>
              <input className="form-control" type="number" value={form.delivery_days} onChange={set("delivery_days")} placeholder="7" />
            </div>
            <div className="form-group">
              <label className="form-label">Validity Date *</label>
              <input className="form-control" type="date" value={form.validity_date} onChange={set("validity_date")} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Terms & Conditions</label>
            <textarea className="form-control" rows={2} value={form.terms} onChange={set("terms")} placeholder="Payment in advance, FOB delivery..." />
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-control" rows={2} value={form.notes} onChange={set("notes")} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? "Submitting..." : "Submit Quotation"}
          </button>
        </div>
      </div>
    </div>
  );
}

function CompareModal({ rfqId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    quotationAPI.compare(rfqId)
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [rfqId]);

  const handleAccept = async (qId) => {
    await quotationAPI.accept(qId);
    const r = await quotationAPI.compare(rfqId);
    setData(r.data);
  };

  const handleReject = async (qId) => {
    const reason = prompt("Reason for rejection?");
    if (reason !== null) {
      await quotationAPI.reject(qId, { reason });
      const r = await quotationAPI.compare(rfqId);
      setData(r.data);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 800 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🔍 Quotation Comparison</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {loading && <div className="loading">⏳ Analysing quotations...</div>}
          {!loading && !data && <div className="alert alert-red">No quotations found for this RFQ</div>}
          {data && (
            <>
              <div className="alert alert-green">
                🏆 Best Vendor: <strong>{data.best_vendor}</strong> &nbsp;|&nbsp; Lowest Price: <strong>₹{data.lowest_price?.toLocaleString()}</strong>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th>Vendor</th>
                      <th>Price/Unit</th>
                      <th>Total Cost</th>
                      <th>Delivery</th>
                      <th>Rating</th>
                      <th>Score</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.quotations.map((q, i) => (
                      <tr key={q._id} className={q.recommended ? "best" : ""}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{q.vendor_name}</div>
                          {q.recommended && <span className="recommended-badge">✨ Recommended</span>}
                        </td>
                        <td style={{ color: "var(--accent2)", fontWeight: 700 }}>₹{q.price_per_unit?.toLocaleString()}</td>
                        <td style={{ color: "var(--green)", fontWeight: 700 }}>₹{q.total_cost?.toLocaleString()}</td>
                        <td>{q.delivery_days} days</td>
                        <td>
                          <div style={{ display: "flex", gap: 2 }}>
                            {[1,2,3,4,5].map(s => (
                              <span key={s} style={{ color: s <= q.vendor_rating ? "var(--yellow)" : "var(--border)", fontSize: 12 }}>★</span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span style={{ fontFamily: "monospace", fontWeight: 700, color: i === 0 ? "var(--green)" : "var(--muted)" }}>
                            {q.composite_score}
                          </span>
                        </td>
                        <td>{statusBadge(q.status)}</td>
                        <td>
                          {q.status === "submitted" && (
                            <div style={{ display: "flex", gap: 4 }}>
                              <button className="btn btn-sm btn-green" onClick={() => handleAccept(q._id)}>✅ Accept</button>
                              <button className="btn btn-sm btn-red" onClick={() => handleReject(q._id)}>❌</button>
                            </div>
                          )}
                          {q.status !== "submitted" && <span className="badge badge-gray">{q.status}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

export default function Quotations() {
  const [quotes, setQuotes]     = useState([]);
  const [rfqs, setRfqs]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setModal]   = useState(false);
  const [compareRFQ, setCompare] = useState(null);
  const [rfqFilter, setRFQF]    = useState("");

  const load = () => {
    setLoading(true);
    quotationAPI.getAll({ rfq_id: rfqFilter || undefined })
      .then(r => setQuotes(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
    rfqAPI.getAll().then(r => setRfqs(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, [rfqFilter]);

  return (
    <div>
      <div className="page-header">
        <div><h1>💬 Quotations</h1><p>Submit and compare vendor quotations</p></div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-secondary" onClick={() => {
            const rfqId = prompt("Enter RFQ ID to compare quotations:");
            if (rfqId) setCompare(rfqId);
          }}>📊 Compare</button>
          <button className="btn btn-primary" onClick={() => setModal(true)}>➕ Submit Quotation</button>
        </div>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <select className="filter-select" value={rfqFilter} onChange={e => setRFQF(e.target.value)}>
            <option value="">All RFQs</option>
            {rfqs.map(r => <option key={r._id} value={r._id}>{r.rfq_number} - {r.product_name}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="loading">⏳ Loading quotations...</div>
        ) : quotes.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">💬</div><h3>No quotations yet</h3><p>Vendors haven't submitted any quotations yet</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>RFQ #</th>
                <th>Vendor</th>
                <th>Price/Unit</th>
                <th>Total Cost</th>
                <th>Delivery</th>
                <th>Validity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {quotes.map(q => (
                <tr key={q._id}>
                  <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--accent2)" }}>{q.rfq_number}</td>
                  <td style={{ fontWeight: 700 }}>{q.vendor_name}</td>
                  <td>₹{q.price_per_unit?.toLocaleString()}</td>
                  <td style={{ fontWeight: 700, color: "var(--green)" }}>₹{q.total_cost?.toLocaleString()}</td>
                  <td>{q.delivery_days} days</td>
                  <td>{q.validity_date}</td>
                  <td>{statusBadge(q.status)}</td>
                  <td>
                    <div style={{ display: "flex", gap: 4 }}>
                      {q.status === "submitted" && (
                        <>
                          <button className="btn btn-sm btn-green" onClick={async () => { await quotationAPI.accept(q._id); load(); }}>✅</button>
                          <button className="btn btn-sm btn-red" onClick={async () => {
                            const r = prompt("Rejection reason?");
                            if (r !== null) { await quotationAPI.reject(q._id, { reason: r }); load(); }
                          }}>❌</button>
                        </>
                      )}
                      <button className="btn btn-sm btn-secondary" onClick={() => setCompare(q.rfq_id)}>📊</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && <SubmitQuotationModal onClose={() => setModal(false)} onSave={() => { setModal(false); load(); }} />}
      {compareRFQ && <CompareModal rfqId={compareRFQ} onClose={() => setCompare(null)} />}
    </div>
  );
}
