import React from "react";
import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/dashboard",       icon: "📊", label: "Dashboard" },
  { to: "/vendors",         icon: "🏢", label: "Vendors" },
  { to: "/rfq",             icon: "📋", label: "RFQ" },
  { to: "/quotations",      icon: "💬", label: "Quotations" },
  { to: "/purchase-orders", icon: "📦", label: "Purchase Orders" },
  { to: "/invoices",        icon: "🧾", label: "Invoices" },
  { to: "/inventory",       icon: "🏭", label: "Inventory" },
];

export default function Sidebar({ open, role }) {
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="sidebar-logo">
        <div className="logo-icon">🏗️</div>
        <span>VendorERP</span>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-title">Main Menu</div>
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)" }}>
        <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>
          Logged as
        </div>
        <div style={{ fontSize: 13, marginTop: 4, color: "var(--accent)", fontWeight: 700, textTransform: "capitalize" }}>
          {role}
        </div>
      </div>
    </aside>
  );
}
