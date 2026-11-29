import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { APP_ROUTES } from '../constants';
import '../assets/styles/NotFound.css';

export const NotFound = () => {
  return (
    <div className="notfound-container">
      <div className="notfound-card">
        <div className="notfound-badge">
          <ShieldAlert size={14} />
          <span>Error 404</span>
        </div>

        <div className="notfound-code">404</div>

        <h1 className="notfound-title">Página no localizada</h1>

        <p className="notfound-description">
          El recurso o ruta solicitada no existe o no se encuentra disponible en la plataforma digital.
        </p>

        <Link to={APP_ROUTES.DASHBOARD} className="notfound-button">
          <ArrowLeft size={16} />
          <span>Volver al Inicio</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
