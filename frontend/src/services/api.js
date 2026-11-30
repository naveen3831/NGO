import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
});

// Request interceptor to attach JWT token when present alongside HttpOnly cookies
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle session expiration and suspension cleanly
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const reqUrl = error.config?.url || '';
      const isAuthAction =
        reqUrl.includes('/auth/admin/login') ||
        reqUrl.includes('/auth/member/login') ||
        reqUrl.includes('/auth/register');

      if (error.response.status === 401 && !isAuthAction) {
        if (localStorage.getItem('token') || localStorage.getItem('userInfo')) {
          localStorage.removeItem('token');
          localStorage.removeItem('userInfo');
          window.dispatchEvent(new CustomEvent('ngo:session-expired'));
        }
      } else if (
        error.response.status === 403 &&
        (error.response.data?.code === 'ACCOUNT_SUSPENDED' || error.response.data?.suspended)
      ) {
        window.dispatchEvent(
          new CustomEvent('ngo:account-suspended', { detail: error.response.data })
        );
      }
    }
    return Promise.reject(error);
  }
);

export default API;
