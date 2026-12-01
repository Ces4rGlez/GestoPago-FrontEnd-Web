import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, User, Wallet, Lock, Server, CheckCircle2,
  ArrowLeft, Copy, Check, Edit3, KeyRound, Home, Phone,
  Briefcase, AlertCircle, Loader2, Save, FileText, BadgeCheck,
  Building2, Globe, Mail, DollarSign, LogOut, Smartphone, QrCode
} from 'lucide-react';
import { Navbar } from '../components';
import { useAuth } from '../hooks';
import { userService, authService } from '../services';
import { APP_ROUTES } from '../constants';
import { formatCurrency, formatAccountNumber, getInitials, validatePassword, sanitizeInput, sanitizeDigits } from '../utils';
import '../assets/styles/Dashboard.css';
import '../assets/styles/Profile.css';

export const Profile = () => {
  const { user, updateUserData, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('view');
  const [copied, setCopied] = useState(false);

  const [clientProfile, setClientProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [errorProfile, setErrorProfile] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [editFormData, setEditFormData] = useState({
    telefonoMovil: '',
    telefonoAlternativo: '',
    calle: '',
    numeroExterior: '',
    numeroInterior: '',
    colonia: '',
    municipio: '',
    estado: '',
    codigoPostal: '',
    ocupacion: '',
    empresa: '',
    ingresoMensual: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdFormData, setPwdFormData] = useState({
    passwordActual: '',
    passwordNueva: '',
    confirmarPassword: ''
  });
  const [savingPwd, setSavingPwd] = useState(false);
  const [totpData, setTotpData] = useState(null);
  const [loadingTotp, setLoadingTotp] = useState(false);
  const [showTotpQr, setShowTotpQr] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const pwdAnalysis = validatePassword(pwdFormData.passwordNueva);

  const handleLoadTotp = async () => {
    const next = !showTotpQr;
    setShowTotpQr(next);
    const email = user?.correoElectronico || user?.correo;
    if (next && !totpData && email) {
      setLoadingTotp(true);
      try {
        const data = await authService.getTotpSetup(email);
        setTotpData(data);
      } catch (err) {
        setErrorProfile('No se pudo cargar la clave de Google Authenticator');
      } finally {
        setLoadingTotp(false);
      }
    }
  };

  const handleCopySecret = () => {
    if (totpData?.secret) {
      navigator.clipboard.writeText(totpData.secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2500);
    }
  };

  const fetchProfileData = async () => {
    if (!user?.correoElectronico && !user?.correo) return;
    try {
      setLoadingProfile(true);
      setErrorProfile(null);
      const email = user?.correoElectronico || user?.correo;
      const data = await userService.getClientProfile(email);
      if (data) {
        setClientProfile(data);
        setEditFormData({
          telefonoMovil: data.telefonoMovil || '',
          telefonoAlternativo: data.telefonoAlternativo || '',
          calle: data.domicilio?.calle || '',
          numeroExterior: data.domicilio?.numeroExterior || '',
          numeroInterior: data.domicilio?.numeroInterior || '',
          colonia: data.domicilio?.colonia || '',
          municipio: data.domicilio?.municipio || '',
          estado: data.domicilio?.estado || '',
          codigoPostal: data.domicilio?.codigoPostal || '',
          ocupacion: data.ocupacion || '',
          empresa: data.empresa || '',
          ingresoMensual: data.ingresoMensual ? String(data.ingresoMensual) : ''
        });
      }
    } catch {
      setErrorProfile('No fue posible consultar el detalle del expediente en el servidor.');
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate(APP_ROUTES.LOGIN);
  };

  const handleCopyAccount = () => {
    if (user?.numeroCuenta) {
      navigator.clipboard.writeText(user.numeroCuenta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    let clean = value;
    if (name === 'telefonoMovil' || name === 'telefonoAlternativo') {
      clean = sanitizeDigits(value).slice(0, 10);
    } else if (name === 'codigoPostal') {
      clean = sanitizeDigits(value).slice(0, 5);
    } else if (name === 'ingresoMensual') {
      clean = value.replace(/[^0-9.]/g, '');
    } else {
      clean = sanitizeInput(value);
    }
    setEditFormData((prev) => ({ ...prev, [name]: clean }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorProfile(null);

    if (editFormData.telefonoMovil && editFormData.telefonoMovil.length !== 10) {
      setErrorProfile('El teléfono móvil debe contener exactamente 10 dígitos.');
      return;
    }

    if (editFormData.codigoPostal && editFormData.codigoPostal.length !== 5) {
      setErrorProfile('El código postal debe contener exactamente 5 dígitos.');
      return;
    }

    try {
      setSavingProfile(true);
      const payload = {
        idCliente: clientProfile?.idCliente,
        nombre: clientProfile?.nombre,
        correoElectronico: user?.correoElectronico || user?.correo,
        telefonoMovil: editFormData.telefonoMovil || undefined,
        telefonoAlternativo: editFormData.telefonoAlternativo || undefined,
        calle: editFormData.calle || undefined,
        numeroExterior: editFormData.numeroExterior || undefined,
        numeroInterior: editFormData.numeroInterior || undefined,
        colonia: editFormData.colonia || undefined,
        municipio: editFormData.municipio || undefined,
        estado: editFormData.estado || undefined,
        codigoPostal: editFormData.codigoPostal || undefined,
        ocupacion: editFormData.ocupacion || undefined,
        empresa: editFormData.empresa || undefined,
        ingresoMensual: editFormData.ingresoMensual ? parseFloat(editFormData.ingresoMensual) : undefined
      };

      const updated = await userService.updateClientProfile(payload);
      setSuccessMsg('Expediente actualizado exitosamente en el servidor.');
      if (updated) {
        setClientProfile(updated);
      } else {
        await fetchProfileData();
      }
      setActiveTab('view');
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Error al actualizar el expediente de cliente.';
      setErrorProfile(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorProfile(null);

    if (!pwdFormData.passwordActual) {
      setErrorProfile('Debe ingresar su contraseña actual.');
      return;
    }

    if (!pwdAnalysis.isValid) {
      setErrorProfile('La nueva contraseña debe tener mínimo 8 caracteres, mayúscula, minúscula, número y símbolo.');
      return;
    }

    if (pwdFormData.passwordNueva !== pwdFormData.confirmarPassword) {
      setErrorProfile('La confirmación de la contraseña no coincide.');
      return;
    }

    const idUsuario = clientProfile?.usuario?.idUsuario || user?.idUsuario;
    if (!idUsuario) {
      setErrorProfile('No se localizó el identificador del usuario para procesar el cambio.');
      return;
    }

    try {
      setSavingPwd(true);
      await userService.changePassword(idUsuario, pwdFormData.passwordActual, pwdFormData.passwordNueva);
      setSuccessMsg('Contraseña actualizada exitosamente en el servidor.');
      setPwdFormData({ passwordActual: '', passwordNueva: '', confirmarPassword: '' });
      setActiveTab('view');
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Error al actualizar la contraseña.';
      setErrorProfile(msg);
    } finally {
      setSavingPwd(false);
    }
  };

  const displayName = clientProfile
    ? `${clientProfile.nombre || ''} ${clientProfile.apellidoPaterno || ''}`.trim()
    : user?.nombreCompleto || user?.nombre || 'Titular de Cuenta';
  const displayEmail = user?.correoElectronico || user?.correo || 'correo@registrado.com';
  const initials = getInitials(displayName);

  return (
    <div className="dashboard-layout">
      <Navbar />

      <main style={{
        maxWidth: '1360px',
        width: '100%',
        margin: '0 auto',
        padding: '2.5rem 1.5rem',
        boxSizing: 'border-box'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '2rem'
        }}>
          <Link
            to={APP_ROUTES.DASHBOARD}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'var(--text-secondary)',
              fontSize: '0.8125rem',
              textDecoration: 'none',
              fontWeight: 700
            }}
          >
            <ArrowLeft size={16} />
            <span>Volver al Comercio</span>
          </Link>
        </div>

        {successMsg && (
          <div style={{
            backgroundColor: '#eaf3ed',
            border: '1px solid #c8e0d1',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            color: '#133a29',
            fontSize: '0.8125rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            marginBottom: '1.5rem'
          }}>
            <CheckCircle2 size={18} />
            <span>{successMsg}</span>
          </div>
        )}

        {errorProfile && (
          <div style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid #ef4444',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            color: '#ef4444',
            fontSize: '0.8125rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            marginBottom: '1.5rem'
          }}>
            <AlertCircle size={18} />
            <span>{errorProfile}</span>
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: '340px 1fr',
          gap: '2rem',
          alignItems: 'start'
        }}>
          <aside style={{
            position: 'sticky',
            top: '84px',
            backgroundColor: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            borderRadius: '16px',
            padding: '1.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            boxShadow: '0 4px 20px -5px rgba(0,0,0,0.04)'
          }}>
            <div>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-elevated)',
                border: '2px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
                fontWeight: 800,
                color: '#0284c7',
                marginBottom: '1rem'
              }}>
                {initials}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  {displayName}
                </h2>
                <span style={{
                  fontSize: '0.625rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  backgroundColor: '#eaf3ed',
                  color: '#133a29',
                  border: '1px solid #c8e0d1',
                  padding: '0.15rem 0.45rem',
                  borderRadius: '4px'
                }}>
                  VERIFICADO
                </span>
              </div>

              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0 }}>
                {displayEmail}
              </p>
            </div>

            <div style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '1rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  <Wallet size={13} color="#0284c7" />
                  <span>CUENTA DIGITAL</span>
                </div>
                <div style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                  {formatAccountNumber(user?.numeroCuenta)}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyAccount}
                style={{
                  backgroundColor: 'var(--card-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  padding: '0.45rem 0.75rem',
                  color: copied ? 'var(--success-text)' : 'var(--text-secondary)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  cursor: 'pointer'
                }}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>

            <div style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '1rem 1.25rem'
            }}>
              <div style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Saldo Disponible
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--success-text)' }}>
                {formatCurrency(user?.saldo || 0)}
              </div>
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.375rem',
              borderTop: '1px solid var(--border-color)',
              paddingTop: '1.25rem'
            }}>
              <button
                type="button"
                onClick={() => { setActiveTab('view'); setSuccessMsg(null); setErrorProfile(null); }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  borderRadius: '10px',
                  border: activeTab === 'view' ? '1px solid #0284c7' : '1px solid transparent',
                  backgroundColor: activeTab === 'view' ? 'var(--pill-bg)' : 'transparent',
                  color: activeTab === 'view' ? '#0284c7' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <FileText size={16} />
                <span>Expediente Digital</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('edit'); setSuccessMsg(null); setErrorProfile(null); }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  borderRadius: '10px',
                  border: activeTab === 'edit' ? '1px solid #0284c7' : '1px solid transparent',
                  backgroundColor: activeTab === 'edit' ? 'var(--pill-bg)' : 'transparent',
                  color: activeTab === 'edit' ? '#0284c7' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <Edit3 size={16} />
                <span>Editar Datos</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('security'); setSuccessMsg(null); setErrorProfile(null); }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  borderRadius: '10px',
                  border: activeTab === 'security' ? '1px solid #0284c7' : '1px solid transparent',
                  backgroundColor: activeTab === 'security' ? 'var(--pill-bg)' : 'transparent',
                  color: activeTab === 'security' ? '#0284c7' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <KeyRound size={16} />
                <span>Seguridad de Acceso</span>
              </button>
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              borderTop: '1px solid var(--border-color)',
              paddingTop: '1rem',
              fontSize: '0.6875rem',
              color: 'var(--text-muted)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Server size={14} color="#0284c7" />
                <span>Sesión Redis Singleton Activa</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Lock size={14} color="#10b981" />
                <span>2FA Habilitado por Correo SMTP</span>
              </div>
            </div>

            <div style={{
              borderTop: '1px solid var(--border-color)',
              paddingTop: '1rem',
              marginTop: '1rem'
            }}>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'var(--danger-bg)',
                  border: '1px solid var(--danger-border)',
                  color: 'var(--danger-text)',
                  borderRadius: '10px',
                  fontSize: '0.8125rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <LogOut size={16} />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </aside>

          <section style={{ minWidth: 0 }}>
            {activeTab === 'view' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{
                  backgroundColor: 'var(--card-bg)',
                  border: '1px solid var(--card-border)',
                  borderRadius: '16px',
                  padding: '1.75rem',
                  boxShadow: '0 4px 20px -5px rgba(0,0,0,0.04)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                    <BadgeCheck size={16} color="#0284c7" />
                    <h3 style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Identificación Oficial (SAT & RENAPO)
                    </h3>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>CURP Oficial</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                        {clientProfile?.curp || 'No disponible'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>RFC Contribuyente</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                        {clientProfile?.rfc || 'No disponible'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Nacionalidad</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {clientProfile?.nacionalidad || 'MEX'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Estado Civil</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {clientProfile?.estadoCivil || 'SOLTERO'}
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{
                  backgroundColor: 'var(--card-bg)',
                  border: '1px solid var(--card-border)',
                  borderRadius: '16px',
                  padding: '1.75rem',
                  boxShadow: '0 4px 20px -5px rgba(0,0,0,0.04)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                    <Home size={16} color="#0284c7" />
                    <h3 style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Domicilio Particular
                    </h3>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Calle y Número</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {clientProfile?.domicilio
                          ? `${clientProfile.domicilio.calle} #${clientProfile.domicilio.numeroExterior} ${clientProfile.domicilio.numeroInterior ? 'Int. ' + clientProfile.domicilio.numeroInterior : ''}`
                          : 'No registrado'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Colonia</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {clientProfile?.domicilio?.colonia || 'No registrado'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Municipio / Alcaldía</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {clientProfile?.domicilio?.municipio || 'No registrado'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Estado & Código Postal</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {clientProfile?.domicilio?.estado || ''} {clientProfile?.domicilio?.codigoPostal ? `(CP: ${clientProfile.domicilio.codigoPostal})` : ''}
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{
                  backgroundColor: 'var(--card-bg)',
                  border: '1px solid var(--card-border)',
                  borderRadius: '16px',
                  padding: '1.75rem',
                  boxShadow: '0 4px 20px -5px rgba(0,0,0,0.04)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                    <Briefcase size={16} color="#0284c7" />
                    <h3 style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Información Laboral
                    </h3>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Ocupación</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {clientProfile?.ocupacion || 'No registrada'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Empresa / Empleador</div>
                      <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {clientProfile?.empresa || 'No registrada'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.25rem' }}>Ingreso Mensual</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--success-text)' }}>
                        {clientProfile?.ingresoMensual ? formatCurrency(clientProfile.ingresoMensual) : 'No especificado'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'edit' && (
              <div style={{
                backgroundColor: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                borderRadius: '16px',
                padding: '2rem',
                boxShadow: '0 4px 20px -5px rgba(0,0,0,0.04)'
              }}>
                <div style={{ marginBottom: '1.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                    Actualización de Expediente
                  </h3>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    Modificación de datos de contacto, domicilio fiscal e información laboral
                  </p>
                </div>

                <form onSubmit={handleSaveProfile}>
                  <div style={{ marginBottom: '1.75rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Phone size={14} />
                      <span>Contacto Telefónico</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                      <div>
                        <label className="auth-label">Teléfono Celular (10 Dígitos)</label>
                        <input
                          type="tel"
                          name="telefonoMovil"
                          maxLength={10}
                          className="auth-input auth-input-plain"
                          placeholder="4181103104"
                          value={editFormData.telefonoMovil}
                          onChange={handleEditChange}
                        />
                      </div>

                      <div>
                        <label className="auth-label">Teléfono Alternativo / Fijo</label>
                        <input
                          type="tel"
                          name="telefonoAlternativo"
                          maxLength={10}
                          className="auth-input auth-input-plain"
                          placeholder="8441234567"
                          value={editFormData.telefonoAlternativo}
                          onChange={handleEditChange}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.75rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Home size={14} />
                      <span>Domicilio Registrado</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                      <div style={{ gridColumn: 'span 2' }}>
                        <label className="auth-label">Calle / Dirección</label>
                        <input
                          type="text"
                          name="calle"
                          className="auth-input auth-input-plain"
                          placeholder="Av. Insurgentes Sur"
                          value={editFormData.calle}
                          onChange={handleEditChange}
                        />
                      </div>

                      <div>
                        <label className="auth-label">Número Exterior</label>
                        <input
                          type="text"
                          name="numeroExterior"
                          className="auth-input auth-input-plain"
                          placeholder="123"
                          value={editFormData.numeroExterior}
                          onChange={handleEditChange}
                        />
                      </div>

                      <div>
                        <label className="auth-label">Número Interior</label>
                        <input
                          type="text"
                          name="numeroInterior"
                          className="auth-input auth-input-plain"
                          placeholder="Piso 4"
                          value={editFormData.numeroInterior}
                          onChange={handleEditChange}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                      <div>
                        <label className="auth-label">Colonia</label>
                        <input
                          type="text"
                          name="colonia"
                          className="auth-input auth-input-plain"
                          placeholder="Juárez"
                          value={editFormData.colonia}
                          onChange={handleEditChange}
                        />
                      </div>

                      <div>
                        <label className="auth-label">Municipio / Alcaldía</label>
                        <input
                          type="text"
                          name="municipio"
                          className="auth-input auth-input-plain"
                          placeholder="Cuauhtémoc"
                          value={editFormData.municipio}
                          onChange={handleEditChange}
                        />
                      </div>

                      <div>
                        <label className="auth-label">Estado</label>
                        <input
                          type="text"
                          name="estado"
                          className="auth-input auth-input-plain"
                          placeholder="Ciudad de México"
                          value={editFormData.estado}
                          onChange={handleEditChange}
                        />
                      </div>

                      <div>
                        <label className="auth-label">Código Postal</label>
                        <input
                          type="text"
                          name="codigoPostal"
                          maxLength={5}
                          className="auth-input auth-input-plain"
                          placeholder="06600"
                          value={editFormData.codigoPostal}
                          onChange={handleEditChange}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ marginBottom: '2rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Briefcase size={14} />
                      <span>Información Laboral</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                      <div>
                        <label className="auth-label">Ocupación / Cargo</label>
                        <input
                          type="text"
                          name="ocupacion"
                          className="auth-input auth-input-plain"
                          placeholder="Consultor TI"
                          value={editFormData.ocupacion}
                          onChange={handleEditChange}
                        />
                      </div>

                      <div>
                        <label className="auth-label">Empresa / Empleador</label>
                        <input
                          type="text"
                          name="empresa"
                          className="auth-input auth-input-plain"
                          placeholder="GestoPago Tech"
                          value={editFormData.empresa}
                          onChange={handleEditChange}
                        />
                      </div>

                      <div>
                        <label className="auth-label">Ingreso Mensual (MXN)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          name="ingresoMensual"
                          className="auth-input auth-input-plain"
                          placeholder="25000.00"
                          value={editFormData.ingresoMensual}
                          onChange={handleEditChange}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="auth-btn-primary"
                    disabled={savingProfile}
                    style={{ width: 'auto', minWidth: '220px' }}
                  >
                    {savingProfile ? (
                      <>
                        <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                        <span>Guardando cambios...</span>
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        <span>Guardar Expediente</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'security' && (
              <>
              <div style={{
                backgroundColor: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                borderRadius: '16px',
                padding: '2rem',
                maxWidth: '620px',
                boxShadow: '0 4px 20px -5px rgba(0,0,0,0.04)'
              }}>
                <div style={{ marginBottom: '1.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                    Actualización de Contraseña
                  </h3>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    Protege tu acceso con credenciales seguras conforme a la política bancaria
                  </p>
                </div>

                <form onSubmit={handleSavePassword}>
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label className="auth-label">Contraseña Actual *</label>
                    <input
                      type="password"
                      placeholder="Contraseña actual"
                      className="auth-input auth-input-plain"
                      value={pwdFormData.passwordActual}
                      onChange={(e) => setPwdFormData((prev) => ({ ...prev, passwordActual: e.target.value }))}
                      required
                    />
                  </div>

                  <div style={{ marginBottom: '1.25rem' }}>
                    <label className="auth-label">Nueva Contraseña *</label>
                    <input
                      type="password"
                      placeholder="Mínimo 8 caracteres, mayúscula, número y símbolo"
                      className="auth-input auth-input-plain"
                      value={pwdFormData.passwordNueva}
                      onChange={(e) => setPwdFormData((prev) => ({ ...prev, passwordNueva: e.target.value }))}
                      required
                    />

                    {pwdFormData.passwordNueva && (
                      <div style={{ marginTop: '0.625rem', display: 'flex', gap: '0.35rem' }}>
                        <div style={{ height: '4px', flex: 1, borderRadius: '2px', backgroundColor: pwdAnalysis.hasMinLength ? 'var(--success-text)' : 'var(--border-color)' }} />
                        <div style={{ height: '4px', flex: 1, borderRadius: '2px', backgroundColor: pwdAnalysis.hasUpperCase ? 'var(--success-text)' : 'var(--border-color)' }} />
                        <div style={{ height: '4px', flex: 1, borderRadius: '2px', backgroundColor: pwdAnalysis.hasNumber ? 'var(--success-text)' : 'var(--border-color)' }} />
                        <div style={{ height: '4px', flex: 1, borderRadius: '2px', backgroundColor: pwdAnalysis.hasSpecialChar ? 'var(--success-text)' : 'var(--border-color)' }} />
                      </div>
                    )}
                  </div>

                  <div style={{ marginBottom: '1.75rem' }}>
                    <label className="auth-label">Confirmar Nueva Contraseña *</label>
                    <input
                      type="password"
                      placeholder="Repita la nueva contraseña"
                      className="auth-input auth-input-plain"
                      value={pwdFormData.confirmarPassword}
                      onChange={(e) => setPwdFormData((prev) => ({ ...prev, confirmarPassword: e.target.value }))}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="auth-btn-primary"
                    disabled={savingPwd}
                    style={{ width: 'auto', minWidth: '220px' }}
                  >
                    {savingPwd ? (
                      <>
                        <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                        <span>Actualizando...</span>
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        <span>Actualizar Contraseña</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              <div style={{
                marginTop: '1.5rem',
                backgroundColor: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                borderRadius: '16px',
                padding: '2rem',
                maxWidth: '620px',
                boxShadow: '0 4px 20px -5px rgba(0,0,0,0.04)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                  <div style={{
                    width: '2.75rem',
                    height: '2.75rem',
                    background: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)',
                    borderRadius: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff'
                  }}>
                    <Smartphone size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                      Google Authenticator (2FA)
                    </h3>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
                      Generación de códigos de 6 dígitos cada 30 segundos sin depender del correo
                    </p>
                  </div>
                </div>

                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: '1.25rem' }}>
                  Puedes iniciar sesión con el código enviado por correo <strong>o</strong> con el código generado por <strong>Google Authenticator</strong>.
                  Para vincular tu cuenta, abre tu app y escanea el código QR o copia la clave secreta.
                </p>

                <button
                  type="button"
                  onClick={handleLoadTotp}
                  className="auth-btn-secondary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    width: 'auto',
                    padding: '0.65rem 1.25rem',
                    fontSize: '0.875rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <QrCode size={18} />
                  <span>{showTotpQr ? 'Ocultar Código QR' : 'Ver Código QR de Google Authenticator'}</span>
                </button>

                {showTotpQr && (
                  <div style={{
                    marginTop: '1.25rem',
                    padding: '1.5rem',
                    backgroundColor: 'var(--bg-base)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '12px',
                    textAlign: 'center'
                  }}>
                    {loadingTotp ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '1rem 0' }}>
                        <Loader2 size={26} style={{ animation: 'spin 1s linear infinite' }} color="#0284c7" />
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Cargando parámetros...</span>
                      </div>
                    ) : totpData ? (
                      <>
                        <div style={{
                          display: 'inline-block',
                          padding: '0.75rem',
                          backgroundColor: '#ffffff',
                          borderRadius: '10px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                          marginBottom: '1rem'
                        }}>
                          <img
                            src={totpData.qrCodeUrl}
                            alt="QR Google Authenticator"
                            style={{ width: '180px', height: '180px', display: 'block' }}
                          />
                        </div>

                        <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                          Clave de configuración manual:
                        </p>

                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px dashed var(--border-color)',
                          borderRadius: '8px',
                          padding: '0.5rem 1rem',
                          marginBottom: '1rem'
                        }}>
                          <span style={{
                            fontFamily: 'monospace',
                            fontSize: '0.95rem',
                            fontWeight: 700,
                            letterSpacing: '0.15em',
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
                              color: copiedSecret ? '#16a34a' : '#0284c7',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              padding: '0.25rem 0.5rem'
                            }}
                          >
                            {copiedSecret ? <Check size={14} /> : <Copy size={14} />}
                            <span>{copiedSecret ? 'Copiado' : 'Copiar'}</span>
                          </button>
                        </div>

                        <div style={{
                          textAlign: 'left',
                          backgroundColor: 'var(--bg-surface)',
                          borderRadius: '8px',
                          padding: '0.85rem 1rem',
                          fontSize: '0.8rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.6
                        }}>
                          <strong>Pasos rápidos:</strong><br />
                          1. Abre la app <strong>Google Authenticator</strong> en tu teléfono.<br />
                          2. Toca el botón <strong>+</strong> y selecciona <em>Escanear código QR</em> o <em>Introducir clave de configuración</em>.<br />
                          3. ¡Listo! Los códigos generados te servirán para iniciar sesión en cualquier momento.
                        </div>
                      </>
                    ) : null}
                  </div>
                )}
              </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default Profile;
