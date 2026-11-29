import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks';
import { APP_ROUTES, STORAGE_KEYS } from '../../constants';
import { isJwtExpired, parseJwt } from '../../utils';

export const ProtectedRoute = ({ allowedRoles }) => {
  const { user, loading, logout } = useAuth();
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-base, #09090b)',
        color: 'var(--text-primary, #f4f4f5)'
      }}>
        <div style={{
          width: '2rem',
          height: '2rem',
          border: '2px solid var(--border-color, #27272a)',
          borderTopColor: '#0284c7',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const isInvalidSession = !user || !token || isJwtExpired(token);

  if (isInvalidSession) {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    return <Navigate to={APP_ROUTES.LOGIN} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const claims = token ? parseJwt(token) : null;
    const tokenRol = claims?.rol || user?.rol;
    const isAuthorized = allowedRoles.includes(tokenRol) ||
      (allowedRoles.includes('ADMIN') && (user?.correoElectronico === 'admin@gestopago.com' || claims?.sub === 'admin@gestopago.com'));

    if (!isAuthorized) {
      return <Navigate to={APP_ROUTES.DASHBOARD} replace />;
    }
  }

  return <Outlet />;
};

export default ProtectedRoute;
