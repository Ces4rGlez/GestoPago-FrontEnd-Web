import axios from 'axios';
import { STORAGE_KEYS } from '../constants';
import { isJwtExpired } from '../utils';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token) {
      if (token.split('.').length === 3) {
        if (isJwtExpired(token)) {
          localStorage.removeItem(STORAGE_KEYS.TOKEN);
          localStorage.removeItem(STORAGE_KEYS.USER);
          window.dispatchEvent(new CustomEvent('gestopago_session_expired', {
            detail: 'Tu sesión ha expirado por seguridad. Inicia sesión nuevamente.'
          }));
          return Promise.reject(new Error('Sesión expirada'));
        }
        config.headers['Authorization'] = `Bearer ${token}`;
      } else {
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const code = error.response?.data?.codigo;
      if (code === 'SESION_REVOCADA') {
        window.dispatchEvent(new CustomEvent('gestopago_session_revoked', {
          detail: error.response.data.message || 'Tu sesión fue cerrada porque iniciaste sesión desde otro dispositivo.'
        }));
      } else {
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);
        if (!window.location.pathname.includes('/login')) {
          window.dispatchEvent(new CustomEvent('gestopago_session_expired', {
            detail: error.response?.data?.message || 'Tu sesión ha expirado por seguridad. Inicia sesión nuevamente.'
          }));
        }
      }
    }
    if (error.response?.status === 403) {
      const msg = error.response?.data?.message || error.response?.data?.mensaje;
      if (msg) {
        window.dispatchEvent(new CustomEvent('gestopago_account_blocked', {
          detail: msg
        }));
      }
    }
    return Promise.reject(error);
  }
);

export default api;