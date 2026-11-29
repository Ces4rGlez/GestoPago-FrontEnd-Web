import api from './api';
import { API_ENDPOINTS } from '../constants';

export const commerceService = {
  async getProducts() {
    const response = await api.get(API_ENDPOINTS.GESTO_PAGO.PRODUCTS);
    return response.data?.data || [];
  },

  async requestOtp(numeroCuenta, pinAutorizacion) {
    const response = await api.post(API_ENDPOINTS.GESTO_PAGO.OTP_REQUEST, {
      numeroCuenta,
      pinAutorizacion
    });
    return response.data?.data;
  },

  async executeRecharge(payload) {
    const response = await api.post(API_ENDPOINTS.GESTO_PAGO.RECARGAS, payload);
    return response.data?.data;
  },

  async executeServicePayment(payload) {
    const response = await api.post(API_ENDPOINTS.GESTO_PAGO.SERVICIOS, payload);
    return response.data?.data;
  },

  async executeSendTx(payload) {
    const response = await api.post(API_ENDPOINTS.GESTO_PAGO.SEND_TX, payload);
    return response.data?.data;
  },

  async getHistory() {
    const response = await api.get(API_ENDPOINTS.GESTO_PAGO.HISTORY);
    return response.data?.data || [];
  }
};
