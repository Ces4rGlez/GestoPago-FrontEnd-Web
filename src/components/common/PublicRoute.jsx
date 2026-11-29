import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks';
import { APP_ROUTES, STORAGE_KEYS } from '../../constants';
import { isJwtExpired } from '../../utils';

export const PublicRoute = () => {
  const { user } = useAuth();
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);

  const hasValidSession = Boolean(user && token && !isJwtExpired(token));

  if (hasValidSession) {
    const destino = user?.rol === 'ADMIN' || user?.correoElectronico === 'admin@gestopago.com'
      ? APP_ROUTES.ADMIN
      : APP_ROUTES.DASHBOARD;
    return <Navigate to={destino} replace />;
  }

  return <Outlet />;
};

export default PublicRoute;
