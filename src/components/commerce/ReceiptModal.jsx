import React from 'react';
import { CheckCircle2, XCircle, Printer, X, ShieldCheck } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../utils';
import { API_ENDPOINTS } from '../../constants';

export const ReceiptModal = ({ receipt, product, onClose }) => {
  if (!receipt) return null;

  const isExitoso = (
    Boolean(receipt?.exitoso) ||
    String(receipt?.estatus || '').toUpperCase() === 'EXITOSA' ||
    String(receipt?.status || '').toUpperCase() === 'SUCCESS' ||
    String(receipt?.status || '').toUpperCase() === 'EXITOSA'
  ) &&
    !String(receipt?.codigo || '').toLowerCase().includes('error') &&
    !String(receipt?.codigo || '').startsWith('sendTx_') &&
    String(receipt?.estatus || '').toUpperCase() !== 'FALLIDA' &&
    String(receipt?.estatus || '').toUpperCase() !== 'ERROR';

  const handlePrint = () => {
    window.print();
  };

  const legendText = receipt.legend || product?.legend;
  const tipoOperacion = (receipt.tipoFront === 2 || product?.tipoFront === 2)
    ? 'Pago de Servicio'
    : 'Recarga Telefónica';
  const cuentaMask = receipt.numeroCuenta
    ? `****${String(receipt.numeroCuenta).slice(-4)}`
    : null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 110,
      padding: '1.25rem'
    }}>
      <div style={{
        maxWidth: '30rem',
        width: '100%',
        maxHeight: '92vh',
        overflowY: 'auto',
        backgroundColor: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        borderRadius: '16px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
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
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer'
            }}
          >
            <X size={20} />
          </button>

          <div style={{
            width: '3.5rem',
            height: '3.5rem',
            backgroundColor: isExitoso ? 'var(--success-bg, rgba(16, 185, 129, 0.12))' : 'var(--danger-bg, rgba(239, 68, 68, 0.12))',
            border: isExitoso ? '2px solid var(--success-text, #10b981)' : '2px solid var(--danger-text, #ef4444)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isExitoso ? 'var(--success-text, #10b981)' : 'var(--danger-text, #ef4444)',
            margin: '0 auto 1rem auto'
          }}>
            {isExitoso ? <CheckCircle2 size={30} /> : <XCircle size={30} />}
          </div>

          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {isExitoso ? 'Operación Confirmada' : 'Operación No Exitosa'}
          </h3>
          <p style={{
            fontSize: '0.8125rem',
            color: isExitoso ? 'var(--success-text, #10b981)' : 'var(--danger-text, #ef4444)',
            fontWeight: 700,
            margin: 0,
            lineHeight: 1.45
          }}>
            {receipt.mensaje || (isExitoso ? 'Transacción procesada exitosamente en GestoPago' : 'No fue posible completar la transacción')}
          </p>
        </div>

        <div style={{ padding: '1.5rem' }}>
          <div style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '1.25rem',
            marginBottom: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            fontSize: '0.8125rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Estatus</span>
              <span style={{
                fontSize: '0.6875rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                backgroundColor: isExitoso ? 'var(--success-bg, rgba(16, 185, 129, 0.12))' : 'var(--danger-bg, rgba(239, 68, 68, 0.12))',
                color: isExitoso ? 'var(--success-text, #10b981)' : 'var(--danger-text, #ef4444)',
                border: isExitoso ? '1px solid var(--success-text, #10b981)' : '1px solid var(--danger-text, #ef4444)'
              }}>
                {isExitoso ? (receipt.estatus || 'EXITOSA') : (receipt.estatus || 'RECHAZADA')}
              </span>
            </div>

            {!isExitoso && receipt.codigo && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Código de Rechazo</span>
                <span style={{ color: 'var(--danger-text, #ef4444)', fontFamily: 'monospace', fontWeight: 700 }}>
                  {receipt.codigo}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Tipo de Operación</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                {tipoOperacion}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Producto / Servicio</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                {product?.idServicio && (
                  <img
                    src={API_ENDPOINTS.GESTO_PAGO.SERVICE_LOGO(product.idServicio)}
                    alt=""
                    style={{ width: '22px', height: '22px', objectFit: 'contain' }}
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                )}
                {receipt.producto || receipt.servicio || product?.producto || product?.nombre || product?.servicio || tipoOperacion}
              </span>
            </div>

            {receipt.upc && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Folio UPC</span>
                <span style={{ color: 'var(--text-primary)', fontFamily: 'monospace', fontWeight: 700 }}>
                  {receipt.upc}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>ID de Transacción</span>
              <span style={{ color: 'var(--text-primary)', fontFamily: 'monospace', fontWeight: 700 }}>
                {receipt.idTxGestoPago || receipt.idTx || receipt.idTransaccion || receipt.referencia || 'N/A'}
              </span>
            </div>

            {(receipt.telefono || (receipt.referencia && receipt.referencia !== receipt.idTxGestoPago)) && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>{receipt.telefono ? 'Teléfono / Destino' : 'Referencia'}</span>
                <span style={{ color: 'var(--text-primary)', fontFamily: 'monospace', fontWeight: 700 }}>
                  {receipt.telefono || receipt.referencia}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>No. Autorización</span>
              <span style={{ color: 'var(--text-primary)', fontFamily: 'monospace', fontWeight: 700 }}>
                {receipt.numAutorizacion || receipt.autorizacion || 'N/A'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Importe</span>
              <span style={{ color: isExitoso ? 'var(--success-text, #10b981)' : 'var(--text-muted)', fontWeight: 800, fontSize: '1rem' }}>
                {formatCurrency(receipt.montoCobrado || receipt.monto || receipt.importe || 0)}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Comisión</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                {formatCurrency(receipt.comision || 0)}
              </span>
            </div>

            {cuentaMask && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Cuenta de Cargo</span>
                <span style={{ color: 'var(--text-primary)', fontFamily: 'monospace', fontWeight: 700 }}>
                  {cuentaMask}
                </span>
              </div>
            )}

            {receipt.saldoNuevo !== undefined && receipt.saldoNuevo !== null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Saldo Disponible</span>
                <span style={{ color: '#0284c7', fontWeight: 800 }}>
                  {formatCurrency(receipt.saldoNuevo)}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Fecha de Operación</span>
              <span style={{ color: 'var(--text-secondary)' }}>
                {formatDateTime(receipt.fechaRegistro || receipt.fecha || receipt.fechaCreacion || new Date())}
              </span>
            </div>
          </div>

          {legendText && (
            <div style={{
              backgroundColor: 'rgba(2, 132, 199, 0.08)',
              borderLeft: '3px solid #0284c7',
              borderRadius: '8px',
              padding: '0.85rem 1rem',
              marginBottom: '1.25rem',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.5
            }}>
              <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '0.2rem' }}>
                Información del proveedor
              </strong>
              <span>{legendText}</span>
            </div>
          )}

          {receipt.pin && isExitoso && (
            <div style={{
              backgroundColor: 'var(--accent-cyan-bg)',
              border: '1px solid #0284c7',
              borderRadius: '10px',
              padding: '1rem',
              marginBottom: '1.25rem',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                PIN / Código Canjeable
              </div>
              <div style={{ fontSize: '1.125rem', fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-primary)', letterSpacing: '0.1em' }}>
                {receipt.pin}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {isExitoso && (
              <button
                type="button"
                onClick={handlePrint}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  backgroundColor: 'var(--pill-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  color: 'var(--text-primary)',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  cursor: 'pointer'
                }}
              >
                <Printer size={16} />
                <span>Imprimir</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: '0.75rem',
                backgroundColor: isExitoso ? '#0284c7' : '#ef4444',
                border: 'none',
                borderRadius: '10px',
                color: '#ffffff',
                fontSize: '0.8125rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {isExitoso ? 'Cerrar Comprobante' : 'Cerrar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;
