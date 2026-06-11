import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// Format PKR currency
export const formatCurrency = (value, compact = false) => {
  if (!value && value !== 0) return '—';
  const num = parseFloat(value);
  if (compact) {
    if (num >= 1e9) return `PKR ${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `PKR ${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `PKR ${(num / 1e3).toFixed(0)}K`;
  }
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(num);
};

export const formatNumber = (val, decimals = 0) => {
  if (!val && val !== 0) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: decimals }).format(val);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const getStatusClass = (status) => {
  const map = { active: 'status-active', planning: 'status-planning', completed: 'status-completed', on_hold: 'status-on_hold' };
  return map[status] || 'status-planning';
};

export const ROAD_TYPES = ['asphalt', 'concrete', 'gravel'];
export const TRAFFIC_CATEGORIES = ['light', 'medium', 'heavy'];
export const QUALITY_GRADES = ['economy', 'standard', 'premium', 'certified'];

export const CHART_COLORS = ['#1a56ff', '#00d4ff', '#10b981', '#f59e0b', '#ef4444', '#7c3aed', '#06b6d4', '#84cc16'];
