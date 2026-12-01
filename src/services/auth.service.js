import api from './api';
import { API_ENDPOINTS, DEVICE_TYPES } from '../constants';

export const authService = {
  async login(correoElectronico, password, forzarCierre = false, dispositivo = DEVICE_TYPES.WEB) {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGIN, {
      correoElectronico,
      password,
      dispositivo,
      forzarCierre
    });
    return response.data?.data;
  },

  async verify2FaLogin(correoElectronico, password, codigoOtp, forzarCierre = false, dispositivo = DEVICE_TYPES.WEB) {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGIN_2FA_VERIFY, {
      correoElectronico,
      password,
      codigoOtp,
      dispositivo,
      forzarCierre
    });
    return response.data?.data;
  },

  async resend2FaLogin(correoElectronico) {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGIN_2FA_RESEND, {
      correoElectronico
    });
    return response.data?.data;
  },

  async getTotpSetup(correoElectronico) {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGIN_2FA_TOTP_SETUP, {
      correoElectronico
    });
    return response.data?.data;
  },

  async logout() {
    try {
      await api.post(API_ENDPOINTS.AUTH.LOGOUT);
    } catch (e) {
      return false;
    }
    return true;
  },

  async register(payload) {
    const response = await api.post(API_ENDPOINTS.CLIENTS.REGISTER, payload);
    return response.data?.data;
  },

  async sendRegisterEmailCode(correoElectronico) {
    const response = await api.post(API_ENDPOINTS.CLIENTS.SEND_EMAIL_CODE, {
      correoElectronico
    });
    return response.data?.data;
  },

  async verifyRegisterEmailCode(correoElectronico, codigo) {
    const response = await api.post(API_ENDPOINTS.CLIENTS.VERIFY_EMAIL_CODE, {
      correoElectronico,
      codigo
    });
    return response.data?.data;
  }
};
