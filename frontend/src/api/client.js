/**
 * Axios instance pre-configured for the HealthConnect API.
 *
 * - Base URL points to /api (proxied to Flask in development).
 * - Automatically attaches JWT from localStorage.
 * - Interceptors handle 401 (expired token) and network errors.
 */

import axios from 'axios';

const rawBaseURL = import.meta.env.VITE_API_BASE_URL;

if (import.meta.env.PROD && !rawBaseURL) {
  console.warn('[HealthConnect] Warning: VITE_API_BASE_URL is not set in Vercel environment variables. API requests will default to relative /api paths.');
}

const baseURL = (() => {
  if (!rawBaseURL) {
    return '/api';
  }
  const trimmed = rawBaseURL.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
})();

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

const cache = new Map();
const CACHE_TTL_MS = 30000;

/* ── Request interceptor: attach JWT ── */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('healthconnect_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.method === 'get') {
      const key = `${config.url}?${new URLSearchParams(config.params || {}).toString()}`;
      const cached = cache.get(key);
      if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
        config.adapter = () => Promise.resolve({
          data: cached.data,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          request: {}
        });
      }
    }
    config.slowRequestTimeout = setTimeout(() => {
      window.dispatchEvent(new CustomEvent('slow-request'));
    }, 4000);
    return config;
  },
  (error) => Promise.reject(error)
);

/* ── Response interceptor: handle errors ── */
api.interceptors.response.use(
  (response) => {
    if (response.config && response.config.slowRequestTimeout) {
      clearTimeout(response.config.slowRequestTimeout);
      window.dispatchEvent(new CustomEvent('slow-request-resolved'));
    }
    
    if (response.config && response.config.method === 'get') {
      const key = `${response.config.url}?${new URLSearchParams(response.config.params || {}).toString()}`;
      cache.set(key, { data: response.data, time: Date.now() });
    }
    
    return response;
  },
  (error) => {
    const config = error.config;
    if (config && config.slowRequestTimeout) {
      clearTimeout(config.slowRequestTimeout);
      window.dispatchEvent(new CustomEvent('slow-request-resolved'));
    }

    if (error.response) {
      const { status } = error.response;

      if (status === 401) {
        localStorage.removeItem('healthconnect_token');
        localStorage.removeItem('healthconnect_user');
        // Redirect to login unless we're already there
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }

    // Automatic retry for GET requests on timeout or network error (no response)
    if (config && config.method === 'get') {
      if (!error.response || error.code === 'ECONNABORTED' || error.message.includes('Network Error')) {
        config._retryCount = config._retryCount || 0;
        if (config._retryCount < 1) {
          config._retryCount += 1;
          return new Promise(resolve => setTimeout(() => resolve(api(config)), 500));
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
