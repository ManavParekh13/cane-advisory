import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercept requests and attach Bearer token if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('caneadvisory_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept responses for auth expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // If unauthorized and not on login page, can clear token
      // localStorage.removeItem('caneadvisory_token');
    }
    return Promise.reject(error);
  }
);

export default api;
