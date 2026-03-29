import React, { useEffect, useState } from "react";
import { inventoryAPI, poAPI } from "../api";

function ReceiveModal({ onClose, onSave }) {
  const [pos, setPos]   = useState([]);
  const [form, setForm] = useState({
    po_id: "",
    items: [{ product_name: "", quantity: 1, unit: "pcs", category: "General", quality_check: "pass", min_stock: 10, reject_reason: "" }]
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  useEffect(() => {
    poAPI.getAll({ status: "approved" }).then(r => setPos(r.data)).catch(() => {});
  }, []);

  const setItem = (i, k) => (e) => {
    setForm(f => {
      const items = [...f.items];
      items[i] = { ...items[i], [k]: e.target.value };
      return { ...f, items };
    });
  };
  const addItem = () => setForm(f => ({
    ...f, items: [...f.items, { product_name: "", quantity: 1, unit: "pcs", category: "General", quality_check: "pass", min_stock: 10, reject_reason: "" }]
  }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));

  const handleSave = async () => {
    setLoading(true); setError("");
    try {
      await inventoryAPI.receive(form);
      onSave();
    } catch (e) {
      setError(e.response?.data?.error || "Failed to receive goods");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 700 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📥 Receive Goods</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-red">⚠️ {error}</div>}
          <div className="form-group">
            <label className="form-label">Purchase Order *</label>
            <select className="form-control" value={form.po_id} onChange={e => setForm(f => ({ ...f, po_id: e.target.value }))}>
              <option value="">Select PO</option>
              {pos.map(p => <option key={p._id} value={p._id}>{p.po_number} – {p.vendor_name}</option>)}
            </select>
          </div>

          <div className="form-section-title">
            Items Received
            <button className="btn btn-sm btn-secondary" style={{ marginLeft: 12 }} onClick={addItem}>+ Add Item</button>
          </div>

          {form.items.map((item, i) => (
            <div key={i} style={{ background: "var(--bg3)", borderRadius: 8, padding: 12, marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)" }}>ITEM {i + 1}</span>
                <button className="btn-icon" onClick={() => removeItem(i)} style={{ color: "var(--red)" }}>✕</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 8, marginBottom: 8 }}>
                <input className="form-control" placeholder="Product name" value={item.product_name} onChange={setItem(i, "product_name")} />
                <input className="form-control" type="number" placeholder="Qty received" value={item.quantity} onChange={setItem(i, "quantity")} />
                <input className="form-control" placeholder="Unit" value={item.unit} onChange={setItem(i, "unit")} />
                <input className="form-control" placeholder="Category" value={item.category} onChange={setItem(i, "category")} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr", gap: 8 }}>
                <div>
                  <label className="form-label">Quality Check</label>
                  <select className="form-control" value={item.quality_check} onChange={setItem(i, "quality_check")}>
                    <option value="pass">✅ Pass</option>
                    <option value="fail">❌ Fail</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Min Stock Alert</label>
                  <input className="form-control" type="number" value={item.min_stock} onChange={setItem(i, "min_stock")} />
                </div>
                {item.quality_check === "fail" && (
                  <div>
                    <label className="form-label">Reject Reason</label>
                    <input className="form-control" value={item.reject_reason} onChange={setItem(i, "reject_reason")} placeholder="Damaged, wrong spec..." />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? "Receiving..." : "Receive Goods"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Inventory() {
  const [items, setItems]       = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setModal]   = useState(false);
  const [tab, setTab]           = useState("all");
  const [search, setSearch]     = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([inventoryAPI.getAll(), inventoryAPI.lowStock()])
      .then(([r1, r2]) => { setItems(r1.data); setLowStock(r2.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const handleReturn = async (item) => {
    const qty    = prompt(`Return quantity (current: ${item.quantity} ${item.unit}):`);
    const reason = prompt("Return reason:");
    if (qty && reason) {
      await inventoryAPI.returnItem(item._id, { quantity: parseInt(qty), reason });
      load();
    }
  };

  const displayed = (tab === "all" ? items : lowStock).filter(i =>
    i.product_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div><h1>🏭 Inventory</h1><p>Track stock levels, receipts and returns</p></div>
        <button className="btn btn-primary" onClick={() => setModal(true)}>📥 Receive Goods</button>
      </div>

      {lowStock.length > 0 && (
        <div className="alert alert-yellow">
          ⚠️ <strong>{lowStock.length} items</strong> are below minimum stock level! Click "Low Stock" tab to view.
        </div>
      )}

      <div className="tabs">
        <button className={`tab-btn ${tab === "all" ? "active" : ""}`} onClick={() => setTab("all")}>
          All Items ({items.length})
        </button>
        <button className={`tab-btn ${tab === "low" ? "active" : ""}`} onClick={() => setTab("low")}>
          ⚠️ Low Stock ({lowStock.length})
        </button>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <input className="search-input" placeholder="🔍 Search inventory..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {loading ? (
          <div className="loading">⏳ Loading inventory...</div>
        ) : displayed.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🏭</div>
            <h3>No inventory items</h3>
            <p>Receive goods from an approved PO to update stock</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>In Stock</th>
                <th>Min Stock</th>
                <th>Health</th>
                <th>Last Vendor</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map(item => {
                const pct   = Math.min(100, Math.round((item.quantity / (item.min_stock || 1)) * 100));
                const color = pct >= 100 ? "var(--green)" : pct >= 50 ? "var(--yellow)" : "var(--red)";
                return (
                  <tr key={item._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.product_name}</div>
                      {item.quantity < item.min_stock && (
                        <span style={{ fontSize: 11, color: "var(--red)" }}>⚠️ Below minimum</span>
                      )}
                    </td>
                    <td><span className="badge badge-blue">{item.category}</span></td>
                    <td>
                      <div style={{ fontWeight: 700, color }}>{item.quantity} {item.unit}</div>
                    </td>
                    <td style={{ color: "var(--muted)" }}>{item.min_stock} {item.unit}</td>
                    <td>
                      <div style={{ width: 80, background: "var(--bg3)", borderRadius: 4, height: 6, overflow: "hidden" }}>
                        <div style={{ width: `${Math.min(pct, 100)}%`, background: color, height: "100%", borderRadius: 4 }} />
                      </div>
                      <div style={{ fontSize: 11, color, marginTop: 2 }}>{pct}%</div>
                    </td>
                    <td style={{ color: "var(--muted)", fontSize: 12 }}>{item.vendor_name || "–"}</td>
                    <td>
                      <button className="btn btn-sm btn-red" onClick={() => handleReturn(item)}>↩️ Return</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showModal && <ReceiveModal onClose={() => setModal(false)} onSave={() => { setModal(false); load(); }} />}
    </div>
  );
}
