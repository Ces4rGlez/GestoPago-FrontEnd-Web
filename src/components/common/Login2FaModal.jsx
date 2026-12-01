import React, { useState, useEffect } from 'react';
import { ShieldCheck, Mail, Loader2, RefreshCw, X, ArrowRight, AlertCircle, CheckCircle2, QrCode, Copy, Check, Smartphone } from 'lucide-react';
import { authService } from '../../services/auth.service';

export const Login2FaModal = ({
  isOpen,
  email,
  maskedEmail,
  onVerify,
  onResend,
  onClose
}) => {
  const [codigoOtp, setCodigoOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [showQr, setShowQr] = useState(false);
  const [totpData, setTotpData] = useState(null);
  const [loadingTotp, setLoadingTotp] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCodigoOtp('');
      setErrorMessage(null);
      setInfoMessage('Se ha enviado un código a su correo o use Google Authenticator.');
      setResendCooldown(60);
      setShowQr(false);
      setCopied(false);
    }
  }, [isOpen]);

  useEffect(() => {
    let timer;
    if (isOpen && resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [isOpen, resendCooldown]);

  if (!isOpen) return null;

  const handleToggleQr = async () => {
    const nextState = !showQr;
    setShowQr(nextState);
    if (nextState && !totpData && email) {
      setLoadingTotp(true);
      try {
        const data = await authService.getTotpSetup(email);
        setTotpData(data);
      } catch (err) {
        setErrorMessage('No se pudo cargar la configuración de Google Authenticator');
      } finally {
        setLoadingTotp(false);
      }
    }
  };

  const handleCopySecret = () => {
    if (totpData?.secret) {
      navigator.clipboard.writeText(totpData.secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const cleanOtp = codigoOtp.replace(/\D/g, '').slice(0, 6);
    if (!cleanOtp || cleanOtp.length !== 6) {
      setErrorMessage('Por favor ingresa el código completo de 6 dígitos');
      return;
    }

    setLoading(true);
    try {
      const res = await onVerify(cleanOtp);
      if (res?.conflict) {
        return;
      }
      if (!res?.success) {
        setErrorMessage(res?.error || 'Código de seguridad incorrecto o expirado');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Error al validar el código');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || loading) return;
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      await onResend();
      setInfoMessage('Nuevo código enviado exitosamente a su correo.');
      setResendCooldown(60);
    } catch (err) {
      setErrorMessage(err.message || 'No se pudo reenviar el código');
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.55)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1.25rem'
    }}>
      <div style={{
        maxWidth: '28rem',
        width: '100%',
        maxHeight: '92vh',
        overflowY: 'auto',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-color)',
        borderRadius: '1.25rem',
        padding: '2rem 2rem 1.75rem 2rem',
        boxShadow: '0 32px 64px -12px rgba(0,0,0,0.25)',
        position: 'relative'
      }}>

        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.1rem',
            right: '1.1rem',
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '0.3rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '8px',
            transition: 'color 0.15s'
          }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', marginBottom: '1.25rem' }}>
          <div style={{
            width: '3rem',
            height: '3rem',
            background: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)',
            borderRadius: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            flexShrink: 0,
            boxShadow: '0 4px 14px rgba(2,132,199,0.35)'
          }}>
            <ShieldCheck size={22} />
          </div>
          <div>
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: '#0284c7'
            }}>
              Seguridad Bancaria · 2FA
            </span>
            <h3 style={{
              fontSize: '1.2rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              margin: '0.1rem 0 0 0',
              letterSpacing: '-0.02em',
              lineHeight: 1.2
            }}>
              Verificación de Acceso
            </h3>
          </div>
        </div>

        <p style={{
          fontSize: '0.84rem',
          color: 'var(--text-secondary)',
          margin: '0 0 0.85rem 0',
          lineHeight: 1.5
        }}>
          Ingresa el código de 6 dígitos que enviamos a tu correo <strong>O</strong> el de tu app <strong>Google Authenticator</strong>:
        </p>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          backgroundColor: 'var(--bg-base)',
          border: '1px solid var(--border-color)',
          borderRadius: '0.625rem',
          padding: '0.6rem 0.85rem',
          marginBottom: '0.85rem'
        }}>
          <Mail size={15} color="#0284c7" style={{ flexShrink: 0 }} />
          <span style={{
            fontSize: '0.82rem',
            fontWeight: 600,
            color: 'var(--text-primary)',
            letterSpacing: '0.01em',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            {maskedEmail}
          </span>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            onClick={handleToggleQr}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.65rem 0.85rem',
              backgroundColor: showQr ? 'rgba(2,132,199,0.1)' : 'var(--bg-base)',
              border: `1px solid ${showQr ? '#0284c7' : 'var(--border-color)'}`,
              borderRadius: '0.625rem',
              color: showQr ? '#0284c7' : 'var(--text-secondary)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <Smartphone size={16} />
            <span>{showQr ? 'Ocultar Google Authenticator' : '📱 Vincular / Ver QR Google Authenticator'}</span>
          </button>

          {showQr && (
            <div style={{
              marginTop: '0.75rem',
              padding: '1rem',
              backgroundColor: 'var(--bg-base)',
              border: '1px solid var(--border-color)',
              borderRadius: '0.75rem',
              textAlign: 'center'
            }}>
              {loadingTotp ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '1rem 0' }}>
                  <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} color="#0284c7" />
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Cargando código QR...</span>
                </div>
              ) : totpData ? (
                <>
                  <div style={{
                    display: 'inline-block',
                    padding: '0.5rem',
                    backgroundColor: '#ffffff',
                    borderRadius: '0.5rem',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    marginBottom: '0.75rem'
                  }}>
                    <img
                      src={totpData.qrCodeUrl}
                      alt="QR Google Authenticator"
                      style={{ width: '150px', height: '150px', display: 'block' }}
                    />
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0 0 0.5rem 0', lineHeight: 1.4 }}>
                    Escanea este código con <strong>Google Authenticator</strong> o ingresa la clave:
                  </p>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px dashed var(--border-color)',
                    borderRadius: '0.5rem',
                    padding: '0.4rem 0.65rem',
                    marginBottom: '0.5rem'
                  }}>
                    <span style={{
                      fontFamily: 'monospace',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      color: 'var(--text-primary)'
                    }}>
                      {totpData.secret}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySecret}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: copied ? '#16a34a' : '#0284c7',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        padding: '0.2rem 0.4rem'
                      }}
                    >
                      {copied ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copied ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          )}
        </div>

        {infoMessage && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: 'rgba(2,132,199,0.08)',
            border: '1px solid rgba(2,132,199,0.2)',
            borderRadius: '0.625rem',
            padding: '0.6rem 0.85rem',
            marginBottom: '0.85rem',
            fontSize: '0.8rem',
            color: '#0284c7',
            fontWeight: 500
          }}>
            <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
            <span>{infoMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: 'rgba(220,38,38,0.07)',
            border: '1px solid rgba(220,38,38,0.2)',
            borderRadius: '0.625rem',
            padding: '0.6rem 0.85rem',
            marginBottom: '0.85rem',
            fontSize: '0.8rem',
            color: '#dc2626',
            fontWeight: 500
          }}>
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.65rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: 'var(--text-secondary)',
              marginBottom: '0.5rem'
            }}>
              Código de Seguridad (6 dígitos)
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              maxLength={6}
              value={codigoOtp}
              onChange={(e) => setCodigoOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                backgroundColor: 'var(--bg-base)',
                border: `2px solid ${codigoOtp.length === 6 ? '#0284c7' : 'var(--border-color)'}`,
                borderRadius: '0.75rem',
                padding: '0.85rem 1rem',
                fontSize: '2rem',
                fontWeight: 800,
                letterSpacing: '0.45em',
                textAlign: 'center',
                color: 'var(--text-primary)',
                outline: 'none',
                fontFamily: 'monospace',
                transition: 'border-color 0.2s ease'
              }}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading || codigoOtp.length < 6}
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '0.75rem',
              padding: '0.875rem',
              fontSize: '0.875rem',
              fontWeight: 700,
              cursor: (loading || codigoOtp.length < 6) ? 'not-allowed' : 'pointer',
              opacity: (loading || codigoOtp.length < 6) ? 0.55 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              boxShadow: (loading || codigoOtp.length < 6) ? 'none' : '0 4px 16px rgba(2,132,199,0.4)',
              transition: 'opacity 0.2s ease, box-shadow 0.2s ease'
            }}
          >
            {loading ? (
              <>
                <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                <span>Verificando código...</span>
              </>
            ) : (
              <>
                <span>Confirmar y Acceder</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '1.25rem'
          }}>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || loading}
              style={{
                background: 'none',
                border: 'none',
                color: resendCooldown > 0 ? 'var(--text-muted)' : '#0284c7',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: (resendCooldown > 0 || loading) ? 'default' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: 0,
                transition: 'color 0.2s'
              }}
            >
              <RefreshCw size={13} />
              <span>{resendCooldown > 0 ? `Reenviar correo (${resendCooldown}s)` : 'Reenviar código al correo'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0
              }}
            >
              Cambiar credenciales
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login2FaModal;
