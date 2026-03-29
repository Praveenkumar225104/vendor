import React, { useState } from "react";
import { authAPI } from "../api";

export default function Login({ onLogin }) {
  const [mode, setMode]     = useState("login");
  const [form, setForm]     = useState({ name: "", email: "", password: "", role: "admin" });
  const [error, setError]   = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async () => {
    setError(""); setLoading(true);
    try {
      const fn = mode === "login" ? authAPI.login : authAPI.register;
      const res = await fn(form);
      onLogin(res.data);
    } catch (e) {
      setError(e.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="logo-big">🏗️</div>
          <h1>VendorERP</h1>
          <p>Procurement & Vendor Management System</p>
        </div>

        {error && <div className="alert alert-red">⚠️ {error}</div>}

        <div className="tabs" style={{ marginBottom: 20 }}>
          <button className={`tab-btn ${mode === "login" ? "active" : ""}`} onClick={() => setMode("login")}>Login</button>
          <button className={`tab-btn ${mode === "register" ? "active" : ""}`} onClick={() => setMode("register")}>Register</button>
        </div>

        {mode === "register" && (
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-control" placeholder="John Doe" value={form.name} onChange={set("name")} />
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-control" type="email" placeholder="admin@company.com" value={form.email} onChange={set("email")} />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input className="form-control" type="password" placeholder="••••••••" value={form.password} onChange={set("password")} />
        </div>

        {mode === "register" && (
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-control" value={form.role} onChange={set("role")}>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="vendor">Vendor</option>
            </select>
          </div>
        )}

        <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 8 }}
          onClick={handleSubmit} disabled={loading}>
          {loading ? "Please wait..." : mode === "login" ? "🔐 Login" : "🚀 Create Account"}
        </button>

        <div style={{ marginTop: 20, padding: 12, background: "var(--bg3)", borderRadius: 8, fontSize: 12, color: "var(--muted)" }}>
          <strong>Demo Credentials:</strong><br />
          Email: admin@vendorerp.com &nbsp;|&nbsp; Password: admin123
        </div>
      </div>
    </div>
  );
}
