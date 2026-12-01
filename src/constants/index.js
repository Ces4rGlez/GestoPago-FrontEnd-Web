export const APP_ROUTES = {
  HOME: '/',
  DASHBOARD: '/dashboard',
  LOGIN: '/login',
  REGISTER: '/register',
  PROFILE: '/profile',
  ADMIN: '/admin',
  NOT_FOUND: '*'
};

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    LOGIN_2FA_VERIFY: '/api/v1/auth/login/2fa-verify',
    LOGIN_2FA_RESEND: '/api/v1/auth/login/2fa-resend',
    LOGIN_2FA_TOTP_SETUP: '/api/v1/auth/login/2fa-totp-setup',
    LOGOUT: '/api/v1/auth/logout',
    SESSION_STATUS: '/api/v1/auth/session-status'
  },
  CLIENTS: {
    REGISTER: '/api/v1/clientes',
    SEND_EMAIL_CODE: '/api/v1/clientes/verificar-correo/enviar',
    VERIFY_EMAIL_CODE: '/api/v1/clientes/verificar-correo/validar',
    SEARCH: '/api/v1/clientes/busqueda'
  },
  GESTO_PAGO: {
    PRODUCTS: '/api/gestopago/products',
    RECARGAS: '/api/gestopago/recargas',
    SERVICIOS: '/api/gestopago/servicios',
    SEND_TX: '/api/gestopago/sendTx',
    OTP_REQUEST: '/api/gestopago/otp/solicitar',
    HISTORY: '/api/gestopago/historial',
    SERVICE_LOGO: (idServicio) => `${import.meta.env.VITE_API_BASE_URL || ''}/api/gestopago/servicios/${idServicio}/logo`
  }
};

export const STORAGE_KEYS = {
  TOKEN: 'gestopago_token',
  USER: 'gestopago_user',
  RATE_LIMIT_PREFIX: 'rate_limit_'
};

export const DEVICE_TYPES = {
  WEB: 'WEB',
  MOBILE: 'MOBILE'
};

export const TRANSACTION_STATUS = {
  SUCCESS: 'EXITOSA',
  REJECTED: 'RECHAZADA',
  FAILED: 'FALLIDA'
};

export const PRODUCT_CATEGORIES = {
  ALL: 'ALL',
  RECARGA: 'RECARGA',
  SERVICIO: 'SERVICIO'
};

export * from './catalogs';

