import React, { createContext, useState, useEffect } from 'react';
import { authService } from '../services';
import { STORAGE_KEYS } from '../constants';
import { isJwtExpired, getTimeUntilJwtExpiry } from '../utils';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
      if (!token || isJwtExpired(token)) {
        localStorage.removeItem(STORAGE_KEYS.USER);
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        return null;
      }
      const saved = localStorage.getItem(STORAGE_KEYS.USER);
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem(STORAGE_KEYS.USER);
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      return null;
    }
  });

  const [sessionConflict, setSessionConflict] = useState(null);
  const [sessionRevokedMessage, setSessionRevokedMessage] = useState(null);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState(null);
  const [accountBlockedMessage, setAccountBlockedMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const logoutLocal = () => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    setUser(null);
  };

  useEffect(() => {
    const handleRevoked = (e) => {
      logoutLocal();
      setSessionRevokedMessage(e.detail || 'Su sesión ha sido revocada por inicio en otro dispositivo.');
    };

    const handleExpired = (e) => {
      logoutLocal();
      setSessionExpiredMessage(e.detail || 'Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    };

    const handleAccountBlocked = (e) => {
      logoutLocal();
      setAccountBlockedMessage(e.detail || 'Tu cuenta o usuario se encuentra inactivo. Contacta al administrador.');
    };

    const handleStorageChange = (e) => {
      if (e.key === STORAGE_KEYS.TOKEN && !e.newValue) {
        logoutLocal();
      }
    };

    window.addEventListener('gestopago_session_revoked', handleRevoked);
    window.addEventListener('gestopago_session_expired', handleExpired);
    window.addEventListener('gestopago_account_blocked', handleAccountBlocked);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('gestopago_session_revoked', handleRevoked);
      window.removeEventListener('gestopago_session_expired', handleExpired);
      window.removeEventListener('gestopago_account_blocked', handleAccountBlocked);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (!token) return;

    const remaining = getTimeUntilJwtExpiry(token);
    if (remaining <= 0) {
      logoutLocal();
      setSessionExpiredMessage('Tu sesión ha expirado por seguridad.');
      return;
    }

    const timer = setTimeout(() => {
      logoutLocal();
      setSessionExpiredMessage('Tu sesión ha expirado automáticamente por límite de tiempo de seguridad.');
    }, remaining);

    return () => clearTimeout(timer);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(async () => {
      try {
        await api.get('/api/v1/auth/session-status');
      } catch (err) {
        if (err.response?.status === 401) {
          logoutLocal();
          setSessionRevokedMessage(err.response?.data?.message || 'Tu sesión fue cerrada porque iniciaste sesión desde otro dispositivo.');
        }
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [user]);

  const login = async (correoElectronico, password, forzarCierre = false) => {
    setLoading(true);
    try {
      const data = await authService.login(correoElectronico, password, forzarCierre);
      const is2Fa = data?.requiere2FA === true ||
                    data?.requiere2fa === true ||
                    data?.requiere2Fa === true ||
                    !data?.token;

      if (is2Fa) {
        return { requires2Fa: true, data };
      }

      if (data && data.token) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data));
        localStorage.setItem(STORAGE_KEYS.TOKEN, data.token);
        setUser(data);
      }
      setSessionConflict(null);
      setSessionExpiredMessage(null);
      setSessionRevokedMessage(null);
      return { success: true, data };
    } catch (error) {
      if (error.response?.status === 409) {
        const conflictData = error.response.data?.data;
        setSessionConflict({
          correo: correoElectronico,
          password,
          details: conflictData
        });
        return { conflict: true, data: conflictData };
      }
      const msg = error.response?.data?.message || (error.response ? 'Error al autenticar credenciales' : 'No se pudo conectar con el servidor. Espera unos segundos e intenta de nuevo.');
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  };

  const verify2Fa = async (correoElectronico, password, codigoOtp, forzarCierre = false) => {
    setLoading(true);
    try {
      const data = await authService.verify2FaLogin(correoElectronico, password, codigoOtp, forzarCierre);
      if (data && data.token) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data));
        localStorage.setItem(STORAGE_KEYS.TOKEN, data.token);
        setUser(data);
      }
      setSessionConflict(null);
      setSessionExpiredMessage(null);
      setSessionRevokedMessage(null);
      return { success: true, data };
    } catch (error) {
      if (error.response?.status === 409) {
        const conflictData = error.response.data?.data;
        setSessionConflict({
          correo: correoElectronico,
          password,
          details: conflictData
        });
        return { conflict: true, data: conflictData };
      }
      const msg = error.response?.data?.message || 'Código de seguridad 2FA incorrecto o expirado';
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  };

  const resend2Fa = async (correoElectronico) => {
    try {
      return await authService.resend2FaLogin(correoElectronico);
    } catch (error) {
      const msg = error.response?.data?.message || 'Error al reenviar código 2FA';
      throw new Error(msg);
    }
  };

  const resolveConflict = async (force) => {
    if (!sessionConflict) return { success: false };
    const { correo, password } = sessionConflict;
    if (force) {
      return await login(correo, password, true);
    }
    setSessionConflict(null);
    return { success: false };
  };

  const cancelConflict = () => {
    setSessionConflict(null);
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout();
    } finally {
      logoutLocal();
      setLoading(false);
    }
  };

  const updateUserData = (updatedFields) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...updatedFields };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updated));
      return updated;
    });
  };

  const dismissSessionRevoked = () => setSessionRevokedMessage(null);
  const dismissSessionExpired = () => setSessionExpiredMessage(null);
  const dismissAccountBlocked = () => setAccountBlockedMessage(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionConflict,
        sessionRevoked: sessionRevokedMessage,
        sessionRevokedMessage,
        sessionExpired: sessionExpiredMessage,
        sessionExpiredMessage,
        accountBlockedMessage,
        login,
        verify2Fa,
        resend2Fa,
        logout,
        resolveConflict,
        cancelConflict,
        updateUserData,
        dismissRevocation: dismissSessionRevoked,
        dismissSessionRevoked,
        dismissSessionExpired,
        dismissAccountBlocked
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
