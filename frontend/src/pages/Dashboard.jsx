import React, { useEffect, useState } from "react";
import { dashboardAPI } from "../api";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";

const COLORS = ["#f78166", "#79c0ff", "#3fb950", "#d29922", "#bc8cff"];

function StatCard({ icon, label, value, sub, color }) {
  return (
    <div className="stat-card">
      <span className="stat-icon">{icon}</span>
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color }}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.stats()
      .then(r => setStats(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">⏳ Loading dashboard...</div>;
  if (!stats)  return <div className="loading">Failed to load stats</div>;

  const vendorCatData = Object.entries(stats.vendors.by_category || {}).map(([name, value]) => ({ name, value }));
  const poData = Object.entries(stats.purchase_orders.breakdown || {}).map(([name, value]) => ({ name, value }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>📊 Dashboard</h1>
          <p>Overview of your procurement system</p>
        </div>
      </div>

      {/* Vendor Stats */}
      <div style={{ marginBottom: 8, fontSize: 12, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: 1 }}>Vendors</div>
      <div className="stat-grid">
        <StatCard icon="🏢" label="Total Vendors"     value={stats.vendors.total}       sub={`${stats.vendors.active} active`} color="var(--accent2)" />
        <StatCard icon="✅" label="Active Vendors"    value={stats.vendors.active}      color="var(--green)" />
        <StatCard icon="🚫" label="Blacklisted"       value={stats.vendors.blacklisted} color="var(--red)" />
        <StatCard icon="📋" label="Open RFQs"         value={stats.rfq.open}            sub={`${stats.rfq.total} total`} color="var(--yellow)" />
      </div>

      {/* PO & Quotation Stats */}
      <div style={{ marginBottom: 8, marginTop: 8, fontSize: 12, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: 1 }}>Procurement</div>
      <div className="stat-grid">
        <StatCard icon="💬" label="Total Quotations"  value={stats.quotations.total}            sub={`${stats.quotations.pending} pending`} color="var(--accent2)" />
        <StatCard icon="📦" label="Purchase Orders"   value={stats.purchase_orders.total}       sub={`${stats.purchase_orders.pending} pending`} color="var(--purple)" />
        <StatCard icon="✔️" label="POs Approved"      value={stats.purchase_orders.approved}    color="var(--green)" />
        <StatCard icon="🚚" label="POs Delivered"     value={stats.purchase_orders.delivered}   color="var(--accent)" />
      </div>

      {/* Financial Stats */}
      <div style={{ marginBottom: 8, marginTop: 8, fontSize: 12, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: 1 }}>Financials</div>
      <div className="stat-grid">
        <StatCard icon="🧾" label="Total Invoices"    value={stats.invoices.total}              sub={`${stats.invoices.unpaid} unpaid`} color="var(--accent2)" />
        <StatCard icon="💰" label="Revenue Collected" value={`₹${stats.financials.total_revenue.toLocaleString()}`} color="var(--green)" />
        <StatCard icon="⏳" label="Pending Payments"  value={`₹${stats.financials.pending_payment.toLocaleString()}`} color="var(--red)" />
        <StatCard icon="⚠️" label="Low Stock Alerts"  value={stats.inventory.low_stock_alerts}  color="var(--yellow)" />
      </div>

      {/* Charts */}
      <div className="chart-grid">
        <div className="chart-card">
          <div className="chart-title">🏢 Vendors by Category</div>
          {vendorCatData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={vendorCatData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {vendorCatData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--muted)" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div style={{ color: "var(--muted)", textAlign: "center", paddingTop: 60 }}>No data yet</div>}
        </div>

        <div className="chart-card">
          <div className="chart-title">📦 Purchase Order Status</div>
          {poData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={poData}>
                <XAxis dataKey="name" tick={{ fill: "var(--muted)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" radius={[4,4,0,0]}>
                  {poData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <div style={{ color: "var(--muted)", textAlign: "center", paddingTop: 60 }}>No data yet</div>}
        </div>
      </div>
    </div>
  );
}
