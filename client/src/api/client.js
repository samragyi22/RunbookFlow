import axios from 'axios';

export const TOKEN_KEY = 'runbookflow.token';

const baseURL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const payload = error.response?.data;

    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY);
    }

    const normalized = new Error(payload?.message || error.message || 'Request failed');
    normalized.status = status;
    normalized.errors = payload?.errors || [];

    return Promise.reject(normalized);
  }
);

export default api;
