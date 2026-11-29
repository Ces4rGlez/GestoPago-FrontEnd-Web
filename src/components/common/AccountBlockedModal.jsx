import React from 'react';
import { ShieldOff, X } from 'lucide-react';
import { useAuth } from '../../hooks';

export const AccountBlockedModal = () => {
  const { accountBlocked, accountBlockedMessage, closeAccountBlockedModal } = useAuth();

  if (!accountBlocked) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.65)',
      backdropFilter: 'blur(5px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 200,
      padding: '1.25rem'
    }}>
      <div style={{
        maxWidth: '28rem',
        width: '100%',
        backgroundColor: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)'
      }}>
        <div style={{
          padding: '1.75rem',
          backgroundColor: 'var(--bg-elevated)',
          borderBottom: '1px solid var(--border-color)',
          textAlign: 'center',
          position: 'relative'
        }}>
          <button
            type="button"
            onClick={closeAccountBlockedModal}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={20} />
          </button>

          <div style={{
            width: '4rem',
            height: '4rem',
            backgroundColor: 'var(--danger-bg, rgba(239,68,68,0.12))',
            border: '2px solid var(--danger-text, #ef4444)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--danger-text, #ef4444)',
            margin: '0 auto 1rem auto'
          }}>
            <ShieldOff size={28} />
          </div>

          <h3 style={{
            fontSize: '1.2rem',
            fontWeight: 800,
            color: 'var(--text-primary)',
            marginBottom: '0.4rem'
          }}>
            Cuenta o Usuario Inactivo
          </h3>
          <p style={{
            fontSize: '0.8125rem',
            color: 'var(--danger-text, #ef4444)',
            fontWeight: 700,
            margin: 0,
            lineHeight: 1.5
          }}>
            Acceso restringido por el administrador
          </p>
        </div>

        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{
            backgroundColor: 'var(--danger-bg, rgba(239,68,68,0.08))',
            border: '1px solid var(--danger-text, #ef4444)',
            borderRadius: '10px',
            padding: '1rem 1.25rem',
            fontSize: '0.875rem',
            color: 'var(--text-primary)',
            lineHeight: 1.6
          }}>
            {accountBlockedMessage}
          </div>

          <div style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            padding: '0.9rem 1.25rem',
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.6
          }}>
            Tu cuenta se encuentra en modo de solo lectura. No puedes realizar operaciones de pago o recarga mientras el estatus no sea activado. Contacta al equipo de soporte GestoPago.
          </div>

          <button
            type="button"
            onClick={closeAccountBlockedModal}
            style={{
              width: '100%',
              padding: '0.85rem',
              backgroundColor: 'var(--pill-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              color: 'var(--text-primary)',
              fontSize: '0.875rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccountBlockedModal;
