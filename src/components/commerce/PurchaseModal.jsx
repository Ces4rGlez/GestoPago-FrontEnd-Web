import React, { useState, useEffect } from 'react';
import { X, Smartphone, Zap, ShieldCheck, Mail, KeyRound, Lock, AlertCircle, Loader2, ArrowRight, ChevronLeft } from 'lucide-react';
import { commerceService } from '../../services';
import { useAuth } from '../../hooks';
import { formatCurrency, sanitizeInput, sanitizeDigits, pinRateLimiter, saveInterruptedTransaction, clearInterruptedTransaction } from '../../utils';
import { API_ENDPOINTS } from '../../constants';

export const PurchaseModal = ({ product, onClose, onSuccess, estatusCuenta, initialValues = null }) => {
  const { user, updateUserData, accountBlocked } = useAuth();
  const isRecarga = product?.tipoFront === 1;
  const isBloqueada = Boolean(
    accountBlocked ||
    (estatusCuenta && estatusCuenta.toUpperCase() !== 'ACTIVA') ||
    (user?.estatus && user?.estatus.toUpperCase() !== 'ACTIVA') ||
    (user?.estatusCuenta && user?.estatusCuenta.toUpperCase() !== 'ACTIVA')
  );
  const cuentaActiva = !isBloqueada;

  const numPrecio = parseFloat(product?.precio || '0');
  const hasFixedPrice = !isNaN(numPrecio) && numPrecio > 0;

  const [showForm, setShowForm] = useState(Boolean(initialValues));

  const [telefono, setTelefono] = useState(initialValues?.telefono || '');
  const [referencia, setReferencia] = useState(initialValues?.referencia || '');
  const [monto, setMonto] = useState(initialValues?.monto ? String(initialValues.monto) : (hasFixedPrice ? String(numPrecio) : '100'));
  const [pinAutorizacion, setPinAutorizacion] = useState('');
  const [codigoOtp, setCodigoOtp] = useState('');

  const [requestingOtp, setRequestingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpMessage, setOtpMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [isPinLocked, setIsPinLocked] = useState(false);
  const [lockRemainingMinutes, setLockRemainingMinutes] = useState(0);

  const accountKey = user?.numeroCuenta || user?.correoElectronico || 'default';

  useEffect(() => {
    const status = pinRateLimiter.checkRateLimit(accountKey);
    if (!status.allowed) {
      setIsPinLocked(true);
      setLockRemainingMinutes(status.remainingMinutes);
    } else {
      setIsPinLocked(false);
      setLockRemainingMinutes(0);
    }
  }, [accountKey, showForm]);

  useEffect(() => {
    if (product) {
      const num = parseFloat(product?.precio || '0');
      const fixed = !isNaN(num) && num > 0;
      setTelefono('');
      setReferencia('');
      setMonto(fixed ? String(num) : '100');
      setPinAutorizacion('');
      setCodigoOtp('');
      setOtpSent(false);
      setOtpMessage('');
      setError(null);
      setShowForm(false);
    }
  }, [product?.idProducto, product?.precio]);

  const getReferenceLabel = () => {
    const ref = (product?.tipoReferencia || '').trim().toUpperCase();
    if (ref === 'C') return 'Número de Contrato (C)';
    if (ref === 'T') return 'Número Telefónico (T)';
    if (ref === 'R') return 'Número de Referencia (R)';
    if (ref === 'N') return 'Número de Servicio (N)';
    if (ref === 'S') return 'Número de Suministro / Servicio (S)';
    if (ref.length > 2) return product.tipoReferencia;
    return 'Referencia / Contrato';
  };

  const handleRequestOtp = async () => {
    if (!cuentaActiva) {
      setError('Tu cuenta se encuentra inactiva. No es posible solicitar el código 2FA.');
      return;
    }
    if (!user?.numeroCuenta) {
      setError('No se identificó el número de cuenta bancaria activa.');
      return;
    }

    const lockStatus = pinRateLimiter.checkRateLimit(accountKey);
    if (!lockStatus.allowed) {
      setIsPinLocked(true);
      setLockRemainingMinutes(lockStatus.remainingMinutes);
      setError(lockStatus.message);
      setPinAutorizacion('');
      return;
    }

    if (!pinAutorizacion || !pinAutorizacion.trim()) {
      setError('Ingrese su contraseña o PIN de autorización antes de solicitar el código.');
      return;
    }

    try {
      setRequestingOtp(true);
      setError(null);
      const res = await commerceService.requestOtp(user.numeroCuenta, pinAutorizacion.trim());
      pinRateLimiter.reset(accountKey);
      setIsPinLocked(false);
      setLockRemainingMinutes(0);
      setOtpSent(true);
      setOtpMessage(res?.mensaje || 'Código de verificación 2FA enviado al correo registrado.');
    } catch (err) {
      const errMsg = err?.response?.data?.message || err?.message || 'Error al solicitar el código 2FA.';
      const isPinError = errMsg.toLowerCase().includes('pin') || errMsg.toLowerCase().includes('contraseña');

      setPinAutorizacion('');

      if (isPinError) {
        const attemptResult = pinRateLimiter.recordFailedAttempt(accountKey);
        if (attemptResult.locked) {
          setIsPinLocked(true);
          setLockRemainingMinutes(attemptResult.remainingMinutes);
          setError(attemptResult.message);
        } else {
          setError(errMsg);
        }
      } else {
        setError(errMsg);
      }
    } finally {
      setRequestingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!cuentaActiva) {
      setError('Tu cuenta se encuentra inactiva. No es posible procesar operaciones.');
      return;
    }

    if (!user?.numeroCuenta) {
      setError('Cuenta bancaria no disponible en la sesión activa.');
      return;
    }

    const lockStatus = pinRateLimiter.checkRateLimit(accountKey);
    if (!lockStatus.allowed) {
      setIsPinLocked(true);
      setLockRemainingMinutes(lockStatus.remainingMinutes);
      setError(lockStatus.message);
      setPinAutorizacion('');
      return;
    }

    if (isRecarga) {
      const cleanPhone = sanitizeInput(telefono).replace(/\D/g, '');
      if (cleanPhone.length !== 10) {
        setError('El número telefónico debe contener exactamente 10 dígitos numéricos.');
        return;
      }
    } else {
      const cleanRef = sanitizeInput(referencia).trim();
      if (!cleanRef) {
        setError(`Debe ingresar ${product?.tipoReferencia || 'la referencia del servicio'}.`);
        return;
      }
    }

    const finalMonto = hasFixedPrice ? numPrecio : parseFloat(monto);
    if (isNaN(finalMonto) || finalMonto <= 0) {
      setError('El monto de la operación debe ser un valor mayor a cero.');
      return;
    }

    if (!pinAutorizacion.trim()) {
      setError('Debe ingresar su contraseña o PIN de autorización para debitar la cuenta.');
      return;
    }

    if (!otpSent) {
      setError('Primero solicite y reciba el código 2FA antes de confirmar la operación.');
      return;
    }

    const cleanOtp = sanitizeInput(codigoOtp).trim();
    if (!cleanOtp) {
      setError('Debe ingresar el código OTP de 6 dígitos del Doble Factor (2FA).');
      return;
    }

    try {
      setSubmitting(true);
      saveInterruptedTransaction({
        product,
        formData: {
          telefono: telefono.replace(/\D/g, '') || undefined,
          referencia: referencia.trim() || undefined,
          monto: finalMonto
        },
        numeroCuenta: user.numeroCuenta
      });

      let result;

      if (product?.tipoFront === 1) {
        result = await commerceService.executeRecharge({
          numeroCuenta: user.numeroCuenta,
          idProducto: product.idProducto,
          idServicio: product.idServicio,
          telefono: telefono.replace(/\D/g, ''),
          monto: finalMonto,
          pinAutorizacion: pinAutorizacion.trim(),
          codigoOtp: cleanOtp
        });
      } else if (product?.tipoFront === 2) {
        result = await commerceService.executeServicePayment({
          numeroCuenta: user.numeroCuenta,
          idProducto: product.idProducto,
          idServicio: product.idServicio,
          referencia: referencia.trim(),
          monto: finalMonto,
          pinAutorizacion: pinAutorizacion.trim(),
          codigoOtp: cleanOtp
        });
      } else {
        result = await commerceService.executeSendTx({
          numeroCuenta: user.numeroCuenta,
          idProducto: product.idProducto,
          idServicio: product.idServicio,
          referencia: referencia.trim() || undefined,
          telefono: telefono.replace(/\D/g, '') || undefined,
          telefonoOReferencia: referencia.trim() || telefono.replace(/\D/g, '') || undefined,
          monto: finalMonto,
          pinAutorizacion: pinAutorizacion.trim(),
          codigoOtp: cleanOtp
        });
      }

      if (result?.exitoso) {
        clearInterruptedTransaction();
        pinRateLimiter.reset(accountKey);
        if (result?.saldoNuevo !== undefined && result?.saldoNuevo !== null) {
          updateUserData({ saldo: result.saldoNuevo });
        }
      }

      setShowForm(false);
      onSuccess(result, product);
    } catch (err) {
      const isNetworkError = !navigator.onLine || err?.code === 'ERR_NETWORK' || !err?.response || err?.message === 'Network Error';
      const errMsg = err?.response?.data?.message || err?.message || 'Error al procesar la transacción en GestoPago.';
      const isPinError = errMsg.toLowerCase().includes('pin') || errMsg.toLowerCase().includes('contraseña');

      setPinAutorizacion('');

      if (isNetworkError) {
        setError('Se interrumpió la conexión durante la transacción. Para tu seguridad y evitar dobles cobros, NO se realizó un reintento automático. En cuanto se restablezca la conexión, verificaremos el estado de tu pago.');
        window.dispatchEvent(new CustomEvent('gestopago_tx_network_drop'));
      } else {
        clearInterruptedTransaction();
        if (isPinError) {
          const attemptResult = pinRateLimiter.recordFailedAttempt(accountKey);
          if (attemptResult.locked) {
            setIsPinLocked(true);
            setLockRemainingMinutes(attemptResult.remainingMinutes);
            setError(attemptResult.message);
          } else {
            setError(errMsg);
          }
        } else {
          setError(errMsg);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const accentColor = '#0284c7';
  const accentBg = 'var(--accent-cyan-bg)';

  return (
    <>
      {showForm && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)',
          zIndex: 55,
          pointerEvents: 'all'
        }} />
      )}

      <aside
        className="purchase-drawer-panel"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: '440px',
          maxWidth: '100vw',
          height: '100vh',
          borderRadius: 0,
          margin: 0,
          borderLeft: 'none',
          borderTop: 'none',
          borderBottom: 'none',
          borderRight: '1px solid var(--border-color)',
          zIndex: 60,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div style={{
          padding: '1.25rem 1.75rem',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: 'var(--card-bg)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              overflow: 'hidden',
              padding: '4px',
              boxShadow: '0 2px 6px -1px rgba(0,0,0,0.05)'
            }}>
              <img
                src={API_ENDPOINTS.GESTO_PAGO.SERVICE_LOGO(product?.idServicio)}
                alt={product?.servicio || product?.producto}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain'
                }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (e.currentTarget.nextElementSibling) {
                    e.currentTarget.nextElementSibling.style.display = 'flex';
                  }
                }}
              />
              <div style={{
                display: 'none',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                height: '100%',
                color: accentColor
              }}>
                {isRecarga ? <Smartphone size={22} /> : <Zap size={22} />}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.6875rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: accentColor }}>
                {isRecarga ? 'Recarga Móvil' : 'Pago de Servicios'}
              </div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                Detalles del Producto
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--pill-bg)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{
          padding: '1.75rem',
          overflowY: 'auto',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}>
            <div>
              <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                {product?.servicio}
              </span>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--text-primary)', margin: '0.2rem 0 0 0', letterSpacing: '-0.02em' }}>
                {product?.producto}
              </h3>
            </div>

            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
              {product?.legend || product?.leyenda || 'Transacción procesada a través de la infraestructura transaccional de GestoPago.'}
            </p>

            {user?.numeroCuenta && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: 'var(--bg-base)',
                border: '1px solid var(--border-color)',
                borderRadius: '10px',
                padding: '0.65rem 0.9rem'
              }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  Cuenta de Cargo
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
                  {user.numeroCuenta}
                </span>
              </div>
            )}

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-color)'
            }}>
              <div>
                <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  Tarifa Oficial
                </span>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: hasFixedPrice ? 'var(--success-text)' : 'var(--text-primary)', marginTop: '0.2rem' }}>
                  {hasFixedPrice ? formatCurrency(numPrecio) : 'Variable'}
                </div>
              </div>
              <div>
                <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  Autorización 2FA
                </span>
                <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0284c7', marginTop: '0.2rem' }}>
                  Requerida (Email)
                </div>
              </div>
            </div>
          </div>

          <div style={{
            backgroundColor: 'var(--accent-cyan-bg)',
            border: '1px solid #bae6fd',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            fontSize: '0.8125rem',
            color: '#0369a1'
          }}>
            Para continuar con la operación, deberás ingresar tus credenciales y un código de verificación enviado a tu correo registrado.
          </div>
        </div>

        <div style={{
          padding: '1.25rem 1.75rem',
          borderTop: '1px solid var(--border-color)',
          flexShrink: 0
        }}>
          {!cuentaActiva && (
            <div style={{
              marginBottom: '0.75rem',
              backgroundColor: 'var(--danger-bg, rgba(239,68,68,0.08))',
              border: '1px solid var(--danger-text, #ef4444)',
              borderRadius: '10px',
              padding: '0.75rem 1rem',
              fontSize: '0.8rem',
              color: 'var(--danger-text, #ef4444)',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>Tu cuenta está inactiva. No es posible procesar operaciones.</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              if (!cuentaActiva) return;
              setError(null);
              setShowForm(true);
            }}
            disabled={!cuentaActiva}
            style={{
              width: '100%',
              padding: '0.95rem',
              backgroundColor: cuentaActiva ? '#0284c7' : 'var(--pill-bg)',
              border: cuentaActiva ? 'none' : '1px solid var(--border-color)',
              borderRadius: '12px',
              color: cuentaActiva ? '#ffffff' : 'var(--danger-text, #ef4444)',
              fontSize: '0.9375rem',
              fontWeight: 800,
              cursor: cuentaActiva ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              opacity: cuentaActiva ? 1 : 0.7
            }}
          >
            <ShieldCheck size={18} />
            <span>{cuentaActiva ? 'Iniciar Proceso de Pago' : 'Operación Deshabilitada (Cuenta Inactiva)'}</span>
            {cuentaActiva && <ArrowRight size={18} />}
          </button>
        </div>
      </aside>

      {showForm && (
        <>
          <button
            type="button"
            onClick={() => { setShowForm(false); setError(null); }}
            title="Ocultar panel de autorización"
            aria-label="Ocultar panel de autorización"
            style={{
              position: 'fixed',
              left: '424px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: '#0d66b9ff',
              border: '1px solid #0d66b9ff',
              color: '#ffffff',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.16)',
              zIndex: 70,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
          >
            <ChevronLeft size={20} />
          </button>

          <aside style={{
            position: 'fixed',
            top: '50%',
            left: '456px',
            transform: 'translateY(-50%)',
            width: '420px',
            maxWidth: 'calc(100vw - 480px)',
            maxHeight: '90vh',
            backgroundColor: 'var(--card-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '20px',
            zIndex: 65,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 20px 40px -8px rgba(0,0,0,0.22)',
            animation: 'slideInSecondPanel 0.22s ease-out',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '1.15rem 1.5rem',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0
            }}>
              <div>
                <div style={{ fontSize: '0.6875rem', fontWeight: 800, textTransform: 'uppercase', color: accentColor, letterSpacing: '0.08em', marginBottom: '0.15rem' }}>
                  {product?.producto}
                </div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  Autorizar Operación
                </h2>
              </div>
            </div>

            <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
              {error && (
                <div className="auth-alert-error" style={{ margin: '0 0 1rem 0' }}>
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                {isRecarga ? (
                  <div className="auth-input-group" style={{ margin: 0 }}>
                    <label className="auth-label">Número Telefónico (10 Dígitos) *</label>
                    <div className="auth-input-wrapper">
                      <Smartphone size={16} className="auth-input-icon" />
                      <input
                        type="tel"
                        placeholder="Ej. 4181111111"
                        maxLength={10}
                        className="auth-input"
                        value={telefono}
                        onChange={(e) => setTelefono(sanitizeDigits(e.target.value).slice(0, 10))}
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div className="auth-input-group" style={{ margin: 0 }}>
                    <label className="auth-label">{getReferenceLabel()} *</label>
                    <div className="auth-input-wrapper">
                      <Zap size={16} className="auth-input-icon" />
                      <input
                        type="text"
                        placeholder="Ej. 404254751901"
                        className="auth-input"
                        value={referencia}
                        onChange={(e) => setReferencia(sanitizeInput(e.target.value))}
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="auth-input-group" style={{ margin: 0 }}>
                  <label className="auth-label">Importe a Debitar (MXN) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    className="auth-input auth-input-plain"
                    value={monto}
                    onChange={(e) => setMonto(e.target.value)}
                    readOnly={hasFixedPrice}
                    style={{
                      fontWeight: 800,
                      fontSize: '1.05rem',
                      backgroundColor: hasFixedPrice ? 'var(--bg-elevated)' : 'var(--input-bg)',
                      cursor: hasFixedPrice ? 'not-allowed' : 'text'
                    }}
                    required
                  />
                </div>

                <div className="auth-input-group" style={{ margin: 0 }}>
                  <label className="auth-label">Contraseña o PIN de Autorización *</label>
                  <div className="auth-input-wrapper">
                    <Lock size={16} className="auth-input-icon" />
                    <input
                      type="password"
                      placeholder={isPinLocked ? `Bloqueado por seguridad (${lockRemainingMinutes} min restantes)` : "Tu contraseña de usuario titular"}
                      className="auth-input"
                      value={pinAutorizacion}
                      onChange={(e) => setPinAutorizacion(sanitizeInput(e.target.value))}
                      disabled={isPinLocked}
                      style={{
                        backgroundColor: isPinLocked ? 'var(--bg-elevated)' : undefined,
                        cursor: isPinLocked ? 'not-allowed' : 'text'
                      }}
                      required
                    />
                  </div>
                </div>

                <div style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '14px',
                  padding: '1.1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <KeyRound size={15} color="#0284c7" />
                      Doble Factor (2FA) *
                    </span>
                    <button
                      type="button"
                      onClick={handleRequestOtp}
                      disabled={requestingOtp || isPinLocked}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.4rem 0.75rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        backgroundColor: 'var(--card-bg)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        color: isPinLocked ? 'var(--text-muted)' : '#0284c7',
                        cursor: (requestingOtp || isPinLocked) ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {requestingOtp ? (
                        <>
                          <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
                          <span>Verificando y enviando...</span>
                        </>
                      ) : (
                        <>
                          <Mail size={12} />
                          <span>{otpSent ? 'Reenviar código' : 'Solicitar código'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {otpSent && (
                    <div style={{
                      fontSize: '0.75rem',
                      color: '#0284c7',
                      backgroundColor: 'var(--accent-cyan-bg)',
                      border: '1px solid #bae6fd',
                      borderRadius: '8px',
                      padding: '0.55rem 0.85rem'
                    }}>
                      {otpMessage}
                    </div>
                  )}

                  <input
                    type="text"
                    maxLength={6}
                    placeholder="000000"
                    value={codigoOtp}
                    onChange={(e) => setCodigoOtp(sanitizeDigits(e.target.value).slice(0, 6))}
                    className="auth-input auth-input-plain"
                    style={{
                      textAlign: 'center',
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      letterSpacing: '0.25em'
                    }}
                    disabled={!otpSent || isPinLocked}
                    required
                  />
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '0.25rem' }}>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setError(null); }}
                    disabled={submitting}
                    style={{
                      flex: 1,
                      padding: '0.9rem',
                      backgroundColor: 'var(--pill-bg)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '12px',
                      color: 'var(--text-secondary)',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      cursor: submitting ? 'not-allowed' : 'pointer'
                    }}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    className="auth-btn-primary"
                    disabled={submitting || isPinLocked || !otpSent}
                    style={{
                      flex: 2,
                      padding: '0.9rem',
                      borderRadius: '12px',
                      backgroundColor: '#0284c7',
                      opacity: (submitting || isPinLocked || !otpSent) ? 0.6 : 1,
                      cursor: (submitting || isPinLocked || !otpSent) ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                        <span>Procesando pago...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={16} />
                        <span>Confirmar Operación</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </aside>
        </>
      )}
    </>
  );
};

export default PurchaseModal;
