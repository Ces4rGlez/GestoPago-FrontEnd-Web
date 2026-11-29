import React from 'react';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks';
import { APP_ROUTES } from '../../constants';

export const SessionRevokedModal = () => {
  const { sessionRevoked, dismissRevocation } = useAuth();
  const navigate = useNavigate();

  if (!sessionRevoked) return null;

  const handleAction = () => {
    if (dismissRevocation) dismissRevocation();
    navigate(APP_ROUTES.LOGIN, { replace: true });
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.85)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '1.5rem'
    }}>
      <div style={{
        maxWidth: '26rem',
        width: '100%',
        backgroundColor: '#121215',
        border: '1px solid #7f1d1d',
        borderRadius: '0.75rem',
        padding: '2rem',
        textAlign: 'center',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{
          width: '3.5rem',
          height: '3.5rem',
          backgroundColor: '#1c1917',
          border: '1px solid #991b1b',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ef4444',
          margin: '0 auto 1.25rem auto'
        }}>
          <ShieldAlert size={28} />
        </div>

        <h3 style={{
          fontSize: '1.125rem',
          fontWeight: 700,
          color: '#f4f4f5',
          marginBottom: '0.5rem'
        }}>
          Sesión Finalizada
        </h3>

        <p style={{
          fontSize: '0.875rem',
          color: '#a1a1aa',
          lineHeight: 1.5,
          marginBottom: '1.75rem'
        }}>
          Su sesión activa ha sido invalidada debido a un nuevo inicio de sesión en otro dispositivo o por expiración de credenciales de seguridad.
        </p>

        <button
          type="button"
          onClick={handleAction}
          style={{
            width: '100%',
            padding: '0.75rem 1rem',
            backgroundColor: '#0284c7',
            color: '#ffffff',
            fontSize: '0.875rem',
            fontWeight: 600,
            borderRadius: '0.5rem',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
        >
          <span>Ir a Iniciar Sesión</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default SessionRevokedModal;
