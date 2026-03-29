import axios from "axios";

const BASE = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const api = axios.create({ baseURL: BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("erp_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// AUTH
export const authAPI = {
  login:    (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
};

// VENDORS
export const vendorAPI = {
  getAll:      (params) => api.get("/vendors/", { params }),
  getOne:      (id)     => api.get(`/vendors/${id}`),
  create:      (data)   => api.post("/vendors/", data),
  update:      (id, d)  => api.put(`/vendors/${id}`, d),
  blacklist:   (id, d)  => api.post(`/vendors/${id}/blacklist`, d),
  activate:    (id)     => api.post(`/vendors/${id}/activate`),
  rate:        (id, d)  => api.post(`/vendors/${id}/rate`, d),
  delete:      (id)     => api.delete(`/vendors/${id}`),
  categories:  ()       => api.get("/vendors/categories"),
};

// RFQ
export const rfqAPI = {
  getAll:  (params) => api.get("/rfq/", { params }),
  getOne:  (id)     => api.get(`/rfq/${id}`),
  create:  (data)   => api.post("/rfq/", data),
  update:  (id, d)  => api.put(`/rfq/${id}`, d),
  close:   (id)     => api.post(`/rfq/${id}/close`),
  cancel:  (id)     => api.post(`/rfq/${id}/cancel`),
  delete:  (id)     => api.delete(`/rfq/${id}`),
};

// QUOTATIONS
export const quotationAPI = {
  getAll:    (params)  => api.get("/quotations/", { params }),
  getOne:    (id)      => api.get(`/quotations/${id}`),
  submit:    (data)    => api.post("/quotations/", data),
  negotiate: (id, d)   => api.post(`/quotations/${id}/negotiate`, d),
  accept:    (id)      => api.post(`/quotations/${id}/accept`),
  reject:    (id, d)   => api.post(`/quotations/${id}/reject`, d),
  compare:   (rfq_id)  => api.get(`/quotations/compare/${rfq_id}`),
};

// PURCHASE ORDERS
export const poAPI = {
  getAll:    (params) => api.get("/purchase-orders/", { params }),
  getOne:    (id)     => api.get(`/purchase-orders/${id}`),
  create:    (data)   => api.post("/purchase-orders/", data),
  approve:   (id, d)  => api.post(`/purchase-orders/${id}/approve`, d),
  reject:    (id, d)  => api.post(`/purchase-orders/${id}/reject`, d),
  deliver:   (id)     => api.post(`/purchase-orders/${id}/deliver`),
  cancel:    (id)     => api.delete(`/purchase-orders/${id}`),
};

// INVOICES
export const invoiceAPI = {
  getAll:    (params) => api.get("/invoices/", { params }),
  getOne:    (id)     => api.get(`/invoices/${id}`),
  generate:  (data)   => api.post("/invoices/generate", data),
  pay:       (id, d)  => api.post(`/invoices/${id}/pay`, d),
  approve:   (id)     => api.post(`/invoices/${id}/approve`),
};

// INVENTORY
export const inventoryAPI = {
  getAll:    (params) => api.get("/inventory/", { params }),
  receive:   (data)   => api.post("/inventory/receive", data),
  returnItem:(id, d)  => api.post(`/inventory/${id}/return`, d),
  lowStock:  ()       => api.get("/inventory/low-stock"),
};

// DASHBOARD
export const dashboardAPI = {
  stats: () => api.get("/dashboard/stats"),
};

export default api;
