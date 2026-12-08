import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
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
        reqUrl.includes('/auth/login') ||
        reqUrl.includes('/auth/register');

      if (error.response.status === 401 && !isAuthAction) {
        window.dispatchEvent(new CustomEvent('ngo:session-expired'));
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
