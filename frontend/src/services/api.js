import axios from 'axios';

// Detect API base URL. Use localhost:8000 by default, or read from env.
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const ProductService = {
  getAll: () => api.get('/api/products').then((res) => res.data),
  getById: (id) => api.get(`/api/products/${id}`).then((res) => res.data),
  create: (data) => api.post('/api/products', data).then((res) => res.data),
  update: (id, data) => api.put(`/api/products/${id}`, data).then((res) => res.data),
  delete: (id) => api.delete(`/api/products/${id}`).then((res) => res.data),
};

export const CustomerService = {
  getAll: () => api.get('/api/customers').then((res) => res.data),
  getById: (id) => api.get(`/api/customers/${id}`).then((res) => res.data),
  create: (data) => api.post('/api/customers', data).then((res) => res.data),
  update: (id, data) => api.put(`/api/customers/${id}`, data).then((res) => res.data),
  delete: (id) => api.delete(`/api/customers/${id}`).then((res) => res.data),
};

export const OrderService = {
  getAll: () => api.get('/api/orders').then((res) => res.data),
  getById: (id) => api.get(`/api/orders/${id}`).then((res) => res.data),
  create: (data) => api.post('/api/orders', data).then((res) => res.data),
};

export const DashboardService = {
  getMetrics: () => api.get('/api/dashboard/metrics').then((res) => res.data),
};

export default api;
