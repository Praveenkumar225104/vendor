import React, { useEffect, useState } from "react";
import { invoiceAPI, poAPI } from "../api";

const statusBadge = (s) => {
  const map = { unpaid: "badge-red", partial: "badge-yellow", paid: "badge-green", overdue: "badge-orange" };
  return <span className={`badge ${map[s] || "badge-gray"}`}>{s}</span>;
};

function GenerateModal({ onClose, onSave }) {
  const [pos, setPos]       = useState([]);
  const [form, setForm]     = useState({ po_id: "", tds_rate: "2", notes: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");

  useEffect(() => {
    poAPI.getAll({ status: "approved" }).then(r => setPos(r.data)).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    setLoading(true); setError("");
    try {
      await invoiceAPI.generate(form);
      onSave();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to generate invoice");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🧾 Generate Invoice</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-red">⚠️ {error}</div>}
          <div className="form-group">
            <label className="form-label">Select Approved PO *</label>
            <select className="form-control" value={form.po_id} onChange={set("po_id")}>
              <option value="">Select Purchase Order</option>
              {pos.map(p => (
                <option key={p._id} value={p._id}>
                  {p.po_number} – {p.vendor_name} – ₹{p.total_amount?.toLocaleString()}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">TDS Rate (%)</label>
            <input className="form-control" type="number" value={form.tds_rate} onChange={set("tds_rate")} />
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-control" rows={2} value={form.notes} onChange={set("notes")} placeholder="Additional notes on invoice" />
          </div>
          <div style={{ padding: 12, background: "var(--bg3)", borderRadius: 8, fontSize: 12, color: "var(--muted)" }}>
            💡 Invoice will auto-calculate GST, TDS and set due date based on payment terms.
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? "Generating..." : "Generate Invoice"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PaymentModal({ invoice, onClose, onSave }) {
  const [form, setForm] = useState({ amount: invoice.total_amount - (invoice.paid_amount || 0), method: "bank_transfer", reference: "" });
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    setLoading(true);
    try {
      await invoiceAPI.pay(invoice._id, form);
      onSave();
      onClose();
    } catch (e) {
      alert(e.response?.data?.error || "Failed to record payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>💳 Record Payment</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div style={{ marginBottom: 16, padding: 12, background: "var(--bg3)", borderRadius: 8 }}>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>Invoice</div>
            <div style={{ fontWeight: 700 }}>{invoice.invoice_number}</div>
            <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>
              Total: ₹{invoice.total_amount?.toLocaleString()} &nbsp;|&nbsp;
              Remaining: ₹{(invoice.total_amount - (invoice.paid_amount || 0)).toLocaleString()}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Payment Amount (₹) *</label>
            <input className="form-control" type="number" value={form.amount} onChange={set("amount")} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <select className="form-control" value={form.method} onChange={set("method")}>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cheque">Cheque</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Reference No</label>
              <input className="form-control" value={form.reference} onChange={set("reference")} placeholder="NEFT/UTR/CHQ no." />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? "Recording..." : "Record Payment"}
          </button>
        </div>
      </div>
    </div>
  );
}

function InvoiceDetailModal({ invoice, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🧾 Invoice Preview</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="invoice-preview">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <h2>TAX INVOICE</h2>
                <div style={{ fontSize: 13, color: "#666", marginTop: 4 }}>VendorERP Procurement System</div>
              </div>
              <div style={{ textAlign: "right", fontSize: 12 }}>
                <div><strong>Invoice No:</strong> {invoice.invoice_number}</div>
                <div><strong>PO No:</strong> {invoice.po_number}</div>
                <div><strong>Date:</strong> {invoice.created_at?.split("T")[0]}</div>
                <div><strong>Due Date:</strong> {invoice.due_date}</div>
              </div>
            </div>

            <div style={{ marginBottom: 16, padding: "10px 0", borderTop: "1px solid #eee", borderBottom: "1px solid #eee" }}>
              <strong>Billed To:</strong><br />
              {invoice.vendor_name}<br />
              <span style={{ color: "#666" }}>GST: {invoice.vendor_gst} | PAN: {invoice.vendor_pan}</span>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12, fontSize: 12 }}>
              <thead>
                <tr style={{ background: "#f5f5f5" }}>
                  <th style={{ padding: "6px 8px", textAlign: "left" }}>Item</th>
                  <th style={{ padding: "6px 8px", textAlign: "right" }}>Qty</th>
                  <th style={{ padding: "6px 8px", textAlign: "right" }}>Unit Price</th>
                  <th style={{ padding: "6px 8px", textAlign: "right" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items?.map((item, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #eee" }}>
                    <td style={{ padding: "6px 8px" }}>{item.product_name}</td>
                    <td style={{ padding: "6px 8px", textAlign: "right" }}>{item.quantity} {item.unit}</td>
                    <td style={{ padding: "6px 8px", textAlign: "right" }}>₹{parseFloat(item.unit_price || 0).toLocaleString()}</td>
                    <td style={{ padding: "6px 8px", textAlign: "right" }}>₹{(item.quantity * item.unit_price).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ maxWidth: 280, marginLeft: "auto" }}>
              <div className="invoice-line"><span>Subtotal</span><span>₹{invoice.subtotal?.toLocaleString()}</span></div>
              <div className="invoice-line" style={{ color: "#666" }}><span>GST ({invoice.gst_rate}%)</span><span>₹{invoice.gst_amount?.toLocaleString()}</span></div>
              <div className="invoice-line" style={{ color: "#c0392b" }}><span>TDS ({invoice.tds_rate}%)</span><span>-₹{invoice.tds_amount?.toLocaleString()}</span></div>
              <div className="invoice-line invoice-total"><span>TOTAL</span><span>₹{invoice.total_amount?.toLocaleString()}</span></div>
            </div>

            <div style={{ marginTop: 16, padding: "8px 0", borderTop: "1px solid #eee", fontSize: 11, color: "#888" }}>
              Payment Terms: {invoice.payment_terms} &nbsp;|&nbsp; Status: {invoice.status?.toUpperCase()}
              {invoice.notes && <><br /><em>Note: {invoice.notes}</em></>}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showGen, setShowGen]   = useState(false);
  const [payInv, setPayInv]     = useState(null);
  const [viewInv, setViewInv]   = useState(null);
  const [statusF, setStatusF]   = useState("");

  const load = () => {
    setLoading(true);
    invoiceAPI.getAll({ status: statusF || undefined })
      .then(r => setInvoices(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [statusF]);

  return (
    <div>
      <div className="page-header">
        <div><h1>🧾 Invoices</h1><p>Auto-generated invoices with GST & TDS calculations</p></div>
        <button className="btn btn-primary" onClick={() => setShowGen(true)}>🧾 Generate Invoice</button>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <select className="filter-select" value={statusF} onChange={e => setStatusF(e.target.value)}>
            <option value="">All Status</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
          </select>
        </div>

        {loading ? (
          <div className="loading">⏳ Loading invoices...</div>
        ) : invoices.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">🧾</div><h3>No Invoices</h3><p>Generate invoices from approved purchase orders</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>PO #</th>
                <th>Vendor</th>
                <th>Total</th>
                <th>GST</th>
                <th>TDS</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map(inv => (
                <tr key={inv._id}>
                  <td style={{ fontFamily: "monospace", fontSize: 12, color: "var(--accent2)" }}>{inv.invoice_number}</td>
                  <td style={{ fontFamily: "monospace", fontSize: 12 }}>{inv.po_number}</td>
                  <td style={{ fontWeight: 700 }}>{inv.vendor_name}</td>
                  <td style={{ fontWeight: 700, color: "var(--green)" }}>₹{inv.total_amount?.toLocaleString()}</td>
                  <td style={{ color: "var(--muted)" }}>₹{inv.gst_amount?.toLocaleString()}</td>
                  <td style={{ color: "var(--red)" }}>₹{inv.tds_amount?.toLocaleString()}</td>
                  <td style={{ color: new Date(inv.due_date) < new Date() && inv.status !== "paid" ? "var(--red)" : "var(--text)" }}>
                    {inv.due_date}
                  </td>
                  <td>{statusBadge(inv.status)}</td>
                  <td>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button className="btn btn-sm btn-secondary" onClick={() => setViewInv(inv)}>👁️</button>
                      {inv.status !== "paid" && (
                        <button className="btn btn-sm btn-green" onClick={() => setPayInv(inv)}>💳 Pay</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showGen && <GenerateModal onClose={() => setShowGen(false)} onSave={() => { setShowGen(false); load(); }} />}
      {payInv   && <PaymentModal invoice={payInv} onClose={() => setPayInv(null)} onSave={load} />}
      {viewInv  && <InvoiceDetailModal invoice={viewInv} onClose={() => setViewInv(null)} />}
    </div>
  );
}
