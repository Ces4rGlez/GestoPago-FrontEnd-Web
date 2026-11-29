import React, { useState, useEffect } from 'react';
import { RefreshCw, Receipt, AlertCircle, ArrowUpRight } from 'lucide-react';
import { commerceService } from '../../services';
import { formatCurrency, formatDateTime } from '../../utils';

export const History = ({ onViewReceipt }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await commerceService.getHistory();
      setHistory(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'No fue posible cargar el historial de transacciones.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  return (
    <div>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1.5rem'
      }}>
        <div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            Historial de Compras y Pagos
          </h3>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0 0' }}>
            Registro inmutable de transacciones procesadas en GestoPago (exitosas y rechazadas)
          </p>
        </div>

        <button
          type="button"
          onClick={fetchHistory}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
            padding: '0.5rem 1rem',
            backgroundColor: 'var(--pill-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            color: 'var(--text-primary)',
            fontSize: '0.75rem',
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          <span>Actualizar</span>
        </button>
      </div>

      {loading && (
        <div style={{ padding: '4rem 0', textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', marginBottom: '0.75rem' }} />
          <p style={{ fontSize: '0.875rem' }}>Consultando historial seguro...</p>
        </div>
      )}

      {error && !loading && (
        <div style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid #ef4444',
          borderRadius: '12px',
          padding: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#ef4444',
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <AlertCircle size={20} />
            <span style={{ fontSize: '0.875rem' }}>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchHistory}
            style={{
              padding: '0.45rem 0.85rem',
              backgroundColor: 'var(--card-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              color: 'var(--text-primary)',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && history.length === 0 && (
        <div style={{
          padding: '4rem 2rem',
          textAlign: 'center',
          backgroundColor: 'var(--card-bg)',
          border: '1px solid var(--card-border)',
          borderRadius: '16px',
          color: 'var(--text-muted)'
        }}>
          <Receipt size={32} style={{ margin: '0 auto 1rem auto', color: 'var(--text-muted)' }} />
          <p style={{ fontSize: '1rem', color: 'var(--text-primary)', fontWeight: 700, marginBottom: '0.25rem' }}>
            No existen compras registradas
          </p>
          <p style={{ fontSize: '0.8125rem' }}>
            Las transacciones exitosas realizadas en la plataforma aparecerán aquí.
          </p>
        </div>
      )}

      {!loading && !error && history.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table className="commerce-table">
            <thead>
              <tr>
                <th>Fecha y Hora</th>
                <th>Concepto / Tipo</th>
                <th>Referencia / Teléfono</th>
                <th>Folio GestoPago</th>
                <th>No. Autorización</th>
                <th>Estado</th>
                <th>Importe</th>
                <th style={{ textAlign: 'right' }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {history.map((tx, idx) => {
                const isRecarga = tx.tipoFront === 1;
                const folio = tx.idTxGestoPago || tx.idTx || tx.referencia || 'N/A';
                const detalleRef = isRecarga ? (tx.telefono || 'Línea Celular') : (tx.referencia || 'Recibo / Contrato');

                return (
                  <tr key={tx.idTransaccion || folio || idx}>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                      {formatDateTime(tx.fechaRegistro || tx.fecha || tx.fechaCreacion)}
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                      {isRecarga ? 'Recarga Telefónica' : 'Pago de Servicio'}
                    </td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>
                      {detalleRef}
                    </td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                      {folio}
                    </td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                      {tx.numAutorizacion || tx.autorizacion || 'N/A'}
                    </td>
                    <td>
                      <span className={tx.estatus === 'EXITOSA' ? 'status-badge-success' : 'status-badge-danger'}>
                        {tx.estatus || 'EXITOSA'}
                      </span>
                      {tx.mensajeRespuesta && tx.estatus !== 'EXITOSA' && (
                        <div style={{ fontSize: '0.6875rem', color: '#ef4444', marginTop: '0.2rem', maxWidth: '180px' }}>
                          {tx.mensajeRespuesta}
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 800, color: '#10b981', whiteSpace: 'nowrap' }}>
                      {formatCurrency(tx.monto || tx.importe || 0)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => onViewReceipt(tx)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.375rem',
                          padding: '0.4rem 0.75rem',
                          backgroundColor: 'var(--pill-bg)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '6px',
                          color: '#0284c7',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <span>Ver Recibo</span>
                        <ArrowUpRight size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default History;
