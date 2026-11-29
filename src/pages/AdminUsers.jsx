import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, ShieldCheck, ShieldOff, Search, RefreshCw,
  CheckCircle2, XCircle, Loader2, LogOut,
  UserCheck, UserX, CreditCard, Sun, Moon, TrendingUp
} from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks';
import { useTheme } from '../context/ThemeContext';
import { userService } from '../services';
import { formatCurrency } from '../utils';
import { APP_ROUTES } from '../constants';

const getInitials = (client) => {
  const nombre = (client.nombre || '').trim();
  const apellido = (client.apellidoPaterno || '').trim();
  if (nombre && apellido) return `${nombre[0]}${apellido[0]}`.toUpperCase();
  if (nombre) return nombre.slice(0, 2).toUpperCase();
  if (client.correoElectronico) return client.correoElectronico.slice(0, 2).toUpperCase();
  return 'NA';
};

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #0284c7, #0ea5e9)',
  'linear-gradient(135deg, #7c3aed, #a855f7)',
  'linear-gradient(135deg, #059669, #10b981)',
  'linear-gradient(135deg, #d97706, #f59e0b)',
  'linear-gradient(135deg, #dc2626, #f87171)',
  'linear-gradient(135deg, #0891b2, #22d3ee)',
];

const getGradient = (id) => AVATAR_GRADIENTS[(id || 0) % AVATAR_GRADIENTS.length];

export const AdminUsers = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';
  const esAdmin = user?.rol === 'ADMIN' || user?.correoElectronico === 'admin@gestopago.com';

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const fetchClients = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const data = await userService.getAllClients();
      setClients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Error al obtener la lista de clientes.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (esAdmin) fetchClients();
  }, [esAdmin]);

  const handleToggleStatus = async (client) => {
    const isActivoActualmente = client.activo !== false;
    const nuevoEstado = !isActivoActualmente;
    const nombreCompleto = `${client.nombre || ''} ${client.apellidoPaterno || ''}`.trim() || client.correoElectronico;

    try {
      setProcessingId(client.idCliente);
      await userService.toggleClientStatus(client.idCliente, nuevoEstado);
      setClients((prev) =>
        prev.map((c) => {
          if (c.idCliente !== client.idCliente) return c;
          return {
            ...c,
            activo: nuevoEstado,
            cuentas: (c.cuentas || []).map((cuenta) => ({
              ...cuenta,
              estatus: nuevoEstado ? 'ACTIVA' : 'INACTIVA'
            }))
          };
        })
      );
      showToast(
        nuevoEstado ? `Cuenta de "${nombreCompleto}" activada.` : `Cuenta de "${nombreCompleto}" desactivada.`,
        nuevoEstado ? 'success' : 'warning'
      );
    } catch (err) {
      showToast(err?.response?.data?.message || 'Error al actualizar el estado.', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('gestopago_token');
    localStorage.removeItem('gestopago_user');
    window.location.replace('/login');
  };

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const isActivo = c.activo !== false;
      if (statusFilter === 'ACTIVE' && !isActivo) return false;
      if (statusFilter === 'INACTIVE' && isActivo) return false;
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      const nombreCompleto = `${c.nombre || ''} ${c.segundoNombre || ''} ${c.apellidoPaterno || ''} ${c.apellidoMaterno || ''}`.toLowerCase();
      const correo = (c.correoElectronico || '').toLowerCase();
      const cuentaNum = (c.cuentas?.[0]?.numeroCuenta || '').toLowerCase();
      const curp = (c.curp || '').toLowerCase();
      const rfc = (c.rfc || '').toLowerCase();
      return nombreCompleto.includes(term) || correo.includes(term) || cuentaNum.includes(term) || curp.includes(term) || rfc.includes(term);
    });
  }, [clients, statusFilter, searchTerm]);

  const stats = useMemo(() => {
    const total = clients.length;
    const activas = clients.filter((c) => c.activo !== false).length;
    const inactivas = total - activas;
    return { total, activas, inactivas };
  }, [clients]);

  if (!esAdmin) {
    return <Navigate to={APP_ROUTES.DASHBOARD} replace />;
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-base)', display: 'flex', flexDirection: 'column' }}>

      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        backgroundColor: 'var(--header-bg)',
        borderBottom: '1px solid var(--card-border)',
        backdropFilter: 'blur(20px)',
        boxShadow: isLight ? '0 1px 20px -4px rgba(0,0,0,0.08)' : '0 1px 20px -4px rgba(0,0,0,0.4)',
      }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 2rem', height: '72px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div style={{ width: '40px', height: '40px', background: 'linear-gradient(135deg, #0284c7, #0ea5e9)', borderRadius: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 16px -4px rgba(2,132,199,0.45)', flexShrink: 0 }}>
              <ShieldCheck size={22} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                GestoPago
                <span style={{ fontSize: '0.58rem', fontWeight: 800, padding: '0.15rem 0.45rem', borderRadius: '5px', backgroundColor: '#0284c7', color: '#fff', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  ADMIN
                </span>
              </div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Panel de Control
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.35rem 0.85rem', borderRadius: '30px', backgroundColor: isLight ? '#f1f5f9' : '#151d30', border: '1px solid var(--card-border)' }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981', flexShrink: 0 }} />
              <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.correoElectronico || 'admin@gestopago.com'}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              style={{ width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: isLight ? '#f1f5f9' : '#151d30', border: '1px solid var(--card-border)', borderRadius: '9px', cursor: 'pointer' }}
              title={isLight ? 'Modo Oscuro' : 'Modo Claro'}
            >
              {isLight ? <Moon size={16} color="#0284c7" /> : <Sun size={16} color="#fbbf24" />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.9rem', borderRadius: '9px', backgroundColor: 'transparent', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', fontSize: '0.77rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <LogOut size={14} />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div style={{
          position: 'fixed', bottom: '1.5rem', right: '1.5rem', zIndex: 999,
          display: 'flex', alignItems: 'center', gap: '0.6rem',
          padding: '0.8rem 1.15rem', borderRadius: '12px',
          backgroundColor: toast.type === 'success' ? '#10b981' : toast.type === 'warning' ? '#f59e0b' : '#ef4444',
          color: '#fff', fontSize: '0.83rem', fontWeight: 700,
          boxShadow: '0 16px 32px -8px rgba(0,0,0,0.25)',
          animation: 'adminSlideUp 0.3s ease'
        }}>
          {toast.type === 'success' && <CheckCircle2 size={17} />}
          {toast.type === 'warning' && <ShieldOff size={17} />}
          {toast.type === 'error' && <XCircle size={17} />}
          <span>{toast.message}</span>
        </div>
      )}

      <main style={{ flex: 1, maxWidth: '1280px', margin: '0 auto', width: '100%', padding: '2rem', boxSizing: 'border-box' }}>

        <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
              <TrendingUp size={14} color="#0284c7" />
              <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#0284c7' }}>
                Gestión de Cuentas
              </span>
            </div>
            <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
              Usuarios Registrados
            </h1>
            <p style={{ margin: '0.3rem 0 0', fontSize: '0.83rem', color: 'var(--text-muted)' }}>
              Activa o desactiva cuentas de clientes en la plataforma GestoPago.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fetchClients(true)}
            disabled={refreshing || loading}
            style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.6rem 1.1rem', borderRadius: '10px', backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700, cursor: refreshing || loading ? 'not-allowed' : 'pointer', opacity: refreshing || loading ? 0.6 : 1 }}
          >
            <RefreshCw size={14} style={{ animation: refreshing ? 'adminSpin 0.7s linear infinite' : 'none' }} />
            Actualizar
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.75rem' }}>

          <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '14px', padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: isLight ? '#e0f2fe' : 'rgba(2,132,199,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Users size={22} color="#0284c7" />
            </div>
            <div>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Total Usuarios</div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1 }}>{loading ? '—' : stats.total}</div>
            </div>
          </div>

          <div style={{ backgroundColor: 'var(--card-bg)', border: `1px solid ${isLight ? 'rgba(16,185,129,0.25)' : 'rgba(16,185,129,0.18)'}`, borderRadius: '14px', padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: isLight ? '#d1fae5' : 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <UserCheck size={22} color="#10b981" />
            </div>
            <div>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Cuentas Activas</div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#154233ff', lineHeight: 1 }}>{loading ? '—' : stats.activas}</div>
            </div>
            {!loading && stats.total > 0 && (
              <span style={{ marginLeft: 'auto', fontSize: '0.68rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: '20px', backgroundColor: isLight ? '#d1fae5' : 'rgba(16,185,129,0.12)', color: '#10b981' }}>
                {Math.round((stats.activas / stats.total) * 100)}%
              </span>
            )}
          </div>

          <div style={{ backgroundColor: 'var(--card-bg)', border: `1px solid ${isLight ? 'rgba(239,68,68,0.2)' : 'rgba(239,68,68,0.15)'}`, borderRadius: '14px', padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: isLight ? '#fee2e2' : 'rgba(239,68,68,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <UserX size={22} color="#ef4444" />
            </div>
            <div>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Cuentas Inactivas</div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#4f1a1aff', lineHeight: 1 }}>{loading ? '—' : stats.inactivas}</div>
            </div>
            {!loading && stats.total > 0 && stats.inactivas > 0 && (
              <span style={{ marginLeft: 'auto', fontSize: '0.68rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: '20px', backgroundColor: isLight ? '#fee2e2' : 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                {Math.round((stats.inactivas / stats.total) * 100)}%
              </span>
            )}
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '16px', overflow: 'hidden' }}>

          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--card-border)', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1', minWidth: '200px', maxWidth: '340px' }}>
              <Search size={14} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <input
                type="text"
                placeholder="Nombre, correo, cuenta o CURP..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ width: '100%', paddingLeft: '2.2rem', paddingRight: '0.85rem', paddingTop: '0.55rem', paddingBottom: '0.55rem', backgroundColor: 'var(--bg-base)', border: '1px solid var(--card-border)', borderRadius: '9px', fontSize: '0.8rem', color: 'var(--text-primary)', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {[
                { key: 'ALL', label: `Todos (${stats.total})` },
                { key: 'ACTIVE', label: `Activas (${stats.activas})` },
                { key: 'INACTIVE', label: `Inactivas (${stats.inactivas})` }
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', border: statusFilter === f.key ? '1px solid #0284c7' : '1px solid var(--card-border)', backgroundColor: statusFilter === f.key ? '#0284c7' : 'transparent', color: statusFilter === f.key ? '#fff' : 'var(--text-secondary)' }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem', gap: '0.65rem', color: 'var(--text-muted)' }}>
              <Loader2 size={22} style={{ animation: 'adminSpin 1s linear infinite' }} />
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>Cargando clientes...</span>
            </div>
          )}

          {!loading && error && (
            <div style={{ padding: '2.5rem', textAlign: 'center' }}>
              <XCircle size={32} color="#ef4444" style={{ marginBottom: '0.6rem' }} />
              <p style={{ color: '#ef4444', fontWeight: 700, fontSize: '0.88rem' }}>{error}</p>
            </div>
          )}

          {!loading && !error && filteredClients.length === 0 && (
            <div style={{ padding: '4rem', textAlign: 'center' }}>
              <Users size={36} style={{ color: 'var(--text-muted)', marginBottom: '0.75rem', opacity: 0.4 }} />
              <p style={{ color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.88rem' }}>
                {searchTerm ? 'Sin resultados para tu búsqueda.' : 'No hay clientes registrados aún.'}
              </p>
            </div>
          )}

          {!loading && !error && filteredClients.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--card-border)', backgroundColor: isLight ? '#f8fafc' : 'rgba(255,255,255,0.02)' }}>
                    {['Cliente', 'Contacto', 'Cuenta Digital', 'Saldo', 'Estatus', 'Acción'].map((col) => (
                      <th key={col} style={{ padding: '0.75rem 1.25rem', textAlign: 'left', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredClients.map((client, idx) => {
                    const isActivo = client.activo !== false;
                    const cuenta = client.cuentas?.[0];
                    const saldo = cuenta?.saldo ?? null;
                    const isProcessing = processingId === client.idCliente;
                    const nombreCompleto = [client.nombre, client.segundoNombre, client.apellidoPaterno, client.apellidoMaterno].filter(Boolean).join(' ');

                    return (
                      <tr
                        key={client.idCliente ?? idx}
                        style={{ borderBottom: '1px solid var(--card-border)', transition: 'background 0.1s' }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = isLight ? '#f8fafc' : 'rgba(255,255,255,0.02)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <td style={{ padding: '1rem 1.25rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: getGradient(client.idCliente ?? idx), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 900, color: '#fff', flexShrink: 0 }}>
                              {getInitials(client)}
                            </div>
                            <div>
                              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                                {nombreCompleto || 'Sin nombre'}
                              </div>
                              {client.curp && (
                                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: '0.1rem', fontFamily: 'monospace' }}>
                                  {client.curp}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '1rem 1.25rem' }}>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{client.correoElectronico || '—'}</div>
                          {client.telefono && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{client.telefono}</div>}
                        </td>

                        <td style={{ padding: '1rem 1.25rem' }}>
                          {cuenta?.numeroCuenta ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <CreditCard size={12} color="#0284c7" />
                              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                                {cuenta.numeroCuenta}
                              </span>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Sin cuenta</span>
                          )}
                        </td>

                        <td style={{ padding: '1rem 1.25rem' }}>
                          <span style={{ fontSize: '0.86rem', fontWeight: 800, color: saldo !== null ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                            {saldo !== null ? formatCurrency(saldo) : '—'}
                          </span>
                        </td>

                        <td style={{ padding: '1rem 1.25rem' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.28rem 0.65rem', borderRadius: '20px', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', backgroundColor: isActivo ? (isLight ? '#d1fae5' : 'rgba(16,185,129,0.1)') : (isLight ? '#fee2e2' : 'rgba(239,68,68,0.08)'), color: isActivo ? '#10b981' : '#ef4444', border: `1px solid ${isActivo ? (isLight ? 'rgba(16,185,129,0.3)' : 'rgba(16,185,129,0.2)') : (isLight ? 'rgba(239,68,68,0.25)' : 'rgba(239,68,68,0.15)')}` }}>
                            {isActivo ? <CheckCircle2 size={10} /> : <XCircle size={10} />}
                            {isActivo ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>

                        <td style={{ padding: '1rem 1.25rem' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(client)}
                            disabled={isProcessing}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.42rem 0.9rem', borderRadius: '8px', fontSize: '0.76rem', fontWeight: 700, cursor: isProcessing ? 'not-allowed' : 'pointer', opacity: isProcessing ? 0.65 : 1, border: isActivo ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(16,185,129,0.3)', backgroundColor: isActivo ? (isLight ? '#fee2e2' : 'rgba(239,68,68,0.06)') : (isLight ? '#d1fae5' : 'rgba(16,185,129,0.06)'), color: isActivo ? '#ef4444' : '#10b981' }}
                          >
                            {isProcessing
                              ? <Loader2 size={12} style={{ animation: 'adminSpin 0.8s linear infinite' }} />
                              : isActivo ? <ShieldOff size={12} /> : <ShieldCheck size={12} />
                            }
                            {isActivo ? 'Desactivar' : 'Activar'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && filteredClients.length > 0 && (
            <div style={{ padding: '0.85rem 1.5rem', borderTop: '1px solid var(--card-border)', backgroundColor: isLight ? '#f8fafc' : 'rgba(255,255,255,0.01)' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {filteredClients.length} de {clients.length} clientes
                {statusFilter !== 'ALL' && ` · Filtro: ${statusFilter === 'ACTIVE' ? 'Activas' : 'Inactivas'}`}
              </span>
            </div>
          )}
        </div>
      </main>

      <style>{`
        @keyframes adminSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes adminSlideUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default AdminUsers;
