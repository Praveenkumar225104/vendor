import React from "react";
import { useLocation } from "react-router-dom";

const titles = {
  "/dashboard":       "Dashboard",
  "/vendors":         "Vendor Management",
  "/rfq":             "Request for Quotation",
  "/quotations":      "Quotation Management",
  "/purchase-orders": "Purchase Orders",
  "/invoices":        "Invoice Management",
  "/inventory":       "Inventory & Stock",
};

export default function Header({ user, onLogout, onMenuToggle }) {
  const { pathname } = useLocation();
  const title = titles[pathname] || "VendorERP";

  return (
    <header className="header">
      <button className="header-menu-btn" onClick={onMenuToggle}>☰</button>
      <div className="header-title">{title}</div>
      <div className="header-user">
        <div className="header-avatar">{user.name?.[0]?.toUpperCase() || "U"}</div>
        <span>{user.name}</span>
        <button className="logout-btn" onClick={onLogout}>Logout</button>
      </div>
    </header>
  );
}
