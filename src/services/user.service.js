import api from './api';

export const userService = {
  async getClientProfile(correo) {
    if (!correo) return null;
    const response = await api.post('/api/v1/clientes/consultar', {
      correo,
      page: 0,
      size: 1
    });
    const content = response.data?.data?.content;
    return Array.isArray(content) && content.length > 0 ? content[0] : null;
  },

  async updateClientProfile(clientData) {
    const response = await api.patch('/api/v1/clientes/actualizacion', {
      actualizar: true,
      ...clientData
    });
    return response.data?.data;
  },

  async changePassword(idUsuario, passwordActual, passwordNueva) {
    const response = await api.put('/api/v1/usuarios/password', {
      idUsuario,
      passwordActual,
      passwordNueva
    });
    return response.data;
  },

  async getAccountBalance(numeroCuenta) {
    const response = await api.post('/api/v1/cuentas/saldo', {
      numeroCuenta
    });
    const data = response.data?.data;
    return {
      saldo: data?.saldo,
      estatus: data?.estatus || null,
      numeroCuenta: data?.numeroCuenta || numeroCuenta
    };
  },

  async getAllClients() {
    const response = await api.get('/api/v1/clientes');
    return response.data?.data || [];
  },

  async toggleClientStatus(idCliente, activo) {
    const response = await api.patch('/api/v1/clientes/actualizacion', {
      idCliente,
      actualizar: true,
      activo
    });
    return response.data?.data;
  }
};
