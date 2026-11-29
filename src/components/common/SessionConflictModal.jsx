import React from 'react';
import { AlertTriangle, LogIn, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks';
import { APP_ROUTES } from '../../constants';

export const SessionConflictModal = () => {
  const navigate = useNavigate();
  const { sessionConflict, resolveConflict, cancelConflict, loading } = useAuth();

  if (!sessionConflict) return null;

  const handleResolveConflict = async () => {
    const res = await resolveConflict(true);
    if (res?.requires2Fa) {
      window.dispatchEvent(new CustomEvent('session-conflict-resolved-2fa', { detail: res.data }));
    } else if (res?.success) {
      const isAdmin = res.data?.rol === 'ADMIN' || res.data?.correoElectronico === 'admin@gestopago.com';
      navigate(isAdmin ? APP_ROUTES.ADMIN : APP_ROUTES.DASHBOARD, { replace: true });
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 100,
      padding: '1.5rem'
    }}>
      <div style={{
        maxWidth: '28rem',
        width: '100%',
        backgroundColor: '#121215',
        border: '1px solid #27272a',
        borderRadius: '0.75rem',
        padding: '2rem',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{
          width: '3rem',
          height: '3rem',
          backgroundColor: '#1c1917',
          border: '1px solid #44403c',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#f59e0b',
          marginBottom: '1.25rem'
        }}>
          <AlertTriangle size={24} />
        </div>

        <h3 style={{
          fontSize: '1.125rem',
          fontWeight: 700,
          color: '#f4f4f5',
          marginBottom: '0.5rem'
        }}>
          Sesión Activa Detectada
        </h3>

        <p style={{
          fontSize: '0.875rem',
          color: '#a1a1aa',
          lineHeight: 1.5,
          marginBottom: '1.5rem'
        }}>
          Se detectó una sesión activa en otro dispositivo para la cuenta <span style={{ color: '#f4f4f5', fontWeight: 600 }}>{sessionConflict.correo}</span>.
          Por políticas de seguridad, solo se permite una sesión activa simultánea.
        </p>

        <div style={{
          backgroundColor: '#18181b',
          border: '1px solid #27272a',
          borderRadius: '0.5rem',
          padding: '0.75rem 1rem',
          fontSize: '0.8125rem',
          color: '#d4d4d8',
          marginBottom: '1.5rem'
        }}>
          ¿Desea cerrar la sesión abierta en el otro dispositivo para continuar en este navegador?
        </div>

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem'
        }}>
          <button
            type="button"
            disabled={loading}
            onClick={handleResolveConflict}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              fontSize: '0.875rem',
              fontWeight: 600,
              borderRadius: '0.5rem',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
          >
            <LogIn size={16} />
            <span>Cerrar sesión previa e ingresar</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => cancelConflict()}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              backgroundColor: '#18181b',
              color: '#a1a1aa',
              fontSize: '0.875rem',
              fontWeight: 600,
              borderRadius: '0.5rem',
              border: '1px solid #27272a',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
          >
            <X size={16} />
            <span>Cancelar</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SessionConflictModal;
