import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard, ShoppingBag, History as HistoryIcon,
  Smartphone, Zap, ArrowRight, Wallet, RefreshCw,
  TrendingDown, Activity, CheckCircle2, Clock, XCircle,
  CreditCard, Shield, Users, Globe, ChevronLeft, ChevronRight,
  ShieldCheck, Banknote, BadgeCheck, Sparkles, Building2,
  Lock, Mouse, ChevronDown, PieChart as PieIcon
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { useNavigate, Navigate } from 'react-router-dom';
import { Navbar, Catalog, History, PurchaseModal, ReceiptModal, AccountBlockedModal, PendingTransactionModal } from '../components';
import { useAuth } from '../hooks';
import { useTheme } from '../context/ThemeContext';
import { commerceService, userService } from '../services';
import { formatCurrency, formatDateTime, getInterruptedTransaction, clearInterruptedTransaction } from '../utils';
import { APP_ROUTES } from '../constants';
import '../assets/styles/Dashboard.css';
import '../assets/styles/CommerceComponents.css';

const HERO_SLIDES = [
  {
    image: 'https://images.pexels.com/photos/4386370/pexels-photo-4386370.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Ecosistema Financiero Digital',
    title: 'Pagos y Transacciones en Tiempo Real',
    subtitle: 'Infraestructura bancaria moderna con conciliación instantánea y débito directo a tu cuenta digital.',
    cta: 'Explorar Catálogo',
    actionType: 'tab',
    target: 'catalog',
    badgeIcon: Banknote
  },
  {
    image: 'https://images.pexels.com/photos/4068314/pexels-photo-4068314.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Conectividad Multi-Operadora',
    title: 'Recargas Telefónicas Inmediatas',
    subtitle: 'Abona saldo y paquetes de datos en segundos para Telcel, AT&T, Movistar, Unefon y más operadores.',
    cta: 'Hacer una Recarga',
    actionType: 'filter',
    target: 'RECARGAS',
    badgeIcon: Smartphone
  },
  {
    image: 'https://images.pexels.com/photos/3184418/pexels-photo-3184418.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Servicios Residenciales & Comerciales',
    title: 'Liquidación de Servicios sin Filas',
    subtitle: 'Paga agua, electricidad, telefonía fija, gas y entretenimiento directamente desde tu saldo disponible.',
    cta: 'Pagar un Servicio',
    actionType: 'filter',
    target: 'SERVICIOS',
    badgeIcon: Zap
  },
  {
    image: 'https://images.pexels.com/photos/5380642/pexels-photo-5380642.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Seguridad de Grado Bancario',
    title: 'Protección con Doble Factor (2FA)',
    subtitle: 'Cada operación requiere autorización por código dinámico OTP enviado a tu correo registrado.',
    cta: 'Ver Mi Perfil',
    actionType: 'tab',
    target: 'overview',
    badgeIcon: ShieldCheck
  }
];

const PLATFORM_VALUES = [
  {
    icon: ShieldCheck,
    tag: 'Seguridad 2FA',
    subtag: 'SMTP & REDIS',
    title: 'Seguridad Transaccional',
    description: 'Protocolos de autorización de doble factor (2FA) por correo SMTP y control de sesión única en Redis.',
    metricLeft: { label: 'Auth', val: 'SMTP OTP' },
    metricRight: { label: 'Sesión', val: 'Singleton' },
    orbColor: 'rgb(144, 161, 255)'
  },
  {
    icon: Globe,
    tag: 'Red Nacional',
    subtag: 'CONECTIVIDAD OFICIAL',
    title: 'Conexión GestoPago',
    description: 'Interoperabilidad certificada con el catálogo oficial y procesador transaccional REST en México. Api de Gesto Pago',
    metricLeft: { label: 'Latencia', val: 'Tiempo Real' },
    metricRight: { label: 'Protocolo', val: 'REST API' },
    orbColor: 'rgb(120, 180, 255)'
  },
  {
    icon: Wallet,
    tag: 'Banca Abierta',
    subtag: 'CONCILIACIÓN 24/7',
    title: 'Control de Saldo',
    description: 'Auditoría en tiempo real de cada movimiento, saldo previo y saldo posterior reflejado inmediatamente.',
    metricLeft: { label: 'Auditoría', val: 'Inmediata' },
    metricRight: { label: 'Balance', val: 'Auditado' },
    orbColor: 'rgb(130, 215, 220)'
  },
  {
    icon: BadgeCheck,
    tag: 'Normativa CNBV',
    subtag: 'EXPEDIENTE DIGITAL',
    title: 'Expediente Verificado',
    description: 'Cumplimiento normativo mediante identificación SAT, validación de CURP y registro de datos fiscales.',
    metricLeft: { label: 'Validación', val: 'CURP / RFC' },
    metricRight: { label: 'Estatus', val: 'Certificado' },
    orbColor: 'rgb(165, 150, 255)'
  }
];

const CHART_COLORS = {
  recarga: '#0284c7',
  servicio: '#6366f1',
  gastado: '#ef4444',
  disponible: '#10b981'
};

export const Dashboard = () => {
  const navigate = useNavigate();
  const { user, updateUserData } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const esAdmin = user?.rol === 'ADMIN' || user?.correoElectronico === 'admin@gestopago.com';

  useEffect(() => {
    if (!user) {
      navigate(APP_ROUTES.LOGIN, { replace: true });
    }
  }, [user, navigate]);

  const dynamicChartColors = useMemo(() => ({
    recarga: '#0284c7',
    servicio: isDark ? '#818cf8' : '#6366f1',
    gastado: isDark ? '#f87171' : '#ef4444',
    disponible: isDark ? '#34d399' : '#10b981'
  }), [isDark]);
  const [activeTab, setActiveTab] = useState('overview');
  const [catalogFilter, setCatalogFilter] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [retryInitialValues, setRetryInitialValues] = useState(null);
  const [pendingDraft, setPendingDraft] = useState(() => getInterruptedTransaction());
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [receiptProduct, setReceiptProduct] = useState(null);

  const [historial, setHistorial] = useState([]);
  const [loadingHistorial, setLoadingHistorial] = useState(true);
  const [saldoActual, setSaldoActual] = useState(user?.saldo ?? null);
  const [loadingSaldo, setLoadingSaldo] = useState(false);
  const [estatusCuenta, setEstatusCuenta] = useState(null);

  const [currentSlide, setCurrentSlide] = useState(0);
  const slideTimer = useRef(null);

  const resetTimer = () => {
    if (slideTimer.current) clearInterval(slideTimer.current);
    slideTimer.current = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
  };

  useEffect(() => {
    resetTimer();
    return () => {
      if (slideTimer.current) clearInterval(slideTimer.current);
    };
  }, []);

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    resetTimer();
  };

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
    resetTimer();
  };

  const handleSlideAction = (slide) => {
    setSelectedProduct(null);
    if (slide.actionType === 'filter') {
      setCatalogFilter(slide.target);
      setActiveTab('catalog');
    } else {
      setActiveTab(slide.target);
    }
  };

  const handleScrollDown = () => {
    const mainEl = document.getElementById('dashboard-main-content');
    if (mainEl) {
      mainEl.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: window.innerHeight - 76, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const fetchHistorial = async () => {
      try {
        setLoadingHistorial(true);
        const data = await commerceService.getHistory();
        setHistorial(Array.isArray(data) ? data : []);
      } catch {
        setHistorial([]);
      } finally {
        setLoadingHistorial(false);
      }
    };

    const fetchSaldo = async () => {
      if (!user?.numeroCuenta) return;
      try {
        setLoadingSaldo(true);
        const cuenta = await userService.getAccountBalance(user.numeroCuenta);
        if (cuenta?.saldo !== undefined && cuenta.saldo !== null) {
          setSaldoActual(cuenta.saldo);
          updateUserData({ saldo: cuenta.saldo, estatus: cuenta.estatus ? cuenta.estatus.toUpperCase() : undefined });
        }
        if (cuenta?.estatus) {
          setEstatusCuenta(cuenta.estatus.toUpperCase());
        }
      } catch {
      } finally {
        setLoadingSaldo(false);
      }
    };

    fetchHistorial();
    fetchSaldo();
  }, []);

  const stats = useMemo(() => {
    const exitosas = historial.filter((tx) => (tx.estatus || '').toUpperCase() === 'EXITOSA');
    const recargas = exitosas.filter((tx) => tx.tipoFront === 1);
    const servicios = exitosas.filter((tx) => tx.tipoFront === 2);
    const totalGastado = exitosas.reduce((acc, tx) => acc + (parseFloat(tx.monto) || 0), 0);
    const montoRecargas = recargas.reduce((acc, tx) => acc + (parseFloat(tx.monto) || 0), 0);
    const montoServicios = servicios.reduce((acc, tx) => acc + (parseFloat(tx.monto) || 0), 0);
    return {
      totalOperaciones: exitosas.length,
      totalGastado,
      montoRecargas,
      montoServicios,
      recargas: recargas.length,
      servicios: servicios.length
    };
  }, [historial]);

  const recentTransactions = useMemo(() => historial.slice(0, 10), [historial]);
  const chartData = useMemo(() => {
    const exitosas = historial.filter((tx) => (tx.estatus || '').toUpperCase() === 'EXITOSA');
    return exitosas.slice(0, 10).reverse().map((tx, i) => ({
      ...tx,
      monto: parseFloat(tx.monto) || 0,
      label: `Tx${i + 1}`
    }));
  }, [historial]);

  const handleSelectProduct = (product) => {
    setRetryInitialValues(null);
    setSelectedProduct(product);
  };
  const handleClosePurchase = () => {
    setSelectedProduct(null);
    setRetryInitialValues(null);
  };

  const handleRetryInterrupted = (product, formData) => {
    setRetryInitialValues(formData);
    setSelectedProduct(product);
    setActiveTab('catalog');
  };

  const handleResumeDraft = (draft) => {
    if (!draft) return;
    clearInterruptedTransaction();
    setPendingDraft(null);
    handleRetryInterrupted(draft.product, draft.formData);
  };

  const handleDiscardDraft = () => {
    clearInterruptedTransaction();
    setPendingDraft(null);
  };

  useEffect(() => {
    const updateDraft = () => {
      setPendingDraft(getInterruptedTransaction());
    };
    window.addEventListener('gestopago_draft_saved', updateDraft);
    window.addEventListener('gestopago_tx_network_drop', updateDraft);

    const interval = setInterval(() => {
      setPendingDraft(getInterruptedTransaction());
    }, 15000);

    return () => {
      window.removeEventListener('gestopago_draft_saved', updateDraft);
      window.removeEventListener('gestopago_tx_network_drop', updateDraft);
      clearInterval(interval);
    };
  }, []);

  const handleTabChange = (newTab) => {
    if (newTab !== 'catalog') {
      setSelectedProduct(null);
    }
    setActiveTab(newTab);
  };

  const handlePurchaseSuccess = (result, product) => {
    setSelectedProduct(null);
    clearInterruptedTransaction();
    setPendingDraft(null);
    setReceiptProduct(product);
    setActiveReceipt({
      ...result,
      numeroCuenta: result?.numeroCuenta || user?.numeroCuenta,
      tipoFront: result?.tipoFront ?? product?.tipoFront,
      legend: result?.legend || product?.legend
    });
    if (result?.exitoso && result?.saldoNuevo !== undefined && result.saldoNuevo !== null) {
      setSaldoActual(result.saldoNuevo);
      updateUserData({ saldo: result.saldoNuevo });
    }
  };

  const handleViewReceiptFromHistory = (historyItem) => {
    const isRecarga = historyItem.tipoFront === 1;
    const tipoDesc = isRecarga ? 'Recarga Telefónica' : 'Pago de Servicio';
    const concepto = historyItem.producto || historyItem.descripcion || tipoDesc;
    setReceiptProduct({
      producto: concepto,
      servicio: tipoDesc,
      nombre: concepto
    });
    setActiveReceipt({
      ...historyItem,
      producto: concepto,
      servicio: tipoDesc,
      exitoso: historyItem.estatus ? historyItem.estatus.toUpperCase() === 'EXITOSA' : true
    });
  };

  const handleCloseReceipt = () => {
    setActiveReceipt(null);
    setReceiptProduct(null);
  };

  const handleGoToCatalog = (filter) => {
    setSelectedProduct(null);
    setCatalogFilter(filter);
    setActiveTab('catalog');
  };

  const getEstatusColor = (estatus) => {
    if (!estatus) return 'var(--text-muted)';
    const s = estatus.toUpperCase();
    if (s === 'EXITOSA') return 'var(--success-text)';
    if (s === 'FALLIDA' || s === 'ERROR') return 'var(--danger-text)';
    return '#f59e0b';
  };

  const getEstatusIcon = (estatus) => {
    if (!estatus) return <Clock size={12} />;
    const s = estatus.toUpperCase();
    if (s === 'EXITOSA') return <CheckCircle2 size={12} />;
    if (s === 'FALLIDA' || s === 'ERROR') return <XCircle size={12} />;
    return <Clock size={12} />;
  };

  const activeSlideData = HERO_SLIDES[currentSlide];
  const BadgeIcon = activeSlideData.badgeIcon;

  if (esAdmin) {
    return <Navigate to={APP_ROUTES.ADMIN} replace />;
  }

  return (
    <div className="dashboard-layout">
      <Navbar />

      <section style={{
        position: 'relative',
        width: '100%',
        height: 'calc(100vh - 76px)',
        minHeight: '520px',
        backgroundColor: '#09090b',
        borderBottom: '1px solid var(--border-color)',
        overflow: 'hidden'
      }}>
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.title}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              opacity: idx === currentSlide ? 1 : 0,
              transition: 'opacity 0.6s ease-in-out',
              pointerEvents: idx === currentSlide ? 'auto' : 'none'
            }}
          >
            <img
              src={slide.image}
              alt={slide.title}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'brightness(0.3) contrast(1.15)'
              }}
            />
          </div>
        ))}

        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'rgba(9, 9, 11, 0.55)',
          display: 'flex',
          alignItems: 'center'
        }}>
          <div style={{
            maxWidth: '1360px',
            width: '100%',
            margin: '0 auto',
            padding: '0 2rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center'
          }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              padding: '0.45rem 0.95rem',
              borderRadius: '20px',
              width: 'fit-content',
              marginBottom: '1.25rem'
            }}>
              <BadgeIcon size={15} color="#38bdf8" />
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                {activeSlideData.tag}
              </span>
            </div>

            <h1 style={{
              fontSize: '3rem',
              fontWeight: 900,
              color: '#ffffff',
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              maxWidth: '820px',
              marginBottom: '1rem'
            }}>
              {activeSlideData.title}
            </h1>

            <p style={{
              fontSize: '1.125rem',
              color: '#e2e8f0',
              lineHeight: 1.6,
              maxWidth: '680px',
              marginBottom: '2rem'
            }}>
              {activeSlideData.subtitle}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleSlideAction(activeSlideData)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  padding: '1rem 2rem',
                  backgroundColor: '#0284c7',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#ffffff',
                  fontSize: '0.9375rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 10px 25px -5px rgba(2, 132, 199, 0.4)'
                }}
              >
                <span>{activeSlideData.cta}</span>
                <ArrowRight size={18} />
              </button>

              <button
                type="button"
                onClick={() => handleGoToCatalog(null)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '1rem 1.75rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  borderRadius: '12px',
                  color: '#ffffff',
                  fontSize: '0.9375rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <span>Ver Catálogo Completo</span>
              </button>
            </div>
          </div>
        </div>

        <div style={{
          position: 'absolute',
          bottom: '2rem',
          right: '2.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.85rem',
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          padding: '0.5rem 0.95rem',
          borderRadius: '12px'
        }}>
          <button
            type="button"
            onClick={handlePrevSlide}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.25rem'
            }}
          >
            <ChevronLeft size={18} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            {HERO_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => { setCurrentSlide(i); resetTimer(); }}
                style={{
                  width: i === currentSlide ? '24px' : '7px',
                  height: '7px',
                  borderRadius: '4px',
                  border: 'none',
                  backgroundColor: i === currentSlide ? '#38bdf8' : 'rgba(255, 255, 255, 0.3)',
                  cursor: 'pointer',
                  transition: 'all 0.25s ease'
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNextSlide}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.25rem'
            }}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleScrollDown}
          className="hero-scroll-indicator"
          aria-label="Deslizar hacia abajo"
          style={{
            position: 'absolute',
            bottom: '2rem',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.35rem',
            backdropFilter: 'blur(10px)',
            padding: '0.45rem 1rem',
            color: '#ffffff',
            cursor: 'pointer',
            zIndex: 20,
            transition: 'all 0.2s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Mouse size={14} color="#38bdf8" />
            <span style={{ fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              Desliza hacia abajo
            </span>
          </div>
          <ChevronDown size={14} color="#38bdf8" className="hero-scroll-chevron" />
        </button>
      </section>

      <main
        id="dashboard-main-content"
        className={`dashboard-main ${selectedProduct && activeTab === 'catalog' ? 'drawer-open' : ''}`}
        style={{
          paddingTop: '2.5rem',
          ...(selectedProduct && activeTab === 'catalog' ? {
            paddingLeft: '470px',
            maxWidth: '100%',
            margin: 0
          } : {})
        }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '1.25rem'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <Building2 size={16} color="#0284c7" />
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                GestoPago Digital
              </span>
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
              Panel de Administración Financiera
            </h2>
          </div>

          <div className="dashboard-tabs">
            <button
              type="button"
              className={`dashboard-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => handleTabChange('overview')}
            >
              <LayoutDashboard size={15} />
              <span>Resumen Ejecutivo</span>
            </button>

            <button
              type="button"
              className={`dashboard-tab-btn ${activeTab === 'catalog' ? 'active' : ''}`}
              onClick={() => { setCatalogFilter(null); handleTabChange('catalog'); }}
            >
              <ShoppingBag size={15} />
              <span>Catálogo Comercial</span>
            </button>

            <button
              type="button"
              className={`dashboard-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => handleTabChange('history')}
            >
              <HistoryIcon size={15} />
              <span>Historial Transaccional</span>
            </button>
          </div>
        </div>

        {pendingDraft && (
          <div style={{
            backgroundColor: 'var(--card-bg, #18181b)',
            border: '1px solid rgba(234, 179, 8, 0.4)',
            borderLeft: '4px solid #eab308',
            borderRadius: '14px',
            padding: '1rem 1.25rem',
            marginBottom: '1.75rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.15)',
            animation: 'pendingFadeIn 0.3s ease'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: 'rgba(234, 179, 8, 0.12)',
                color: '#eab308',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Clock size={22} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                    Borrador de pago pendiente
                  </span>
                  <span style={{
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    padding: '0.2rem 0.55rem',
                    borderRadius: '20px',
                    backgroundColor: 'rgba(234, 179, 8, 0.15)',
                    color: '#eab308'
                  }}>
                    Expira en {Math.max(1, Math.ceil((30 * 60 * 1000 - (Date.now() - (pendingDraft.savedAt || pendingDraft.timestamp || Date.now()))) / 60000))} min
                  </span>
                </div>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  {pendingDraft.product?.concepto} ({formatCurrency(pendingDraft.formData?.monto || pendingDraft.product?.monto)}) &bull; Destino: <strong>{pendingDraft.formData?.telefono || pendingDraft.formData?.referencia || 'N/A'}</strong>
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={() => handleResumeDraft(pendingDraft)}
                style={{
                  padding: '0.55rem 1rem',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.8125rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  cursor: 'pointer'
                }}
              >
                <ArrowRight size={15} />
                <span>Retomar pago ahora</span>
              </button>
              <button
                type="button"
                onClick={handleDiscardDraft}
                title="Descartar borrador"
                style={{
                  padding: '0.55rem 0.85rem',
                  backgroundColor: 'transparent',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  cursor: 'pointer'
                }}
              >
                Descartar
              </button>
            </div>
          </div>
        )}

        {estatusCuenta && estatusCuenta !== 'ACTIVA' && (
          <div style={{
            backgroundColor: 'var(--danger-bg, rgba(239,68,68,0.08))',
            border: '1px solid var(--danger-text, #ef4444)',
            borderRadius: '14px',
            padding: '1rem 1.5rem',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            fontSize: '0.875rem',
            color: 'var(--danger-text, #ef4444)',
            fontWeight: 700
          }}>
            <ShieldCheck size={20} style={{ flexShrink: 0 }} />
            <span>
              Tu cuenta se encuentra en estatus <strong>{estatusCuenta}</strong>. Las operaciones de pago y recarga se encuentran deshabilitadas. Contacta a soporte GestoPago para reactivarla.
            </span>
          </div>
        )}

        {esAdmin && (
          <div style={{
            backgroundColor: 'rgba(2, 132, 199, 0.08)',
            border: '1px solid rgba(2, 132, 199, 0.3)',
            borderRadius: '14px',
            padding: '1rem 1.5rem',
            marginBottom: '1.75rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: 'rgba(2, 132, 199, 0.15)',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Users size={20} />
              </div>
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Modo Administrador Activo
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Tienes permisos para activar o inactivar cuentas de usuarios en el sistema.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(APP_ROUTES.ADMIN)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.6rem 1.1rem',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                fontSize: '0.8125rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <span>Abrir Panel de Administración</span>
              <ArrowRight size={15} />
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 2fr',
              gap: '1.25rem',
              marginBottom: '2rem'
            }}>
              <div className="fin-card fin-card-balance">
                <section className="fin-info-section">
                  <div className="fin-background-design">
                    <div className="fin-circle"></div>
                    <div className="fin-circle"></div>
                    <div className="fin-circle"></div>
                  </div>
                  <div className="fin-left-side">
                    <div className="fin-badge-tag">
                      <Wallet size={15} color="#e0f2fe" />
                      <span>Saldo Disponible</span>
                    </div>
                    <div>
                      <div className="fin-amount-display">
                        {loadingSaldo ? '...' : formatCurrency(saldoActual ?? user?.saldo ?? 0)}
                      </div>
                      <p className="fin-desc-text">
                        Conciliado en tiempo real
                      </p>
                    </div>
                  </div>
                  <div className="fin-right-side">
                    <div className="fin-chip-symbol" title="Tarjeta Digital">
                      <ShieldCheck size={18} color="#ffffff" />
                    </div>
                    <div className="fin-right-side-text">
                      <span className="fin-right-label">Cuenta Digital</span>
                      <span className="fin-right-value">{user?.numeroCuenta || 'No vinculada'}</span>
                    </div>
                  </div>
                </section>
                <section className="fin-bottom-section">
                  <div className="fin-bottom-cell">
                    <div
                      className="fin-status-dot"
                      style={{
                        backgroundColor: estatusCuenta === 'INACTIVA' ? '#ef4444' : estatusCuenta === 'ACTIVA' ? '#10b981' : undefined
                      }}
                    />
                    <span style={{
                      color: estatusCuenta === 'INACTIVA' ? '#fca5a5' : '#e0f2fe',
                      fontWeight: 800
                    }}>
                      {estatusCuenta || 'ACTIVA'}
                    </span>
                  </div>
                  <div className="fin-bottom-cell">
                    <Building2 size={13} color="#e0f2fe" />
                    <span>GestoPago</span>
                  </div>
                  <div className="fin-bottom-cell">
                    <CreditCard size={13} color="#e0f2fe" />
                    <span>Débito</span>
                  </div>
                </section>
              </div>

              <div className="fin-card fin-card-debit">
                <section className="fin-info-section">
                  <div className="fin-background-design">
                    <div className="fin-circle"></div>
                    <div className="fin-circle"></div>
                    <div className="fin-circle"></div>
                  </div>
                  <div className="fin-left-side">
                    <div className="fin-badge-tag">
                      <TrendingDown size={15} color="#e0e7ff" />
                      <span>Total Debitado</span>
                    </div>
                    <div>
                      <div className="fin-amount-display">
                        {loadingHistorial ? '...' : formatCurrency(stats.totalGastado)}
                      </div>
                      <p className="fin-desc-text">
                        Monto total en compras y pagos
                      </p>
                    </div>
                  </div>
                  <div className="fin-right-side">
                    <div className="fin-chip-symbol" title="Registro Transaccional">
                      <CreditCard size={18} color="#ffffff" />
                    </div>
                    <div className="fin-right-side-text">
                      <span className="fin-right-label">Operaciones</span>
                      <span className="fin-right-value">{stats.totalOperaciones} procesadas</span>
                    </div>
                  </div>
                </section>
                <section className="fin-bottom-section">
                  <div className="fin-bottom-cell">
                    <Smartphone size={13} color="#e0e7ff" />
                    <span>{stats.recargas} Recargas</span>
                  </div>
                  <div className="fin-bottom-cell">
                    <Zap size={13} color="#e0e7ff" />
                    <span>{stats.servicios} Servicios</span>
                  </div>
                  <div className="fin-bottom-cell">
                    <Activity size={13} color="#e0e7ff" />
                    <span>Historial</span>
                  </div>
                </section>
              </div>

              <div style={{
                backgroundColor: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                borderRadius: '16px',
                padding: '1.5rem',
                boxShadow: '0 4px 20px -5px rgba(0,0,0,0.03)',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Activity size={16} color="#4f46e5" />
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                      Distribución de Gastos
                    </h3>
                  </div>
                  <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>Últimos débitos</span>
                </div>

                {chartData.length > 0 ? (
                  <>
                    <div style={{ flex: 1, minHeight: 0 }}>
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--card-bg)',
                              border: '1px solid var(--border-color)',
                              borderRadius: '8px',
                              fontSize: '0.75rem'
                            }}
                            formatter={(value) => [formatCurrency(value), 'Monto']}
                          />
                          <Bar
                            dataKey="monto"
                            fill={dynamicChartColors.recarga}
                            radius={[4, 4, 0, 0]}
                            maxBarSize={32}
                          >
                            {chartData.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={entry.tipoFront === 1 ? dynamicChartColors.recarga : dynamicChartColors.servicio}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '0.75rem',
                      display: 'flex',
                      gap: '1.5rem',
                      marginTop: '0.75rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: dynamicChartColors.recarga }} />
                        <span style={{ color: 'var(--text-secondary)' }}>Recargas Móviles</span>
                        <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{stats.recargas} ops</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: dynamicChartColors.servicio }} />
                        <span style={{ color: 'var(--text-secondary)' }}>Pago de Servicios</span>
                        <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{stats.servicios} ops</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    No hay suficientes datos para generar la analítica.
                  </div>
                )}

                <div style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '0.75rem',
                  marginTop: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.6875rem',
                  color: 'var(--text-muted)'
                }}>
                  <ShieldCheck size={14} color="#10b981" />
                  <span>Transacciones respaldadas por GestoPago SendTx</span>
                </div>
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '2fr 1fr',
              gap: '1.5rem',
              marginBottom: '2rem',
              alignItems: 'stretch'
            }}>
              <div style={{
                backgroundColor: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 4px 20px -5px rgba(0,0,0,0.03)',
                height: '430px',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1.25rem 1.5rem',
                  borderBottom: '1px solid var(--border-color)',
                  flexShrink: 0
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Activity size={16} color="#0284c7" />
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                      Transacciones Recientes
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTabChange('history')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#0284c7',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    <span>Ver todo</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                <div className="dashboard-scrollable-list">
                  {loadingHistorial && (
                    <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      <RefreshCw size={20} style={{ animation: 'spin 1s linear infinite', marginBottom: '0.5rem' }} />
                      <p style={{ fontSize: '0.8125rem' }}>Consultando historial bancario...</p>
                    </div>
                  )}

                  {!loadingHistorial && recentTransactions.length === 0 && (
                    <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      <CreditCard size={32} style={{ marginBottom: '0.75rem', opacity: 0.3 }} />
                      <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: 700, marginBottom: '0.25rem' }}>
                        Sin movimientos registrados
                      </p>
                      <p style={{ fontSize: '0.75rem' }}>
                        Las operaciones procesadas se reflejarán automáticamente aquí.
                      </p>
                    </div>
                  )}

                  {!loadingHistorial && recentTransactions.map((tx, idx) => {
                    const isRecarga = tx.tipoFront === 1;
                    return (
                      <div
                        key={tx.idTransaccion || idx}
                        onClick={() => handleViewReceiptFromHistory(tx)}
                        title="Ver comprobante"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'auto 1fr auto',
                          alignItems: 'center',
                          gap: '1rem',
                          padding: '1rem 1.5rem',
                          cursor: 'pointer',
                          transition: 'background-color 0.15s ease',
                          borderBottom: idx < recentTransactions.length - 1 ? '1px solid var(--border-subtle)' : 'none'
                        }}
                      >
                        <div style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '10px',
                          backgroundColor: isRecarga ? 'var(--accent-cyan-bg)' : 'var(--accent-indigo-bg)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {isRecarga
                            ? <Smartphone size={16} color="#0284c7" />
                            : <Zap size={16} color="#4f46e5" />}
                        </div>

                        <div>
                          <div style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                            {isRecarga ? 'Recarga Telefónica' : 'Pago de Servicio'}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                            <span style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                              {isRecarga ? tx.telefono : tx.referencia}
                            </span>
                            <span>·</span>
                            <span>{formatDateTime(tx.fechaRegistro)}</span>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.9375rem', fontWeight: 800, color: 'var(--danger-text)', marginBottom: '0.15rem' }}>
                            -{formatCurrency(tx.monto || 0)}
                          </div>
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            fontSize: '0.625rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            color: getEstatusColor(tx.estatus)
                          }}>
                            {getEstatusIcon(tx.estatus)}
                            <span>{tx.estatus || 'EXITOSA'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{
                backgroundColor: 'var(--card-bg)',
                border: '1px solid var(--card-border)',
                borderRadius: '16px',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 4px 20px -5px rgba(0,0,0,0.03)',
                height: '430px',
                boxSizing: 'border-box'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <PieIcon size={16} color="#10b981" />
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                      Saldo vs Gasto
                    </h3>
                  </div>
                  <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                    Balance actual
                  </span>
                </div>

                {(() => {
                  const saldo = parseFloat(saldoActual ?? user?.saldo ?? 0);
                  const gastado = stats.totalGastado;
                  const total = saldo + gastado;
                  const pieData = total > 0
                    ? [
                      { name: 'Gastado', value: gastado },
                      { name: 'Disponible', value: saldo }
                    ]
                    : [{ name: 'Sin movimientos', value: 1 }];
                  const hasTx = total > 0;

                  return (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={55}
                            outerRadius={85}
                            paddingAngle={hasTx ? 3 : 0}
                            dataKey="value"
                            startAngle={90}
                            endAngle={-270}
                          >
                            {pieData.map((entry, index) => (
                              <Cell
                                key={`pie-cell-${index}`}
                                fill={
                                  !hasTx
                                    ? (isDark ? '#27272a' : '#e2e8f0')
                                    : index === 0
                                      ? dynamicChartColors.gastado
                                      : dynamicChartColors.disponible
                                }
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--card-bg)',
                              border: '1px solid var(--border-color)',
                              borderRadius: '8px',
                              fontSize: '0.75rem'
                            }}
                            formatter={(value, name) => [formatCurrency(value), name]}
                          />
                        </PieChart>
                      </ResponsiveContainer>

                      <div style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '10px',
                        padding: '0.85rem 1rem',
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: dynamicChartColors.gastado }} />
                            <span style={{ color: 'var(--text-secondary)' }}>Total Gastado</span>
                          </div>
                          <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{formatCurrency(gastado)}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: dynamicChartColors.disponible }} />
                            <span style={{ color: 'var(--text-secondary)' }}>Saldo Disponible</span>
                          </div>
                          <span style={{ fontWeight: 800, color: 'var(--success-text)' }}>{formatCurrency(saldo)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '0.75rem',
                  marginTop: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.6875rem',
                  color: 'var(--text-muted)'
                }}>
                  <ShieldCheck size={14} color="#10b981" />
                  <span>Saldo conciliado con backend en tiempo real</span>
                </div>
              </div>
            </div>

            <section style={{
              backgroundColor: 'var(--card-bg)',
              border: '1px solid var(--card-border)',
              borderRadius: '16px',
              padding: '2.25rem',
              marginBottom: '2rem',
              boxShadow: '0 4px 20px -5px rgba(0,0,0,0.03)'
            }}>
              <div style={{ marginBottom: '1.75rem' }}>
                <span style={{
                  fontSize: '0.6875rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: '#0284c7'
                }}>
                  Acerca de la Plataforma
                </span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginTop: '0.25rem' }}>
                  Arquitectura y Garantías de GestoPago Digital
                </h3>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.35rem', maxWidth: '700px', lineHeight: 1.6 }}>
                  Nuestra solución integra estándares de banca abierta y pagos electrónicos para garantizar alta disponibilidad y trazabilidad.
                </p>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '1.25rem'
              }}>
                {PLATFORM_VALUES.map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="cardContainer"
                      style={{ '--orb-color': item.orbColor }}
                    >
                      <div className="platform-glass-card">
                        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <p className="platform-card-city">{item.tag}</p>
                          <p className="platform-card-weather">{item.subtag}</p>

                          <div className="platform-card-icon-glow">
                            <ItemIcon size={46} color="#ffffffff" />
                          </div>

                          <h4 className="platform-card-title">{item.title}</h4>
                          <p className="platform-card-desc">{item.description}</p>
                        </div>

                        <div className="platform-minmax-container">
                          <div className="platform-minmax-min">
                            <p className="platform-minmax-heading">{item.metricLeft.label}</p>
                            <p className="platform-minmax-temp">{item.metricLeft.val}</p>
                          </div>
                          <div className="platform-minmax-max">
                            <p className="platform-minmax-heading">{item.metricRight.label}</p>
                            <p className="platform-minmax-temp">{item.metricRight.val}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'catalog' && (
          <Catalog
            onSelectProduct={handleSelectProduct}
            initialFilter={catalogFilter}
            selectedProductId={selectedProduct?.idProducto}
          />
        )}

        {activeTab === 'history' && (
          <History onViewReceipt={handleViewReceiptFromHistory} />
        )}
      </main>

      {selectedProduct && (
        <PurchaseModal
          product={selectedProduct}
          onClose={handleClosePurchase}
          onSuccess={handlePurchaseSuccess}
          estatusCuenta={estatusCuenta}
          initialValues={retryInitialValues}
        />
      )}

      {activeReceipt && (
        <ReceiptModal
          receipt={activeReceipt}
          product={receiptProduct}
          onClose={handleCloseReceipt}
        />
      )}
      <AccountBlockedModal />
      <PendingTransactionModal
        onRetry={handleRetryInterrupted}
        onShowReceipt={(receipt, prod) => {
          setReceiptProduct(prod);
          setActiveReceipt(receipt);
        }}
        onBalanceUpdate={(newSaldo) => {
          setSaldoActual(newSaldo);
        }}
      />
    </div>
  );
};

export default Dashboard;
