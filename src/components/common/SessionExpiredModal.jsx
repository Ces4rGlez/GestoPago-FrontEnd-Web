import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, ArrowRight, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks';
import { APP_ROUTES } from '../../constants';

export const SessionExpiredModal = () => {
  const { sessionExpired, sessionExpiredMessage, dismissExpired } = useAuth();
  const navigate = useNavigate();

  if (!sessionExpired) return null;

  const handleRedirect = () => {
    dismissExpired();
    navigate(APP_ROUTES.LOGIN, { replace: true });
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.82)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 120,
      padding: '1.5rem'
    }}>
      <div style={{
        maxWidth: '26rem',
        width: '100%',
        backgroundColor: 'var(--card-bg, #121215)',
        border: '1px solid var(--border-color, #27272a)',
        borderRadius: '1rem',
        padding: '2rem',
        textAlign: 'center',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{
          width: '3.75rem',
          height: '3.75rem',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.25)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#f87171',
          margin: '0 auto 1.25rem auto'
        }}>
          <Clock size={30} />
        </div>

        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: '0.25rem 0.65rem',
          borderRadius: '9999px',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          border: '1px solid rgba(245, 158, 11, 0.25)',
          color: '#fbbf24',
          fontSize: '0.6875rem',
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          marginBottom: '0.75rem'
        }}>
          <ShieldAlert size={12} />
          <span>Seguridad de Sesión</span>
        </div>

        <h3 style={{
          fontSize: '1.2rem',
          fontWeight: 800,
          color: 'var(--text-primary, #f4f4f5)',
          marginBottom: '0.5rem',
          letterSpacing: '-0.02em'
        }}>
          Sesión Expirada
        </h3>

        <p style={{
          fontSize: '0.875rem',
          color: 'var(--text-secondary, #a1a1aa)',
          lineHeight: 1.6,
          marginBottom: '1.75rem'
        }}>
          {sessionExpiredMessage || 'Tu token de autenticación ha vencido. Por motivos de seguridad bancaria debes identificarte nuevamente.'}
        </p>

        <button
          type="button"
          onClick={handleRedirect}
          style={{
            width: '100%',
            padding: '0.85rem 1.25rem',
            backgroundColor: '#0284c7',
            color: '#ffffff',
            fontSize: '0.875rem',
            fontWeight: 800,
            borderRadius: '0.65rem',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            transition: 'background-color 0.15s ease'
          }}
        >
          <span>Iniciar Sesión Nuevamente</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default SessionExpiredModal;