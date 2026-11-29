import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, CheckCircle2, AlertTriangle, RefreshCw, ArrowRight, X, Receipt } from 'lucide-react';
import { getInterruptedTransaction, saveInterruptedTransaction, clearInterruptedTransaction, formatCurrency } from '../../utils';
import { commerceService, userService } from '../../services';
import { useAuth } from '../../hooks';

export const PendingTransactionModal = ({ onRetry, onShowReceipt, onBalanceUpdate }) => {
  const { user, updateUserData } = useAuth();
  const [pendingTx, setPendingTx] = useState(null);
  const [modalState, setModalState] = useState(null);
  const [verifiedItem, setVerifiedItem] = useState(null);

  const checkPending = async () => {
    const tx = getInterruptedTransaction();
    if (!tx || !tx.product) {
      setPendingTx(null);
      setModalState(null);
      return;
    }

    setPendingTx(tx);
    setModalState('verifying');

    try {
      const history = await commerceService.getHistory();
      const txTimestamp = tx.savedAt || tx.timestamp || Date.now();
      const targetMonto = Number(tx.formData?.monto || tx.product?.monto || 0);
      const targetPhone = tx.formData?.telefono;
      const targetRef = tx.formData?.referencia;

      const found = (Array.isArray(history) ? history : []).find((item) => {
        const itemMonto = Number(item.monto || 0);
        const matchesMonto = Math.abs(itemMonto - targetMonto) < 0.01;
        const matchesProduct = item.idProducto === tx.product?.idProducto || item.idServicio === tx.product?.idServicio;
        const matchesTarget = (targetPhone && item.telefono === targetPhone) || (targetRef && item.referencia === targetRef);

        let isRecent = false;
        if (item.fechaRegistro || item.fecha) {
          const itemTime = new Date(item.fechaRegistro || item.fecha).getTime();
          if (!isNaN(itemTime)) {
            isRecent = itemTime >= (txTimestamp - 60000) && itemTime <= (txTimestamp + 30 * 60 * 1000);
          }
        }

        return matchesMonto && (matchesProduct || matchesTarget) && isRecent;
      });

      if (found) {
        setVerifiedItem(found);
        setModalState('completed');
        clearInterruptedTransaction();
        window.dispatchEvent(new CustomEvent('gestopago_draft_saved'));
        if (user?.numeroCuenta) {
          try {
            const acc = await userService.getAccountBalance(user.numeroCuenta);
            if (acc?.saldo !== undefined && acc?.saldo !== null) {
              updateUserData({ saldo: acc.saldo });
              if (onBalanceUpdate) onBalanceUpdate(acc.saldo);
            }
          } catch {}
        }
      } else {
        if (tx.userSavedForLater) {
          setModalState(null);
          return;
        }
        setModalState('unprocessed');
      }
    } catch {
      if (tx.userSavedForLater) {
        setModalState(null);
        return;
      }
      setModalState('unprocessed');
    }
  };

  useEffect(() => {
    const existing = getInterruptedTransaction();
    if (existing) {
      if (navigator.onLine) {
        checkPending();
      } else {
        setPendingTx(existing);
        setModalState('offline_waiting');
      }
    }

    const handleOnline = () => {
      const tx = getInterruptedTransaction();
      if (tx) {
        checkPending();
      }
    };

    const handleInterrupted = () => {
      const tx = getInterruptedTransaction();
      if (tx) {
        setPendingTx(tx);
        setModalState('unprocessed');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('gestopago_tx_network_drop', handleInterrupted);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('gestopago_tx_network_drop', handleInterrupted);
    };
  }, []);

  const handleSaveForLater = () => {
    const tx = getInterruptedTransaction();
    if (tx) {
      saveInterruptedTransaction({
        ...tx,
        userSavedForLater: true
      });
    }
    setModalState(null);
    window.dispatchEvent(new CustomEvent('gestopago_draft_saved'));
  };

  const handleDismiss = () => {
    clearInterruptedTransaction();
    setPendingTx(null);
    setModalState(null);
    setVerifiedItem(null);
  };

  const handleRetryClick = () => {
    if (!pendingTx) return;
    const tx = { ...pendingTx };
    handleDismiss();
    if (onRetry) {
      onRetry(tx.product, tx.formData);
    }
  };

  const handleViewReceiptClick = () => {
    if (!verifiedItem || !pendingTx) return;
    const receiptData = {
      ...verifiedItem,
      exitoso: true,
      mensaje: 'Transacción confirmada en el servidor'
    };
    const prod = pendingTx.product;
    handleDismiss();
    if (onShowReceipt) {
      onShowReceipt(receiptData, prod);
    }
  };

  if (!modalState || !pendingTx) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 200,
      padding: '1.25rem',
      animation: 'pendingFadeIn 0.25s ease'
    }}>
      <div style={{
        backgroundColor: 'var(--card-bg, #18181b)',
        border: '1px solid var(--border-color, #27272a)',
        borderRadius: '20px',
        maxWidth: '460px',
        width: '100%',
        padding: '1.75rem',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        position: 'relative'
      }}>
        {modalState === 'verifying' && (
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <div style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              backgroundColor: 'rgba(2, 132, 199, 0.12)',
              color: '#0284c7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem auto'
            }}>
              <RefreshCw size={26} style={{ animation: 'spin 1s linear infinite' }} />
            </div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>
              Reconexión detectada
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
              Verificando de manera segura con el servidor si tu transacción fue completada antes de la pérdida de señal...
            </p>
          </div>
        )}

        {modalState === 'completed' && (
          <div>
            <div style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              backgroundColor: 'rgba(34, 197, 94, 0.12)',
              color: '#22c55e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem auto'
            }}>
              <CheckCircle2 size={30} />
            </div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'center', margin: '0 0 0.5rem 0' }}>
              ¡Tu operación fue completada!
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.5, marginBottom: '1.25rem' }}>
              Confirmamos con el servidor que tu cargo de <strong>{formatCurrency(pendingTx.formData?.monto || pendingTx.product?.monto)}</strong> para <strong>{pendingTx.product?.concepto || 'el servicio'}</strong> se ejecutó exitosamente antes de la desconexión.
            </p>

            <div style={{
              backgroundColor: 'var(--bg-elevated, #27272a)',
              borderRadius: '12px',
              padding: '1rem',
              marginBottom: '1.5rem',
              fontSize: '0.8125rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Producto:</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{pendingTx.product?.concepto}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Destino:</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{pendingTx.formData?.telefono || pendingTx.formData?.referencia || 'N/A'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Monto cobrado:</span>
                <span style={{ fontWeight: 700, color: '#22c55e' }}>{formatCurrency(pendingTx.formData?.monto || pendingTx.product?.monto)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={handleViewReceiptClick}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer'
                }}
              >
                <Receipt size={16} />
                <span>Ver Comprobante</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                style={{
                  padding: '0.75rem 1.25rem',
                  backgroundColor: 'transparent',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  cursor: 'pointer'
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
        )}

        {modalState === 'unprocessed' && (
          <div>
            <div style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              backgroundColor: 'rgba(234, 179, 8, 0.12)',
              color: '#eab308',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem auto'
            }}>
              <AlertTriangle size={28} />
            </div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'center', margin: '0 0 0.5rem 0' }}>
              Operación no completada
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.5, marginBottom: '1.25rem' }}>
              Se interrumpió la conexión durante la transacción. Confirmamos con el banco que <strong>NO se realizó ningún cobro</strong> a tu cuenta. Tu dinero está seguro e intacto.
            </p>

            <div style={{
              backgroundColor: 'var(--bg-elevated, #27272a)',
              borderRadius: '12px',
              padding: '1rem',
              marginBottom: '1.5rem',
              fontSize: '0.8125rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Operación pendiente:</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{pendingTx.product?.concepto}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Destino:</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{pendingTx.formData?.telefono || pendingTx.formData?.referencia || 'N/A'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Importe:</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{formatCurrency(pendingTx.formData?.monto || pendingTx.product?.monto)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={handleRetryClick}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer'
                }}
              >
                <span>Reintentar Operación Ahora</span>
                <ArrowRight size={16} />
              </button>
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={handleSaveForLater}
                  style={{
                    flex: 1,
                    padding: '0.65rem',
                    backgroundColor: 'var(--bg-elevated, #27272a)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                    cursor: 'pointer'
                  }}
                >
                  Guardar para después
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  style={{
                    padding: '0.65rem 1rem',
                    backgroundColor: 'transparent',
                    color: '#ef4444',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '10px',
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                    cursor: 'pointer'
                  }}
                >
                  Descartar
                </button>
              </div>
            </div>
          </div>
        )}

        {modalState === 'offline_waiting' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem auto'
            }}>
              <WifiOff size={28} />
            </div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>
              Sin conexión a Internet
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
              Tu transacción de {pendingTx.product?.concepto} ({formatCurrency(pendingTx.formData?.monto || pendingTx.product?.monto)}) se pausó de forma segura. En cuanto se restablezca la conexión, verificaremos el estado con el servidor.
            </p>
            <button
              type="button"
              onClick={handleDismiss}
              style={{
                padding: '0.65rem 1.25rem',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.8125rem',
                cursor: 'pointer'
              }}
            >
              Entendido
            </button>
          </div>
        )}
      </div>
      <style>{`
        @keyframes pendingFadeIn {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
};

export default PendingTransactionModal;
