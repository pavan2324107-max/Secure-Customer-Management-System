import axios from 'axios';

const TOKEN_STORAGE_KEY = 'scms_auth_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 55000,
});

// Send Bearer token so auth works even when browsers block third-party cookies across .onrender.com
api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(err, fallback = 'Something went wrong') {
  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out — the server may be waking up (Render Free Tier takes ~30–50s) or MongoDB Atlas responded slowly. Please retry.';
  }
  const data = err?.response?.data;
  if (data?.error?.details?.length) {
    return `${data.error.message}: ${data.error.details.map((d) => d.message).join(', ')}`;
  }
  return data?.error?.message || err?.message || fallback;
}

export default api;
