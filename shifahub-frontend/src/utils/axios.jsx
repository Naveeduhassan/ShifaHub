// src/utils/axios.jsx
import axios from 'axios';
import { getToken, logout } from './auth';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // Required to send/receive HttpOnly cookies
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'x-csrf-token',
});


// Variables to handle multiple simultaneous 401s
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

// Request interceptor for adding the token
api.interceptors.request.use(
  (config) => {
    // 1. Add Auth Token
    const token = getToken();
    if (token) {
      config.headers['x-auth-token'] = token;
    }

    // 2. Add CSRF Token manually (Axios sometimes skips this for cross-port localhost)
    if (['post', 'put', 'delete', 'patch'].includes(config.method?.toLowerCase())) {
      const csrfToken = document.cookie
        .split('; ')
        .find(row => row.startsWith('XSRF-TOKEN='))
        ?.split('=')[1];

      if (csrfToken) {
        config.headers['x-csrf-token'] = csrfToken;
      }
    }

    return config;
  },

  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling 401s (Token Expired)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If error is 401 and not already retried
    if (error.response?.status === 401 && !originalRequest._retry) {

      // If the 401 came from the refresh endpoint itself, we must logout
      if (originalRequest.url.includes('/auth/refresh')) {
        logout();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers['x-auth-token'] = token;
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Attempt to refresh the token
        const res = await api.post('/auth/refresh');
        const { token } = res.data;

        // Update token in storage
        localStorage.setItem('token', token);

        // Update header for future requests
        api.defaults.headers.common['x-auth-token'] = token;
        originalRequest.headers['x-auth-token'] = token;

        processQueue(null, token);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        logout();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;