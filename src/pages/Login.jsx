import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ShieldCheck, Eye, EyeOff, ArrowRight, ArrowLeft, AlertCircle, Loader2, CheckCircle2, Sun, Moon, ChevronLeft, ChevronRight, KeyRound, RefreshCw } from 'lucide-react';
import { useAuth } from '../hooks';
import { useTheme } from '../context/ThemeContext';
import { APP_ROUTES, STORAGE_KEYS } from '../constants';
import { Login2FaModal } from '../components';
import { validateEmail, sanitizeInput, sanitizeEmail, loginRateLimiter, isJwtExpired, hasInjectionPattern } from '../utils';
import '../assets/styles/Auth.css';

const AUTH_CAROUSEL_IMAGES = [
  {
    url: 'https://images.pexels.com/photos/4386370/pexels-photo-4386370.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Banca Abierta & Pagos Digitales',
    headline: 'Control total de tu saldo y operaciones en tiempo real.'
  },
  {
    url: 'https://images.pexels.com/photos/5632402/pexels-photo-5632402.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Recargas & Servicios sin Esperas',
    headline: 'Conectividad directa con proveedores oficiales en México.'
  },
  {
    url: 'https://images.pexels.com/photos/3184418/pexels-photo-3184418.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Seguridad Bancaria 2FA',
    headline: 'Cada movimiento está protegido por tokens OTP de un solo uso.'
  }
];

export const Login = () => {
  const [correoElectronico, setCorreoElectronico] = useState('');
  const [password, setPassword] = useState('');
  const [touchedLogin, setTouchedLogin] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const getEmailValidation = (val) => {
    if (!val || !val.trim()) return 'Correo obligatorio.';
    if (val.length > 80) return `Excede el máximo de 80 caracteres (${val.length}/80).`;
    if (!validateEmail(val)) return 'Formato inválido (usuario@dominio.com).';
    return '';
  };

  const getPasswordValidation = (val) => {
    if (!val) return 'Contraseña obligatoria.';
    if (val.length > 64) return `Excede el máximo de 64 caracteres (${val.length}/64).`;
    if (val.length < 8) return `${val.length}/8 caracteres mínimo.`;
    return '';
  };

  const emailErr = touchedLogin.email ? getEmailValidation(correoElectronico) : null;
  const pwdErr = touchedLogin.password ? getPasswordValidation(password) : null;
  const [errorMessage, setErrorMessage] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);

  const [step2Fa, setStep2Fa] = useState(false);
  const [codigoOtp, setCodigoOtp] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');

  const [resendCooldown, setResendCooldown] = useState(0);
  const [forceCloseSession, setForceCloseSession] = useState(false);

  const [activeSlide, setActiveSlide] = useState(0);
  const slideTimer = useRef(null);

  const { user, login, verify2Fa, resend2Fa, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    slideTimer.current = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % AUTH_CAROUSEL_IMAGES.length);
    }, 4500);
    return () => {
      if (slideTimer.current) clearInterval(slideTimer.current);
    };
  }, []);

  useEffect(() => {
    const handleConflict2Fa = (e) => {
      setStep2Fa(true);
      setForceCloseSession(true);
      setMaskedEmail(e.detail?.destinatarioEnmascarado || correoElectronico);
      setInfoMessage('Sesión previa cerrada. Ingrese el código de seguridad enviado a su correo.');
      setResendCooldown(60);
    };
    window.addEventListener('session-conflict-resolved-2fa', handleConflict2Fa);
    return () => window.removeEventListener('session-conflict-resolved-2fa', handleConflict2Fa);
  }, [correoElectronico]);

  useEffect(() => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (user && token && !isJwtExpired(token)) {
      const destino = (user?.rol === 'ADMIN' || user?.correoElectronico === 'admin@gestopago.com')
        ? APP_ROUTES.ADMIN
        : APP_ROUTES.DASHBOARD;
      navigate(destino, { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage(null);

    const check = loginRateLimiter.checkRateLimit();
    if (!check.allowed) {
      setErrorMessage(check.message);
      return;
    }

    const cleanEmail = sanitizeEmail(correoElectronico);
    if (!cleanEmail || !validateEmail(cleanEmail)) {
      setErrorMessage('Ingrese una dirección de correo electrónico válida');
      return;
    }

    if (cleanEmail.length > 100) {
      setErrorMessage('El correo no puede exceder los 100 caracteres');
      return;
    }

    if (hasInjectionPattern(cleanEmail)) {
      setErrorMessage('Formato o caracteres no permitidos en el correo electrónico');
      return;
    }

    const cleanPassword = password.replace(/\0/g, '');
    if (!cleanPassword) {
      setErrorMessage('La contraseña no puede estar vacía');
      return;
    }

    if (cleanPassword.length < 8) {
      setErrorMessage('La contraseña debe contener al menos 8 caracteres');
      return;
    }

    if (cleanPassword.length > 128) {
      setErrorMessage('La contraseña no puede exceder los 128 caracteres');
      return;
    }

    const result = await login(cleanEmail, cleanPassword, false);

    if (result.requires2Fa) {
      loginRateLimiter.reset();
      setStep2Fa(true);
      setMaskedEmail(result.data?.destinatarioEnmascarado || cleanEmail);

      setInfoMessage('Se ha enviado un código de verificación de 6 dígitos a su correo.');
      setResendCooldown(60);
    } else if (result.success) {
      loginRateLimiter.reset();
      const isAdmin = result.data?.rol === 'ADMIN' || result.data?.correoElectronico === 'admin@gestopago.com';
      navigate(isAdmin ? APP_ROUTES.ADMIN : APP_ROUTES.DASHBOARD, { replace: true });
    } else if (result.conflict) {
      loginRateLimiter.reset();
    } else {
      loginRateLimiter.recordFailedAttempt();
      setErrorMessage(result.error || 'Credenciales de acceso no válidas');
    }
  };

  const handleVerify2FaFromModal = async (cleanOtp) => {
    const cleanEmail = sanitizeEmail(correoElectronico);
    const result = await verify2Fa(cleanEmail, password, cleanOtp, forceCloseSession);
    if (result.success) {
      setStep2Fa(false);
      setForceCloseSession(false);
      const isAdmin = result.data?.rol === 'ADMIN' || result.data?.correoElectronico === 'admin@gestopago.com';
      navigate(isAdmin ? APP_ROUTES.ADMIN : APP_ROUTES.DASHBOARD, { replace: true });
      return { success: true };
    }
    if (result.conflict) {
      setStep2Fa(false);
      return { conflict: true };
    }
    return { success: false, error: result.error || 'Código de seguridad incorrecto o expirado' };
  };

  const handleResendFromModal = async () => {
    const cleanEmail = sanitizeEmail(correoElectronico);
    const result = await resend2Fa(cleanEmail);
    if (!result?.success && result?.error) {
      throw new Error(result.error);
    }
  };

  const handleVerify2Fa = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const cleanOtp = codigoOtp.replace(/\D/g, '').slice(0, 6);
    if (!cleanOtp || cleanOtp.length !== 6) {
      setErrorMessage('Ingrese el código de seguridad de 6 dígitos completo');
      return;
    }

    const cleanEmail = sanitizeEmail(correoElectronico);
    const result = await verify2Fa(cleanEmail, password, cleanOtp, forceCloseSession);

    if (result.success) {
      setForceCloseSession(false);
      const isAdmin = result.data?.rol === 'ADMIN' || result.data?.correoElectronico === 'admin@gestopago.com';
      navigate(isAdmin ? APP_ROUTES.ADMIN : APP_ROUTES.DASHBOARD, { replace: true });
    } else if (result.conflict) {
      setStep2Fa(false);
    } else {
      setErrorMessage(result.error || 'Código de verificación incorrecto o expirado');
    }
  };

  const handleResend2Fa = async () => {
    if (resendCooldown > 0) return;
    setErrorMessage(null);
    setInfoMessage(null);

    const cleanEmail = sanitizeEmail(correoElectronico);
    const result = await resend2Fa(cleanEmail);
    if (result.success) {
      setInfoMessage('Nuevo código 2FA enviado a su correo.');
      setResendCooldown(60);
    } else {
      setErrorMessage(result.error || 'Error al reenviar código');
    }
  };

  const isLight = theme === 'light';

  return (
    <div className="auth-split-wrapper">
      <div style={{
        flex: 1.15,
        position: 'relative',
        overflow: 'hidden',
        height: '100vh',
        minHeight: '600px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '3.5rem 4rem',
        boxSizing: 'border-box'
      }}>
        {AUTH_CAROUSEL_IMAGES.map((img, idx) => (
          <div
            key={img.url}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: idx === activeSlide ? 1 : 0,
              transition: 'opacity 0.8s ease-in-out',
              pointerEvents: 'none',
              overflow: 'hidden'
            }}
          >
            <img
              src={img.url}
              alt="GestoPago"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block'
              }}
            />
          </div>
        ))}

        <div style={{
          position: 'absolute',
          inset: 0,
          background: '#09090bf1',
          backdropFilter: 'blur(3px)'
        }} />

        <div style={{ position: 'relative', zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '3.5rem' }}>
            <div style={{
              width: '38px',
              height: '38px',
              backgroundColor: '#0284c7',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 8px 20px -4px rgba(2, 132, 199, 0.5)'
            }}>
              <ShieldCheck size={22} />
            </div>
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 900, letterSpacing: '-0.02em', color: '#ffffff', lineHeight: 1 }}>
                GestoPago
              </div>
              <div style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#38bdf8' }}>
                Fintech Platform
              </div>
            </div>
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            backgroundColor: 'rgba(2, 132, 199, 0.25)',
            border: '1px solid rgba(56, 189, 248, 0.4)',
            padding: '0.35rem 0.85rem',
            borderRadius: '20px',
            fontSize: '0.7rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: '#38bdf8',
            marginBottom: '1.25rem'
          }}>
            {AUTH_CAROUSEL_IMAGES[activeSlide].tag}
          </div>

          <h2 style={{
            fontSize: '2.5rem',
            fontWeight: 900,
            color: '#ffffff',
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
            maxWidth: '520px',
            marginBottom: '1.25rem'
          }}>
            {AUTH_CAROUSEL_IMAGES[activeSlide].headline}
          </h2>

          <p style={{
            fontSize: '1rem',
            color: '#e0f2fe',
            lineHeight: 1.6,
            maxWidth: '460px',
            marginBottom: '2.5rem'
          }}>
            Apertura tu cuenta digital, administra saldo bancario, procesa recargas telefónicas y cubre tus recibos de servicios en una sola interfaz.
          </p>

          <div style={{
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '18px',
            padding: '1.5rem 1.75rem',
            maxWidth: '420px',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 15px 35px -10px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{
              fontSize: '0.6875rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#38bdf8',
              marginBottom: '0.45rem'
            }}>
              Ecosistema Integrado
            </div>
            <div style={{
              fontSize: '1.15rem',
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.3,
              marginBottom: '0.85rem'
            }}>
              Operaciones auditadas y protegidas contra fraude.
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={16} color="#38bdf8" />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#e0f2fe' }}>
                Autorización en 2 pasos con OTP y Redis
              </span>
            </div>
          </div>
        </div>

        <div style={{
          position: 'relative',
          zIndex: 10,
          fontSize: '0.75rem',
          color: '#93c5fd',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid rgba(255, 255, 255, 0.15)',
          paddingTop: '1.5rem',
          marginTop: '3rem'
        }}>
          <span>Infraestructura transaccional GestoPago</span>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            {AUTH_CAROUSEL_IMAGES.map((_, i) => (
              <div
                key={i}
                style={{
                  width: i === activeSlide ? '20px' : '6px',
                  height: '6px',
                  borderRadius: '3px',
                  backgroundColor: i === activeSlide ? '#38bdf8' : 'rgba(255, 255, 255, 0.3)',
                  transition: 'all 0.25s ease'
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
          <span style={{
            fontSize: '0.6875rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            backgroundColor: 'var(--pill-bg)',
            border: '1px solid var(--border-color)',
            padding: '0.4rem 0.85rem',
            borderRadius: '20px',
            color: 'var(--text-secondary)'
          }}>
            Entorno Seguro Oficial
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            style={{
              background: 'transparent',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '0.45rem 0.75rem',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.75rem',
              fontWeight: 700
            }}
          >
            {isLight ? <Moon size={14} color="#0284c7" /> : <Sun size={14} color="#fbbf24" />}
            <span>{isLight ? 'Modo Oscuro' : 'Modo Claro'}</span>
          </button>
        </div>

        <div style={{ maxWidth: '440px', width: '100%', margin: '0 auto' }}>
          <div style={{
            fontSize: '0.6875rem',
            fontWeight: 800,
            color: '#0284c7',
            letterSpacing: '0.1em',
            marginBottom: '0.5rem',
            textTransform: 'uppercase'
          }}>
            {step2Fa ? '02 / Verificación en Dos Pasos' : '01 / Acceso al Sistema'}
          </div>

          <h1 style={{
            fontSize: '2.15rem',
            fontWeight: 900,
            color: 'var(--text-primary)',
            letterSpacing: '-0.03em',
            marginBottom: '0.5rem'
          }}>
            {step2Fa ? 'Autenticación 2FA' : 'Bienvenido de nuevo'}
          </h1>

          <p style={{
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
            marginBottom: '2rem',
            lineHeight: 1.55
          }}>
            {step2Fa
              ? `Ingresa el código temporal de 6 dígitos enviado a ${maskedEmail || correoElectronico}.`
              : 'Ingresa tus credenciales para administrar tus transacciones y saldo disponible.'}
          </p>

          {infoMessage && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              backgroundColor: 'rgba(2, 132, 199, 0.12)',
              border: '1px solid rgba(2, 132, 199, 0.3)',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              marginBottom: '1.25rem',
              color: '#0284c7',
              fontSize: '0.8125rem',
              fontWeight: 600
            }}>
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
              <span>{infoMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="auth-alert-error">
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{errorMessage}</span>
            </div>
          )}

          {step2Fa ? (
            <form onSubmit={handleVerify2Fa} noValidate>
              <div className="auth-input-group">
                <label className="auth-label">Código de Seguridad (6 dígitos)</label>
                <div className="auth-input-wrapper">
                  <KeyRound size={16} className="auth-input-icon" />
                  <input
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    className="auth-input"
                    placeholder="123456"
                    value={codigoOtp}
                    maxLength={6}
                    onChange={(e) => setCodigoOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    style={{ letterSpacing: '0.3em', fontSize: '1.15rem', fontWeight: 700 }}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="auth-btn-primary"
                disabled={loading || codigoOtp.length < 6}
                style={{ marginTop: '1.75rem', backgroundColor: '#0284c7' }}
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

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem' }}>
                <button
                  type="button"
                  onClick={handleResend2Fa}
                  disabled={resendCooldown > 0}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: resendCooldown > 0 ? 'var(--text-muted)' : '#0284c7',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    cursor: resendCooldown > 0 ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: 0
                  }}
                >
                  <RefreshCw size={14} />
                  <span>{resendCooldown > 0 ? `Reenviar en ${resendCooldown}s` : 'Reenviar código'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep2Fa(false);
                    setCodigoOtp('');
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: 0
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>Cambiar credenciales</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="auth-input-group">
                <label className="auth-label">Correo Electrónico</label>
                <div className="auth-input-wrapper">
                  <Mail size={16} className="auth-input-icon" />
                  <input
                    type="email"
                    className="auth-input"
                    placeholder="usuario@ejemplo.com"
                    value={correoElectronico}
                    onFocus={() => setTouchedLogin((prev) => ({ ...prev, email: true }))}
                    onChange={(e) => {
                      setTouchedLogin((prev) => ({ ...prev, email: true }));
                      setCorreoElectronico(sanitizeEmail(e.target.value));
                    }}
                    style={touchedLogin.email ? { borderColor: emailErr ? '#ef4444' : '#16a34a' } : undefined}
                    autoComplete="email"
                    required
                  />
                </div>
                {touchedLogin.email && (
                  <span style={{ fontSize: '0.6875rem', color: emailErr ? '#ef4444' : '#16a34a', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.3rem' }}>
                    {emailErr ? `✕ ${emailErr}` : '✓ Válido'}
                  </span>
                )}
              </div>

              <div className="auth-input-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label className="auth-label" style={{ marginBottom: 0 }}>Contraseña</label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#0284c7',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
                <div className="auth-input-wrapper">
                  <Lock size={16} className="auth-input-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="auth-input"
                    placeholder="••••••••"
                    value={password}
                    onFocus={() => setTouchedLogin((prev) => ({ ...prev, password: true }))}
                    onChange={(e) => {
                      setTouchedLogin((prev) => ({ ...prev, password: true }));
                      setPassword(e.target.value);
                    }}
                    style={touchedLogin.password ? { borderColor: pwdErr ? '#ef4444' : '#16a34a' } : undefined}
                    autoComplete="current-password"
                    required
                  />
                </div>
                {touchedLogin.password && (
                  <span style={{ fontSize: '0.6875rem', color: pwdErr ? '#ef4444' : '#16a34a', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.3rem' }}>
                    {pwdErr ? `✕ ${pwdErr}` : '✓ Válido'}
                  </span>
                )}
              </div>

              <button
                type="submit"
                className="auth-btn-primary"
                disabled={loading}
                style={{ marginTop: '1.75rem', backgroundColor: '#0284c7' }}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                    <span>Autenticando...</span>
                  </>
                ) : (
                  <>
                    <span>Iniciar Sesión</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          <div style={{
            marginTop: '2rem',
            textAlign: 'center',
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)'
          }}>
            ¿No tienes una cuenta digital?{' '}
            <Link
              to={APP_ROUTES.REGISTER}
              style={{
                color: '#0284c7',
                textDecoration: 'none',
                fontWeight: 800
              }}
            >
              Apertura tu cuenta aquí
            </Link>
          </div>
        </div>

        <div style={{
          textAlign: 'center',
          fontSize: '0.6875rem',
          color: 'var(--text-muted)',
          marginTop: '2.5rem'
        }}>
          GestoPago Auth · OWASP &amp; Redis Singleton Activo
        </div>
      </div>

      <Login2FaModal
        isOpen={step2Fa}
        email={correoElectronico}
        maskedEmail={maskedEmail || correoElectronico}
        onVerify={handleVerify2FaFromModal}
        onResend={handleResendFromModal}
        onClose={() => {
          setStep2Fa(false);
          setErrorMessage(null);
          setInfoMessage(null);
        }}
      />
    </div>
  );
};

export default Login;
