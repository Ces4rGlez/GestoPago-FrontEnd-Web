import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, PublicRoute, SessionConflictModal, SessionRevokedModal, SessionExpiredModal } from './components';
import { Login, Register, Dashboard, Profile, AdminUsers, NotFound } from './pages';
import { APP_ROUTES } from './constants';

export const App = () => {
  useEffect(() => {
    try {
      if (window.self !== window.top) {
        window.top.location = window.self.location;
      }
    } catch {
      window.location.replace('about:blank');
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to={APP_ROUTES.LOGIN} replace />} />

        <Route element={<PublicRoute />}>
          <Route path={APP_ROUTES.LOGIN} element={<Login />} />
          <Route path={APP_ROUTES.REGISTER} element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path={APP_ROUTES.DASHBOARD} element={<Dashboard />} />
          <Route path={APP_ROUTES.PROFILE} element={<Profile />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path={APP_ROUTES.ADMIN} element={<AdminUsers />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>

      <SessionConflictModal />
      <SessionRevokedModal />
      <SessionExpiredModal />
    </BrowserRouter>
  );
};

export default App;
