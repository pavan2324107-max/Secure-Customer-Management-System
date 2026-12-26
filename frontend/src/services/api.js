import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

export function extractErrorMessage(err, fallback = 'Something went wrong') {
  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out — MongoDB Atlas or the server responded slowly. Please click Retry.';
  }
  const data = err?.response?.data;
  if (data?.error?.details?.length) {
    return `${data.error.message}: ${data.error.details.map((d) => d.message).join(', ')}`;
  }
  return data?.error?.message || err?.message || fallback;
}

export default api;
