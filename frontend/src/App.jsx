import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import Vendors from "./pages/Vendors";
import RFQ from "./pages/RFQ";
import Quotations from "./pages/Quotations";
import PurchaseOrders from "./pages/PurchaseOrders";
import Invoices from "./pages/Invoices";
import Inventory from "./pages/Inventory";
import Login from "./pages/Login";
import "./styles.css";

export default function App() {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem("erp_token");
    const name  = localStorage.getItem("erp_name");
    const role  = localStorage.getItem("erp_role");
    return token ? { token, name, role } : null;
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogin = ({ token, name, role }) => {
    localStorage.setItem("erp_token", token);
    localStorage.setItem("erp_name", name);
    localStorage.setItem("erp_role", role);
    setUser({ token, name, role });
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
  };

  if (!user) return <Login onLogin={handleLogin} />;

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Sidebar open={sidebarOpen} role={user.role} />
        <div className={`main-content ${sidebarOpen ? "shifted" : ""}`}>
          <Header
            user={user}
            onLogout={handleLogout}
            onMenuToggle={() => setSidebarOpen(o => !o)}
          />
          <div className="page-content">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/vendors" element={<Vendors />} />
              <Route path="/rfq" element={<RFQ />} />
              <Route path="/quotations" element={<Quotations />} />
              <Route path="/purchase-orders" element={<PurchaseOrders />} />
              <Route path="/invoices" element={<Invoices />} />
              <Route path="/inventory" element={<Inventory />} />
            </Routes>
          </div>
        </div>
      </div>
    </BrowserRouter>
  );
}
