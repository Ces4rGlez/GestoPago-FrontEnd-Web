import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User, Mail, Lock, Phone, MapPin, Briefcase,
  ArrowLeft, ArrowRight, CheckCircle2, AlertCircle,
  Eye, EyeOff, Sparkles, Loader2, DollarSign,
  ShieldCheck, FileText, Home, Building2, Sun, Moon
} from 'lucide-react';
import { authService } from '../services';
import { useTheme } from '../context/ThemeContext';
import { APP_ROUTES, PAISES_CATALOGO, OCUPACIONES_CATALOGO } from '../constants';
import {
  validateEmail, validatePassword, validateCurp, validateRfc,
  sanitizeInput, sanitizeName, formatTitleCase,
  sanitizeEmail, sanitizeDigits, sanitizeAlphanumeric, hasInjectionPattern
} from '../utils';
import '../assets/styles/Auth.css';

const AUTH_CAROUSEL_IMAGES = [
  {
    url: 'https://images.pexels.com/photos/4386370/pexels-photo-4386370.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Apertura de Cuenta Digital',
    headline: 'Un expediente verificado en 5 sencillos pasos.'
  },
  {
    url: 'https://images.pexels.com/photos/5632402/pexels-photo-5632402.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Verificación Oficial KYC',
    headline: 'Validación en tiempo real con RENAPO y SAT.'
  },
  {
    url: 'https://images.pexels.com/photos/3184418/pexels-photo-3184418.jpeg?auto=compress&cs=tinysrgb&w=1600',
    tag: 'Infraestructura Confiable',
    headline: 'Tu cuenta bancaria lista para pagos y recargas.'
  }
];

const ENTIDADES_NACIMIENTO = [
  { codigo: 'AS', nombre: 'Aguascalientes' },
  { codigo: 'BC', nombre: 'Baja California' },
  { codigo: 'BS', nombre: 'Baja California Sur' },
  { codigo: 'CC', nombre: 'Campeche' },
  { codigo: 'CL', nombre: 'Coahuila' },
  { codigo: 'CM', nombre: 'Colima' },
  { codigo: 'CS', nombre: 'Chiapas' },
  { codigo: 'CH', nombre: 'Chihuahua' },
  { codigo: 'DF', nombre: 'Ciudad de México' },
  { codigo: 'DG', nombre: 'Durango' },
  { codigo: 'GT', nombre: 'Guanajuato' },
  { codigo: 'GR', nombre: 'Guerrero' },
  { codigo: 'HG', nombre: 'Hidalgo' },
  { codigo: 'JC', nombre: 'Jalisco' },
  { codigo: 'MC', nombre: 'Estado de México' },
  { codigo: 'MN', nombre: 'Michoacán' },
  { codigo: 'MS', nombre: 'Morelos' },
  { codigo: 'NT', nombre: 'Nayarit' },
  { codigo: 'NL', nombre: 'Nuevo León' },
  { codigo: 'OC', nombre: 'Oaxaca' },
  { codigo: 'PL', nombre: 'Puebla' },
  { codigo: 'QT', nombre: 'Querétaro' },
  { codigo: 'QR', nombre: 'Quintana Roo' },
  { codigo: 'SP', nombre: 'San Luis Potosí' },
  { codigo: 'SL', nombre: 'Sinaloa' },
  { codigo: 'SR', nombre: 'Sonora' },
  { codigo: 'TC', nombre: 'Tabasco' },
  { codigo: 'TS', nombre: 'Tamaulipas' },
  { codigo: 'TL', nombre: 'Tlaxcala' },
  { codigo: 'VZ', nombre: 'Veracruz' },
  { codigo: 'YN', nombre: 'Yucatán' },
  { codigo: 'ZS', nombre: 'Zacatecas' },
  { codigo: 'NE', nombre: 'Nacido en el Extranjero' }
];

const STEPS = [
  { id: 1, label: 'Personales', icon: User },
  { id: 2, label: 'Contacto & Clave', icon: Phone },
  { id: 3, label: 'Domicilio', icon: Home },
  { id: 4, label: 'Laboral', icon: Building2 },
  { id: 5, label: 'Confirmación', icon: CheckCircle2 }
];

export const Register = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [step, setStep] = useState(1);

  const [activeSlide, setActiveSlide] = useState(0);
  const slideTimer = useRef(null);
  const [paisesLista, setPaisesLista] = useState(PAISES_CATALOGO);

  useEffect(() => {
    let cancelled = false;
    fetch('https://restcountries.com/v3.1/all?fields=cca3,name,translations')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !Array.isArray(data) || data.length === 0) return;
        const mapped = data
          .filter((c) => c.cca3 && (c.translations?.spa?.common || c.name?.common))
          .map((c) => ({
            codigo: String(c.cca3).toUpperCase(),
            nombre: c.translations?.spa?.common || c.name?.common
          }))
          .sort((a, b) => {
            if (a.codigo === 'MEX') return -1;
            if (b.codigo === 'MEX') return 1;
            return a.nombre.localeCompare(b.nombre, 'es');
          });
        if (mapped.length > 0) setPaisesLista(mapped);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    slideTimer.current = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % AUTH_CAROUSEL_IMAGES.length);
    }, 4500);
    return () => {
      if (slideTimer.current) clearInterval(slideTimer.current);
    };
  }, []);

  const [formData, setFormData] = useState({
    nombre: '',
    segundoNombre: '',
    apellidoPaterno: '',
    apellidoMaterno: '',
    fechaNacimiento: '2000-01-01',
    sexo: 'M',
    nacionalidad: 'MEX',
    estadoCivil: 'SOLTERO',
    curp: '',
    rfc: '',
    correoElectronico: '',
    password: '',
    telefonoMovil: '',
    telefonoAlternativo: '',
    calle: '',
    numeroExterior: '',
    numeroInterior: '',
    colonia: '',
    municipio: '',
    estado: '',
    codigoPostal: '',
    pais: 'MEX',
    ocupacion: '',
    empresa: '',
    ingresoMensual: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [entidadNacimiento, setEntidadNacimiento] = useState('DF');
  const [loading, setLoading] = useState(false);
  const [stepError, setStepError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touchedFields, setTouchedFields] = useState({});
  const [successData, setSuccessData] = useState(null);
  const [coloniasDisponibles, setColoniasDisponibles] = useState([]);
  const [municipiosDisponibles, setMunicipiosDisponibles] = useState([]);
  const [estadosDisponibles, setEstadosDisponibles] = useState([]);
  const [itemsCp, setItemsCp] = useState([]);
  const [buscandoCp, setBuscandoCp] = useState(false);
  const [cpExito, setCpExito] = useState(false);

  const [showEmailVerifyModal, setShowEmailVerifyModal] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [emailVerifyError, setEmailVerifyError] = useState(null);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailResendCooldown, setEmailResendCooldown] = useState(0);

  useEffect(() => {
    if (!showEmailVerifyModal || emailResendCooldown <= 0) return;
    const t = setTimeout(() => setEmailResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [showEmailVerifyModal, emailResendCooldown]);

  const pwdAnalysis = validatePassword(formData.password);

  const buscarCodigoPostal = async (cp) => {
    if (!cp || cp.length !== 5) return;
    setBuscandoCp(true);
    setCpExito(false);
    let coloniasEncontradas = [];
    let municipiosEncontrados = [];
    let estadosEncontrados = [];
    let itemsEncontrados = [];
    let estadoDetectado = '';
    let municipioDetectado = '';

    try {
      try {
        const resTerio = await fetch(`https://cp.terio.dev/v1/buscar?texto=${cp}&limite=100`);
        if (resTerio.ok) {
          const dataTerio = await resTerio.json();
          const items = dataTerio?.datos || [];
          if (items.length > 0) {
            itemsEncontrados = [...items];
            items.forEach((i) => {
              if (i.asentamiento && !coloniasEncontradas.includes(i.asentamiento)) {
                coloniasEncontradas.push(i.asentamiento);
              }
              if (i.estado) {
                if (!estadosEncontrados.includes(i.estado)) estadosEncontrados.push(i.estado);
                if (!estadoDetectado) estadoDetectado = i.estado;
              }
              const mun = i.municipio || i.ciudad;
              if (mun) {
                if (!municipiosEncontrados.includes(mun)) municipiosEncontrados.push(mun);
                if (!municipioDetectado) municipioDetectado = mun;
              }
            });
          }
        }
      } catch (_) {}

      try {
        const resNearby = await fetch(`https://cp.terio.dev/v1/buscar?texto=${cp.slice(0, 3)}&limite=100`);
        if (resNearby.ok) {
          const dataNearby = await resNearby.json();
          const nearbyItems = dataNearby?.datos || [];
          nearbyItems.forEach((i) => {
            itemsEncontrados.push(i);
            if (i.estado && !estadosEncontrados.includes(i.estado)) {
              estadosEncontrados.push(i.estado);
            }
            const mun = i.municipio || i.ciudad;
            if (mun && !municipiosEncontrados.includes(mun)) {
              municipiosEncontrados.push(mun);
            }
          });
        }
      } catch (_) {}

      try {
        const resZip = await fetch(`https://api.zippopotam.us/mx/${cp}`);
        if (resZip.ok) {
          const dataZip = await resZip.json();
          const rawState = dataZip?.places?.[0]?.['state'] || '';
          const estadoFormateado = rawState === 'Distrito Federal' ? 'Ciudad de México' : rawState;
          if (estadoFormateado) {
            if (!estadosEncontrados.includes(estadoFormateado)) estadosEncontrados.push(estadoFormateado);
            if (!estadoDetectado) estadoDetectado = estadoFormateado;
          }
          const places = dataZip?.places || [];
          places.forEach((p) => {
            const placeName = p['place name'];
            if (placeName && !coloniasEncontradas.includes(placeName)) {
              coloniasEncontradas.push(placeName);
            }
          });
        }
      } catch (_) {}

      ENTIDADES_NACIMIENTO.forEach((e) => {
        if (e.codigo !== 'NE' && !estadosEncontrados.includes(e.nombre)) {
          estadosEncontrados.push(e.nombre);
        }
      });

      if (coloniasEncontradas.length > 0 || municipiosEncontrados.length > 0 || estadosEncontrados.length > 0) {
        setItemsCp(itemsEncontrados);
        setColoniasDisponibles(coloniasEncontradas);
        setMunicipiosDisponibles(municipiosEncontrados);
        setEstadosDisponibles(estadosEncontrados);
        setFormData((prev) => ({
          ...prev,
          estado: estadoDetectado || prev.estado,
          municipio: municipioDetectado || prev.municipio,
          colonia: coloniasEncontradas[0] || prev.colonia
        }));
        setFieldErrors((prev) => ({
          ...prev,
          estado: estadoDetectado ? '' : prev.estado,
          municipio: municipioDetectado ? '' : prev.municipio,
          colonia: coloniasEncontradas[0] ? '' : prev.colonia
        }));
        setCpExito(true);
      }
    } catch (_) {
    } finally {
      setBuscandoCp(false);
    }
  };

  const handleMunicipioSelect = async (nuevoMun) => {
    setFormData((prev) => ({ ...prev, municipio: nuevoMun }));
    setFieldErrors((prev) => ({ ...prev, municipio: validateField('municipio', nuevoMun) }));

    let matchedItems = itemsCp.filter((i) => (i.municipio || i.ciudad) === nuevoMun);
    if (matchedItems.length === 0) {
      try {
        const res = await fetch(`https://cp.terio.dev/v1/buscar?texto=${encodeURIComponent(nuevoMun)}&limite=30`);
        if (res.ok) {
          const data = await res.json();
          matchedItems = (data?.datos || []).filter((i) => (i.municipio || i.ciudad) === nuevoMun);
          if (matchedItems.length === 0) matchedItems = data?.datos || [];
        }
      } catch (_) {}
    }

    if (matchedItems.length > 0) {
      const firstMatch = matchedItems[0];
      const newCp = String(firstMatch.codigo_postal || firstMatch.cp || '').replace(/\D/g, '').slice(0, 5);
      const newEstado = firstMatch.estado || formData.estado;
      const newCols = [];
      matchedItems.forEach((i) => {
        if (i.asentamiento && !newCols.includes(i.asentamiento)) newCols.push(i.asentamiento);
      });
      if (newCols.length > 0) setColoniasDisponibles(newCols);
      setFormData((prev) => ({
        ...prev,
        municipio: nuevoMun,
        estado: newEstado,
        codigoPostal: newCp.length === 5 ? newCp : prev.codigoPostal,
        colonia: newCols[0] || prev.colonia
      }));
      if (newCp.length === 5) {
        setFieldErrors((prev) => ({
          ...prev,
          codigoPostal: validateField('codigoPostal', newCp),
          estado: '',
          colonia: newCols[0] ? '' : prev.colonia
        }));
      }
    }
  };

  const handleEstadoSelect = async (nuevoEstado) => {
    setFormData((prev) => ({ ...prev, estado: nuevoEstado }));
    setFieldErrors((prev) => ({ ...prev, estado: validateField('estado', nuevoEstado) }));

    let matchedItems = itemsCp.filter((i) => i.estado === nuevoEstado);
    if (matchedItems.length === 0) {
      try {
        const res = await fetch(`https://cp.terio.dev/v1/buscar?texto=${encodeURIComponent(nuevoEstado)}&limite=50`);
        if (res.ok) {
          const data = await res.json();
          matchedItems = (data?.datos || []).filter((i) => i.estado === nuevoEstado);
          if (matchedItems.length === 0) matchedItems = data?.datos || [];
        }
      } catch (_) {}
    }

    if (matchedItems.length > 0) {
      const newMuns = [];
      const newCols = [];
      matchedItems.forEach((i) => {
        const m = i.municipio || i.ciudad;
        if (m && !newMuns.includes(m)) newMuns.push(m);
        if (i.asentamiento && !newCols.includes(i.asentamiento)) newCols.push(i.asentamiento);
      });
      const firstMatch = matchedItems[0];
      const newCp = String(firstMatch.codigo_postal || firstMatch.cp || '').replace(/\D/g, '').slice(0, 5);
      const firstMun = newMuns[0] || formData.municipio;
      if (newMuns.length > 0) setMunicipiosDisponibles(newMuns);
      if (newCols.length > 0) setColoniasDisponibles(newCols);
      setItemsCp((prev) => [...matchedItems, ...prev]);
      setFormData((prev) => ({
        ...prev,
        estado: nuevoEstado,
        municipio: firstMun,
        codigoPostal: newCp.length === 5 ? newCp : prev.codigoPostal,
        colonia: newCols[0] || prev.colonia
      }));
      if (newCp.length === 5) {
        setFieldErrors((prev) => ({
          ...prev,
          codigoPostal: validateField('codigoPostal', newCp),
          municipio: '',
          colonia: newCols[0] ? '' : prev.colonia
        }));
      }
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let cleanVal = value;
    if (['nombre', 'segundoNombre', 'apellidoPaterno', 'apellidoMaterno'].includes(name)) {
      cleanVal = formatTitleCase(sanitizeName(value));
    } else if (name === 'correoElectronico') {
      cleanVal = sanitizeEmail(value);
      setEmailVerified(false);
    } else if (name === 'curp' || name === 'rfc') {
      cleanVal = sanitizeAlphanumeric(value).toUpperCase();
    } else if (name === 'password') {
      cleanVal = value.replace(/\0/g, '');
    } else if (name === 'ingresoMensual') {
      cleanVal = value.replace(/[^0-9.]/g, '').slice(0, 12);
    } else if (name === 'nacionalidad') {
      cleanVal = sanitizeAlphanumeric(value).toUpperCase().slice(0, 3);
      if (cleanVal !== 'MEX') {
        setEntidadNacimiento('NE');
      } else if (entidadNacimiento === 'NE') {
        setEntidadNacimiento('DF');
      }
    } else {
      cleanVal = sanitizeInput(value);
    }
    setFormData((prev) => ({ ...prev, [name]: cleanVal }));
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, cleanVal) }));
  };

  const handlePhoneChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '');
    setFormData((prev) => ({ ...prev, [e.target.name]: digits }));
    setFieldErrors((prev) => ({ ...prev, [e.target.name]: validateField(e.target.name, digits) }));
  };

  const handlePostalChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '');
    setFormData((prev) => ({ ...prev, codigoPostal: digits }));
    setFieldErrors((prev) => ({ ...prev, codigoPostal: validateField('codigoPostal', digits) }));
    if (digits.length === 5) {
      buscarCodigoPostal(digits);
    } else {
      setColoniasDisponibles([]);
      setMunicipiosDisponibles([]);
      setEstadosDisponibles([]);
      setItemsCp([]);
      setCpExito(false);
    }
  };

  const handleFieldFocus = (e) => {
    const { name } = e.target;
    if (!name) return;
    setTouchedFields((prev) => ({ ...prev, [name]: true }));
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, formData[name]) }));
  };

  const handleCurpChange = (e) => {
    const clean = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    setFormData((prev) => ({ ...prev, curp: clean }));
    setFieldErrors((prev) => ({ ...prev, curp: validateField('curp', clean) }));
  };

  const handleRfcChange = (e) => {
    const clean = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    setFormData((prev) => ({ ...prev, rfc: clean }));
    setFieldErrors((prev) => ({ ...prev, rfc: validateField('rfc', clean) }));
  };

  const ESTADOS_MAP = {
    'AGUASCALIENTES': 'AS', 'BAJA CALIFORNIA': 'BC', 'BAJA CALIFORNIA SUR': 'BS',
    'CAMPECHE': 'CC', 'COAHUILA': 'CL', 'COLIMA': 'CM', 'CHIAPAS': 'CS',
    'CHIHUAHUA': 'CH', 'CIUDAD DE MEXICO': 'DF', 'CIUDAD DE MÉXICO': 'DF',
    'DISTRITO FEDERAL': 'DF', 'DURANGO': 'DG', 'GUANAJUATO': 'GT', 'GUERRERO': 'GR',
    'HIDALGO': 'HG', 'JALISCO': 'JC', 'MEXICO': 'MC', 'MÉXICO': 'MC',
    'ESTADO DE MEXICO': 'MC', 'ESTADO DE MÉXICO': 'MC', 'MICHOACAN': 'MN',
    'MICHOACÁN': 'MN', 'MORELOS': 'MS', 'NAYARIT': 'NT', 'NUEVO LEON': 'NL',
    'NUEVO LEÓN': 'NL', 'OAXACA': 'OC', 'PUEBLA': 'PL', 'QUERETARO': 'QT',
    'QUERÉTARO': 'QT', 'QUINTANA ROO': 'QR', 'SAN LUIS POTOSI': 'SP',
    'SAN LUIS POTOSÍ': 'SP', 'SINALOA': 'SL', 'SONORA': 'SR', 'TABASCO': 'TC',
    'TAMAULIPAS': 'TS', 'TLAXCALA': 'TL', 'VERACRUZ': 'VZ', 'YUCATAN': 'YN',
    'YUCATÁN': 'YN', 'ZACATECAS': 'ZS'
  };

  const getInternalVowel = (text) => {
    if (!text) return 'X';
    const clean = text.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (let i = 1; i < clean.length; i++) {
      if ('AEIOU'.includes(clean[i])) return clean[i];
    }
    return 'X';
  };

  const getInternalConsonant = (text) => {
    if (!text) return 'X';
    const clean = text.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (let i = 1; i < clean.length; i++) {
      if (!'AEIOU'.includes(clean[i]) && clean[i] >= 'A' && clean[i] <= 'Z') return clean[i];
    }
    return 'X';
  };

  const generateDemoFiscalData = () => {
    const paterno = (formData.apellidoPaterno || '').trim().toUpperCase();
    const materno = (formData.apellidoMaterno || '').trim().toUpperCase();
    const primerNom = (formData.nombre || '').trim().toUpperCase();
    const segundoNom = (formData.segundoNombre || '').trim().toUpperCase();

    let nombreUso = primerNom;
    if ((primerNom === 'JOSE' || primerNom === 'MARIA' || primerNom === 'MA.' || primerNom === 'J.') && segundoNom) {
      nombreUso = segundoNom;
    }

    const c1 = paterno[0] || 'G';
    const c2 = getInternalVowel(paterno);
    const c3 = materno[0] || 'X';
    const c4 = nombreUso[0] || 'C';
    const initials = `${c1}${c2}${c3}${c4}`;

    let yStr = '00';
    let mStr = '01';
    let dStr = '01';
    let anioCompleto = 2000;

    const fechaRaw = formData.fechaNacimiento || '';
    if (fechaRaw.includes('-')) {
      const parts = fechaRaw.split('-');
      if (parts[0].length === 4) {
        anioCompleto = parseInt(parts[0], 10);
        yStr = parts[0].slice(-2);
        mStr = parts[1].padStart(2, '0');
        dStr = parts[2].padStart(2, '0');
      } else {
        dStr = parts[0].padStart(2, '0');
        mStr = parts[1].padStart(2, '0');
        anioCompleto = parseInt(parts[2], 10);
        yStr = parts[2].slice(-2);
      }
    } else if (fechaRaw.includes('/')) {
      const parts = fechaRaw.split('/');
      if (parts[2].length === 4) {
        dStr = parts[0].padStart(2, '0');
        mStr = parts[1].padStart(2, '0');
        anioCompleto = parseInt(parts[2], 10);
        yStr = parts[2].slice(-2);
      } else {
        anioCompleto = parseInt(parts[0], 10);
        yStr = parts[0].slice(-2);
        mStr = parts[1].padStart(2, '0');
        dStr = parts[2].padStart(2, '0');
      }
    }

    const dateDigits = `${yStr}${mStr}${dStr}`;
    const sexoCurp = formData.sexo === 'F' ? 'M' : 'H';

    const estadoCode = formData.nacionalidad !== 'MEX' ? 'NE' : (entidadNacimiento || 'DF');

    const consPaterno = getInternalConsonant(paterno);
    const consMaterno = getInternalConsonant(materno);
    const consNombre = getInternalConsonant(nombreUso);

    const sigloChar = anioCompleto >= 2000 ? 'A' : '0';
    const digitoVerif = '1';

    const genCurp = `${initials}${dateDigits}${sexoCurp}${estadoCode}${consPaterno}${consMaterno}${consNombre}${sigloChar}${digitoVerif}`.slice(0, 18);
    const genRfc = `${initials}${dateDigits}AB1`.slice(0, 13);

    setFormData((prev) => ({ ...prev, curp: genCurp, rfc: genRfc }));
  };

  const validateStep = () => {
    setStepError(null);
    if (step === 1) {
      if (!formData.nombre.trim()) return 'El nombre es obligatorio.';
      if (formData.nombre.trim().length < 2) return 'El nombre debe tener al menos 2 caracteres.';
      if (formData.nombre.trim().length > 15) return 'El nombre no puede exceder 15 caracteres.';
      if (hasInjectionPattern(formData.nombre)) return 'El nombre contiene caracteres o patrones no permitidos.';

      if (formData.segundoNombre && formData.segundoNombre.trim().length > 15) return 'El segundo nombre no puede exceder 15 caracteres.';
      if (formData.segundoNombre && hasInjectionPattern(formData.segundoNombre)) return 'El segundo nombre contiene caracteres o patrones no permitidos.';

      if (!formData.apellidoPaterno.trim()) return 'El apellido paterno es obligatorio.';
      if (formData.apellidoPaterno.trim().length < 2) return 'El apellido paterno debe tener al menos 2 caracteres.';
      if (formData.apellidoPaterno.trim().length > 15) return 'El apellido paterno no puede exceder 15 caracteres.';
      if (hasInjectionPattern(formData.apellidoPaterno)) return 'El apellido paterno contiene caracteres o patrones no permitidos.';

      if (formData.apellidoMaterno && formData.apellidoMaterno.trim().length > 15) return 'El apellido materno no puede exceder 15 caracteres.';
      if (formData.apellidoMaterno && hasInjectionPattern(formData.apellidoMaterno)) return 'El apellido materno contiene caracteres o patrones no permitidos.';

      if (!formData.fechaNacimiento) return 'La fecha de nacimiento es obligatoria.';
      if (formData.curp.length !== 18) return 'La CURP debe tener exactamente 18 caracteres.';
      if (!/^[A-Z]{4}\d{6}[HM][A-Z]{5}[0-9A-Z]\d$/.test(formData.curp)) return 'El formato de la CURP es inválido.';
      if (formData.rfc.length < 12 || formData.rfc.length > 13) return 'El RFC debe tener entre 12 y 13 caracteres.';
      if (hasInjectionPattern(formData.curp) || hasInjectionPattern(formData.rfc)) return 'Patrón de datos no permitido en documentos fiscales.';
    }
    if (step === 2) {
      const correo = formData.correoElectronico.trim().toLowerCase();
      if (!correo || !validateEmail(correo)) return 'Ingresa un correo electrónico válido.';
      if (correo.length > 80) return 'El correo no puede exceder 80 caracteres.';
      if (hasInjectionPattern(correo)) return 'El correo contiene caracteres no permitidos.';
      if (!pwdAnalysis.isValid) return 'La contraseña debe tener mínimo 8 caracteres, mayúscula, minúscula, número y símbolo.';
      if (formData.password.length > 12) return 'La contraseña no puede exceder 12 caracteres.';
      if (formData.telefonoMovil.length !== 10) return 'El teléfono celular debe tener exactamente 10 dígitos.';
      if (formData.telefonoAlternativo && formData.telefonoAlternativo.length !== 10) return 'El teléfono alternativo debe tener 10 dígitos.';
    }
    if (step === 3) {
      if (!formData.calle.trim()) return 'La calle es obligatoria.';
      if (formData.calle.trim().length > 60) return 'La calle no puede exceder 60 caracteres.';
      if (hasInjectionPattern(formData.calle)) return 'La calle contiene caracteres no permitidos.';

      if (!formData.numeroExterior.trim()) return 'El número exterior es obligatorio.';
      if (formData.numeroExterior.trim().length > 10) return 'El número exterior no puede exceder 10 caracteres.';

      if (formData.numeroInterior && formData.numeroInterior.trim().length > 10) return 'El número interior no puede exceder 10 caracteres.';

      if (!formData.colonia.trim()) return 'La colonia es obligatoria.';
      if (formData.colonia.trim().length > 60) return 'La colonia no puede exceder 60 caracteres.';
      if (hasInjectionPattern(formData.colonia)) return 'La colonia contiene caracteres no permitidos.';

      if (!formData.municipio.trim()) return 'El municipio es obligatorio.';
      if (formData.municipio.trim().length > 50) return 'El municipio no puede exceder 50 caracteres.';
      if (hasInjectionPattern(formData.municipio)) return 'El municipio contiene caracteres no permitidos.';

      if (!formData.estado.trim()) return 'El estado es obligatorio.';
      if (formData.estado.trim().length > 40) return 'El estado no puede exceder 40 caracteres.';
      if (hasInjectionPattern(formData.estado)) return 'El estado contiene caracteres no permitidos.';

      if (formData.codigoPostal.length !== 5) return 'El código postal debe tener 5 dígitos.';
    }
    if (step === 4) {
      if (!formData.ocupacion.trim()) return 'La ocupación es obligatoria.';
      if (formData.ocupacion.length > 80) return 'La ocupación no puede exceder 80 caracteres.';
      if (hasInjectionPattern(formData.ocupacion)) return 'La ocupación contiene caracteres no permitidos.';

      if (!formData.empresa.trim()) return 'La empresa es obligatoria.';
      if (formData.empresa.trim().length > 60) return 'La empresa no puede exceder 60 caracteres.';
      if (hasInjectionPattern(formData.empresa)) return 'La empresa contiene caracteres no permitidos.';

      if (!formData.ingresoMensual || parseFloat(formData.ingresoMensual) <= 0) return 'El ingreso mensual debe ser mayor a cero.';
      if (parseFloat(formData.ingresoMensual) > 100000000) return 'El ingreso mensual excede el límite permitido.';
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep();
    if (err) { setStepError(err); return; }
    setStep((s) => s + 1);
  };

  const handleBack = () => {
    setStepError(null);
    setStep((s) => s - 1);
  };

  const ejecutarRegistroFinal = async () => {
    setLoading(true);
    setStepError(null);
    try {
      const payload = {
        ...formData,
        nombre: sanitizeInput(formData.nombre).trim(),
        segundoNombre: formData.segundoNombre ? sanitizeInput(formData.segundoNombre).trim() : undefined,
        apellidoPaterno: sanitizeInput(formData.apellidoPaterno).trim(),
        apellidoMaterno: formData.apellidoMaterno ? sanitizeInput(formData.apellidoMaterno).trim() : undefined,
        calle: sanitizeInput(formData.calle).trim(),
        numeroExterior: sanitizeInput(formData.numeroExterior).trim(),
        numeroInterior: formData.numeroInterior ? sanitizeInput(formData.numeroInterior).trim() : undefined,
        colonia: sanitizeInput(formData.colonia).trim(),
        municipio: sanitizeInput(formData.municipio).trim(),
        estado: sanitizeInput(formData.estado).trim(),
        ocupacion: sanitizeInput(formData.ocupacion).trim(),
        empresa: sanitizeInput(formData.empresa).trim(),
        correoElectronico: sanitizeInput(formData.correoElectronico).trim().toLowerCase(),
        ingresoMensual: parseFloat(formData.ingresoMensual)
      };
      const data = await authService.register(payload);
      setSuccessData(data);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Error al registrar el expediente. Verifica los datos e intenta nuevamente.';
      setStepError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (step < STEPS.length) {
      handleNext();
      return;
    }
    const err = validateStep();
    if (err) { setStepError(err); return; }

    if (!emailVerified) {
      setLoading(true);
      setStepError(null);
      try {
        const cleanEmail = sanitizeInput(formData.correoElectronico).trim().toLowerCase();
        await authService.sendRegisterEmailCode(cleanEmail);
        setEmailOtp('');
        setEmailVerifyError(null);
        setEmailResendCooldown(60);
        setShowEmailVerifyModal(true);
      } catch (errSend) {
        const msg = errSend?.response?.data?.message || errSend?.message || 'No se pudo enviar el código de verificación al correo.';
        setStepError(msg);
      } finally {
        setLoading(false);
      }
      return;
    }

    await ejecutarRegistroFinal();
  };

  const handleVerifyEmailOtpSubmit = async (e) => {
    e.preventDefault();
    const cleanOtp = emailOtp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setEmailVerifyError('Ingresa el código completo de 6 dígitos');
      return;
    }
    setVerifyingEmail(true);
    setEmailVerifyError(null);
    try {
      const cleanEmail = sanitizeInput(formData.correoElectronico).trim().toLowerCase();
      await authService.verifyRegisterEmailCode(cleanEmail, cleanOtp);
      setEmailVerified(true);
      setShowEmailVerifyModal(false);
      await ejecutarRegistroFinal();
    } catch (err) {
      setEmailVerifyError(err?.response?.data?.message || err?.message || 'El código es incorrecto o ha expirado');
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleResendEmailOtp = async () => {
    if (emailResendCooldown > 0 || verifyingEmail) return;
    setEmailVerifyError(null);
    try {
      const cleanEmail = sanitizeInput(formData.correoElectronico).trim().toLowerCase();
      await authService.sendRegisterEmailCode(cleanEmail);
      setEmailResendCooldown(60);
    } catch (err) {
      setEmailVerifyError(err?.response?.data?.message || 'No se pudo reenviar el código');
    }
  };

  const validateField = (name, value) => {
    const val = value || '';
    switch (name) {
      case 'nombre':
      case 'apellidoPaterno':
        if (!val.trim()) return 'Campo obligatorio.';
        if (val.trim().length < 2) return 'Mínimo 2 caracteres.';
        if (val.trim().length > 15) return `Excede el máximo de 15 caracteres (${val.trim().length}/15).`;
        return '';
      case 'segundoNombre':
      case 'apellidoMaterno':
        if (val.trim().length > 0 && val.trim().length < 2) return 'Mínimo 2 caracteres.';
        if (val.trim().length > 15) return `Excede el máximo de 15 caracteres (${val.trim().length}/15).`;
        return '';
      case 'fechaNacimiento':
        if (!val) return 'Fecha obligatoria.';
        return '';
      case 'curp':
        if (!val) return 'CURP obligatoria.';
        if (val.length > 18) return `Excede el máximo de 18 caracteres (${val.length}/18).`;
        if (val.length !== 18) return `${val.length}/18 caracteres.`;
        if (!validateCurp(val)) return 'Formato CURP inválido.';
        return '';
      case 'rfc':
        if (!val) return 'RFC obligatorio.';
        if (val.length > 13) return `Excede el máximo de 13 caracteres (${val.length}/13).`;
        if (val.length < 12) return `${val.length}/12 caracteres mínimo.`;
        if (!validateRfc(val)) return 'Formato RFC inválido.';
        return '';
      case 'correoElectronico':
        if (!val) return 'Correo obligatorio.';
        if (val.length > 80) return `Excede el máximo de 80 caracteres (${val.length}/80).`;
        if (!validateEmail(val)) return 'Formato inválido (usuario@dominio.com).';
        return '';
      case 'password':
        if (!val) return 'Contraseña obligatoria.';
        if (val.length > 12) return `Excede el máximo de 12 caracteres (${val.length}/12).`;
        if (!validatePassword(val).isValid) return 'Requiere 8-12 caracteres, mayús., minús., núm. y símbolo.';
        return '';
      case 'telefonoMovil':
        if (!val) return 'Teléfono obligatorio.';
        if (val.length > 10) return `Excede el máximo de 10 dígitos (${val.length}/10).`;
        if (val.length !== 10) return `${val.length}/10 dígitos.`;
        return '';
      case 'telefonoAlternativo':
        if (val.length > 10) return `Excede el máximo de 10 dígitos (${val.length}/10).`;
        if (val.length > 0 && val.length !== 10) return `${val.length}/10 dígitos.`;
        return '';
      case 'calle':
        if (!val.trim()) return 'Campo obligatorio.';
        if (val.trim().length > 60) return `Excede el máximo de 60 caracteres (${val.trim().length}/60).`;
        return '';
      case 'numeroExterior':
        if (!val.trim()) return 'Campo obligatorio.';
        if (val.trim().length > 10) return `Excede el máximo de 10 caracteres (${val.trim().length}/10).`;
        return '';
      case 'numeroInterior':
        if (val.trim().length > 10) return `Excede el máximo de 10 caracteres (${val.trim().length}/10).`;
        return '';
      case 'colonia':
        if (!val.trim()) return 'Campo obligatorio.';
        if (val.trim().length > 60) return `Excede el máximo de 60 caracteres (${val.trim().length}/60).`;
        return '';
      case 'municipio':
        if (!val.trim()) return 'Campo obligatorio.';
        if (val.trim().length > 50) return `Excede el máximo de 50 caracteres (${val.trim().length}/50).`;
        return '';
      case 'estado':
        if (!val.trim()) return 'Campo obligatorio.';
        if (val.trim().length > 40) return `Excede el máximo de 40 caracteres (${val.trim().length}/40).`;
        return '';
      case 'codigoPostal':
        if (val.length > 5) return `Excede el máximo de 5 dígitos (${val.length}/5).`;
        if (!val || val.length !== 5) return `${val.length}/5 dígitos.`;
        return '';
      case 'ocupacion':
        if (!val.trim()) return 'Selecciona una ocupación.';
        return '';
      case 'empresa':
        if (!val.trim()) return 'Campo obligatorio.';
        if (val.trim().length > 60) return `Excede el máximo de 60 caracteres (${val.trim().length}/60).`;
        return '';
      case 'ingresoMensual':
        if (!val || parseFloat(val) <= 0) return 'Debe ser mayor a 0.';
        return '';
      default:
        return '';
    }
  };

  const FieldHint = ({ name, optional = false }) => {
    const err = fieldErrors[name];
    const val = formData[name];
    const touched = touchedFields[name];
    if (!val && optional && !touched) return null;
    if (!val && !err && !touched) return null;
    if (err) return (
      <span style={{ fontSize: '0.6875rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.3rem' }}>
        ✕ {err}
      </span>
    );
    if (!val && optional) return null;
    return (
      <span style={{ fontSize: '0.6875rem', color: '#16a34a', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.3rem' }}>
        ✓ Válido
      </span>
    );
  };

  const fieldBorder = (name) => {
    if (!formData[name] && !touchedFields[name]) return {};
    if (!formData[name] && touchedFields[name]) {
      return fieldErrors[name] ? { borderColor: '#ef4444' } : {};
    }
    return { borderColor: fieldErrors[name] ? '#ef4444' : '#16a34a' };
  };

  const isLight = theme === 'light';
  const progress = ((step - 1) / (STEPS.length - 1)) * 100;

  if (successData) {
    return (
      <div className="auth-split-wrapper" style={{ alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div style={{
          maxWidth: '500px',
          width: '100%',
          backgroundColor: 'var(--card-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '20px',
          padding: '3rem 2.5rem',
          textAlign: 'center',
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.08)'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'var(--accent-cyan-bg)',
            border: '2px solid #0284c7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem auto'
          }}>
            <CheckCircle2 size={32} color="#0284c7" />
          </div>

          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            Cuenta Aperturada con Éxito
          </h2>

          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
            Tu expediente KYC ha sido validado y registrado en la infraestructura bancaria de GestoPago Digital.
          </p>

          <div style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '1.25rem',
            textAlign: 'left',
            marginBottom: '2rem'
          }}>
            <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Titular Acreditado
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.15rem' }}>
              {formData.nombre} {formData.apellidoPaterno}
            </div>

            <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginTop: '0.75rem' }}>
              Correo de Acceso
            </div>
            <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0284c7', marginTop: '0.15rem' }}>
              {formData.correoElectronico}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(APP_ROUTES.LOGIN)}
            className="auth-btn-primary"
            style={{ backgroundColor: '#0284c7' }}
          >
            <span>Iniciar Sesión en tu Cuenta</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-split-wrapper">
      <div style={{
        flex: 1.15,
        position: 'relative',
        overflow: 'hidden',
        minHeight: '100vh',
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
              pointerEvents: 'none'
            }}
          >
            <img
              src={img.url}
              alt="GestoPago KYC"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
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
                Onboarding KYC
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
            Al completar tu registro se emitirá tu número de cuenta digital único y el saldo inicial para operar recargas y servicios.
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
              Expediente Digital
            </div>
            <div style={{
              fontSize: '1.15rem',
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.3,
              marginBottom: '0.85rem'
            }}>
              Apertura inmediata con número de cuenta y saldo demo.
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={16} color="#38bdf8" />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#e0f2fe' }}>
                Cumplimiento normativo CNBV / Fintech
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
          <span>Plataforma GestoPago KYC v2</span>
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

      <div className="auth-form-side" style={{ overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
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
            Paso {step} de {STEPS.length} · {STEPS[step - 1].label}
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

        <div style={{ maxWidth: '480px', width: '100%', margin: '0 auto' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '0.75rem',
              gap: '0.5rem'
            }}>
              {STEPS.map((s) => {
                const isCurrent = s.id === step;
                const isPassed = s.id < step;
                return (
                  <div
                    key={s.id}
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      opacity: isCurrent || isPassed ? 1 : 0.45,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      margin: '0 auto 0.25rem auto',
                      backgroundColor: isPassed ? '#10b981' : isCurrent ? '#0284c7' : 'var(--pill-bg)',
                      color: isPassed || isCurrent ? '#ffffff' : 'var(--text-muted)',
                      border: isPassed || isCurrent ? 'none' : '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 800
                    }}>
                      {isPassed ? <CheckCircle2 size={16} /> : s.id}
                    </div>
                    <div style={{
                      fontSize: '0.625rem',
                      fontWeight: isCurrent ? 800 : 600,
                      color: isCurrent ? 'var(--text-primary)' : 'var(--text-muted)',
                      letterSpacing: '-0.01em',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {s.label}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{
              width: '100%',
              height: '4px',
              backgroundColor: 'var(--border-color)',
              borderRadius: '2px',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${progress}%`,
                height: '100%',
                backgroundColor: '#0284c7',
                transition: 'width 0.3s ease'
              }} />
            </div>
          </div>

          <h1 style={{
            fontSize: '1.75rem',
            fontWeight: 900,
            color: 'var(--text-primary)',
            letterSpacing: '-0.03em',
            marginBottom: '0.35rem'
          }}>
            {step === 1 && 'Datos Personales y Fiscales'}
            {step === 2 && 'Seguridad y Acceso'}
            {step === 3 && 'Domicilio Particular'}
            {step === 4 && 'Perfil Ocupacional'}
            {step === 5 && 'Confirma tu Información'}
          </h1>

          <p style={{
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)',
            marginBottom: '1.75rem',
            lineHeight: 1.5
          }}>
            {step === 1 && 'Ingresa tus datos personales, CURP y RFC como aparecen en tu identificación oficial vigente.'}
            {step === 2 && 'Define tu correo y contraseña maestra para autenticar tus operaciones.'}
            {step === 3 && 'Dirección de residencia para el comprobante de domicilio digital.'}
            {step === 4 && 'Declaración de ingresos para cumplimiento de límites transaccionales.'}
            {step === 5 && 'Revisa que todos tus datos sean correctos antes de enviar el código de verificación a tu correo.'}
          </p>

          {stepError && (
            <div className="auth-alert-error">
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{stepError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} onFocus={handleFieldFocus} noValidate>
            {step === 1 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                <div className="auth-input-group">
                  <label className="auth-label">Primer Nombre *</label>
                  <input type="text" name="nombre" className="auth-input auth-input-plain" placeholder="César" value={formData.nombre} onChange={handleChange} style={fieldBorder('nombre')} required />
                  <FieldHint name="nombre" />
                </div>
                <div className="auth-input-group">
                  <label className="auth-label">Segundo Nombre (Opcional)</label>
                  <input type="text" name="segundoNombre" className="auth-input auth-input-plain" placeholder="Fernando" value={formData.segundoNombre} onChange={handleChange} style={fieldBorder('segundoNombre')} />
                  <FieldHint name="segundoNombre" optional />
                </div>
                <div className="auth-input-group">
                  <label className="auth-label">Apellido Paterno *</label>
                  <input type="text" name="apellidoPaterno" className="auth-input auth-input-plain" placeholder="González" value={formData.apellidoPaterno} onChange={handleChange} style={fieldBorder('apellidoPaterno')} required />
                  <FieldHint name="apellidoPaterno" />
                </div>
                <div className="auth-input-group">
                  <label className="auth-label">Apellido Materno</label>
                  <input type="text" name="apellidoMaterno" className="auth-input auth-input-plain" placeholder="Ávalos" value={formData.apellidoMaterno} onChange={handleChange} style={fieldBorder('apellidoMaterno')} />
                  <FieldHint name="apellidoMaterno" optional />
                </div>
                <div className="auth-input-group">
                  <label className="auth-label">Fecha de Nacimiento *</label>
                  <input type="date" name="fechaNacimiento" className="auth-input auth-input-plain" value={formData.fechaNacimiento} onChange={handleChange} style={fieldBorder('fechaNacimiento')} required />
                  <FieldHint name="fechaNacimiento" />
                </div>
                <div className="auth-input-group">
                  <label className="auth-label">Sexo</label>
                  <select name="sexo" className="auth-input auth-input-plain" value={formData.sexo} onChange={handleChange}>
                    <option value="M">Masculino (M)</option>
                    <option value="F">Femenino (F)</option>
                    <option value="X">No Binario (X)</option>
                  </select>
                </div>
                <div className="auth-input-group">
                  <label className="auth-label">Estado Civil</label>
                  <select name="estadoCivil" className="auth-input auth-input-plain" value={formData.estadoCivil} onChange={handleChange}>
                    <option value="SOLTERO">Soltero/a</option>
                    <option value="CASADO">Casado/a</option>
                    <option value="DIVORCIADO">Divorciado/a</option>
                    <option value="VIUDO">Viudo/a</option>
                    <option value="CONCUBINATO">Concubinato</option>
                  </select>
                </div>
                <div className="auth-input-group">
                  <label className="auth-label">Nacionalidad *</label>
                  <select
                    name="nacionalidad"
                    className="auth-input auth-input-plain"
                    value={formData.nacionalidad}
                    onChange={handleChange}
                  >
                    {paisesLista.map((p) => (
                      <option key={p.codigo} value={p.codigo}>
                        {p.nombre} ({p.codigo})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="auth-input-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="auth-label">Entidad de Nacimiento *</label>
                  <select
                    className="auth-input auth-input-plain"
                    value={entidadNacimiento}
                    onChange={(e) => setEntidadNacimiento(e.target.value)}
                    disabled={formData.nacionalidad !== 'MEX'}
                  >
                    {ENTIDADES_NACIMIENTO.map((ent) => (
                      <option key={ent.codigo} value={ent.codigo}>
                        {ent.nombre} ({ent.codigo})
                      </option>
                    ))}
                  </select>
                  <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
                    {formData.nacionalidad !== 'MEX'
                      ? 'Fijada en Nacido en el Extranjero (NE) según nacionalidad para calcular CURP.'
                      : 'Se utiliza como referencia para calcular tu CURP.'}
                  </span>
                </div>

                <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                  <button
                    type="button"
                    onClick={generateDemoFiscalData}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.375rem',
                      padding: '0.4rem 0.85rem',
                      backgroundColor: 'var(--accent-cyan-bg)',
                      border: '1px solid #bae6fd',
                      borderRadius: '8px',
                      color: '#0284c7',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <Sparkles size={14} />
                    <span>Autogenerar CURP y RFC</span>
                  </button>
                </div>

                <div className="auth-input-group">
                  <label className="auth-label">CURP (18 Caracteres) *</label>
                  <input
                    type="text"
                    name="curp"
                    className="auth-input auth-input-plain"
                    placeholder="ABCD000101HDFRRN09"
                    value={formData.curp}
                    onChange={handleCurpChange}
                    style={{ textTransform: 'uppercase', fontFamily: 'monospace', letterSpacing: '0.08em', ...fieldBorder('curp') }}
                    required
                  />
                  <FieldHint name="curp" />
                  <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
                    Sugerida según tus datos; verifícala o ajústala con tu constancia RENAPO.
                  </span>
                </div>

                <div className="auth-input-group">
                  <label className="auth-label">RFC (12 o 13 Caracteres) *</label>
                  <input
                    type="text"
                    name="rfc"
                    className="auth-input auth-input-plain"
                    placeholder="ABCD000101AB1"
                    value={formData.rfc}
                    onChange={handleRfcChange}
                    style={{ textTransform: 'uppercase', fontFamily: 'monospace', letterSpacing: '0.08em', ...fieldBorder('rfc') }}
                    required
                  />
                  <FieldHint name="rfc" />
                  <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
                    Se precalculan los primeros 10 caracteres; completa los 3 dígitos de tu homoclave del SAT.
                  </span>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <div className="auth-input-group">
                  <label className="auth-label">Correo Electrónico *</label>
                  <div className="auth-input-wrapper">
                    <Mail size={16} className="auth-input-icon" />
                    <input type="email" name="correoElectronico" className="auth-input" placeholder="usuario@correo.com" value={formData.correoElectronico} onChange={handleChange} style={fieldBorder('correoElectronico')} required />
                  </div>
                  <FieldHint name="correoElectronico" />
                </div>

                <div className="auth-input-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <label className="auth-label" style={{ marginBottom: 0 }}>Contraseña *</label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      style={{ background: 'none', border: 'none', color: '#0284c7', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                    >
                      {showPassword ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                  <div className="auth-input-wrapper">
                    <Lock size={16} className="auth-input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      className="auth-input"
                      placeholder="Mínimo 8 caracteres"
                      value={formData.password}
                      onChange={handleChange}
                      style={fieldBorder('password')}
                      required
                    />
                  </div>
                  <FieldHint name="password" />
                  {(formData.password.length > 0 || touchedFields.password) && (
                    <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                      {[
                        { label: '8+ chars', ok: pwdAnalysis.hasMinLength },
                        { label: 'Mayúscula', ok: pwdAnalysis.hasUpperCase },
                        { label: 'Minúscula', ok: pwdAnalysis.hasLowerCase },
                        { label: 'Número', ok: pwdAnalysis.hasNumber },
                        { label: 'Símbolo', ok: pwdAnalysis.hasSpecialChar }
                      ].map((req) => (
                        <span key={req.label} style={{
                          fontSize: '0.625rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          backgroundColor: req.ok ? 'var(--accent-cyan-bg)' : 'var(--bg-elevated)',
                          color: req.ok ? '#0284c7' : 'var(--text-muted)',
                          border: `1px solid ${req.ok ? '#bae6fd' : 'var(--border-color)'}`
                        }}>
                          {req.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                  <div className="auth-input-group">
                    <label className="auth-label">Teléfono Móvil (10 Dígitos) *</label>
                    <input type="tel" name="telefonoMovil" className="auth-input auth-input-plain" placeholder="4181111111" value={formData.telefonoMovil} onChange={handlePhoneChange} style={fieldBorder('telefonoMovil')} required />
                    <FieldHint name="telefonoMovil" />
                  </div>
                  <div className="auth-input-group">
                    <label className="auth-label">Teléfono Alternativo</label>
                    <input type="tel" name="telefonoAlternativo" className="auth-input auth-input-plain" placeholder="8441234567" value={formData.telefonoAlternativo} onChange={handlePhoneChange} style={fieldBorder('telefonoAlternativo')} />
                    <FieldHint name="telefonoAlternativo" optional />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                <div className="auth-input-group" style={{ gridColumn: '1 / -1' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <label className="auth-label" style={{ margin: 0 }}>Código Postal *</label>
                    {buscandoCp && (
                      <span style={{ fontSize: '0.75rem', color: '#0284c7', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Loader2 size={12} className="animate-spin" /> Buscando ubicación...
                      </span>
                    )}
                    {cpExito && (
                      <span style={{ fontSize: '0.75rem', color: '#16a34a', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <CheckCircle2 size={12} /> Autocompletado con API Postal
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    name="codigoPostal"
                    className="auth-input auth-input-plain"
                    placeholder="03940 (Ingresa tu CP para autocompletar)"
                    value={formData.codigoPostal}
                    onChange={handlePostalChange}
                    style={fieldBorder('codigoPostal')}
                    required
                  />
                  <FieldHint name="codigoPostal" />
                </div>

                <div className="auth-input-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="auth-label">Calle / Dirección *</label>
                  <input type="text" name="calle" className="auth-input auth-input-plain" placeholder="Av. Revolución" value={formData.calle} onChange={handleChange} style={fieldBorder('calle')} required />
                  <FieldHint name="calle" />
                </div>
                <div className="auth-input-group">
                  <label className="auth-label">Número Exterior *</label>
                  <input type="text" name="numeroExterior" className="auth-input auth-input-plain" placeholder="123" value={formData.numeroExterior} onChange={handleChange} style={fieldBorder('numeroExterior')} required />
                  <FieldHint name="numeroExterior" />
                </div>
                <div className="auth-input-group">
                  <label className="auth-label">Número Interior</label>
                  <input type="text" name="numeroInterior" className="auth-input auth-input-plain" placeholder="4B" value={formData.numeroInterior} onChange={handleChange} style={fieldBorder('numeroInterior')} />
                  <FieldHint name="numeroInterior" optional />
                </div>

                <div className="auth-input-group">
                  <label className="auth-label">Colonia *</label>
                  {coloniasDisponibles.length > 0 ? (
                    <select
                      name="colonia"
                      className="auth-input auth-input-plain"
                      value={formData.colonia}
                      onChange={(e) => {
                        const colVal = e.target.value;
                        const match = itemsCp.find((i) => i.asentamiento === colVal);
                        setFormData((prev) => ({
                          ...prev,
                          colonia: colVal,
                          municipio: match?.municipio || match?.ciudad || prev.municipio
                        }));
                      }}
                      required
                    >
                      {coloniasDisponibles.map((col, idx) => (
                        <option key={idx} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      name="colonia"
                      className="auth-input auth-input-plain"
                      placeholder="Crédito Constructor"
                      value={formData.colonia}
                      onChange={handleChange}
                      style={fieldBorder('colonia')}
                      required
                    />
                  )}
                  <FieldHint name="colonia" />
                </div>

                <div className="auth-input-group">
                  <label className="auth-label">Municipio / Alcaldía *</label>
                  {municipiosDisponibles.length > 0 ? (
                    <select
                      name="municipio"
                      className="auth-input auth-input-plain"
                      value={formData.municipio}
                      onChange={(e) => handleMunicipioSelect(e.target.value)}
                      style={fieldBorder('municipio')}
                      required
                    >
                      {municipiosDisponibles.map((mun, idx) => (
                        <option key={idx} value={mun}>
                          {mun}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input type="text" name="municipio" className="auth-input auth-input-plain" placeholder="Benito Juárez" value={formData.municipio} onChange={handleChange} style={fieldBorder('municipio')} required />
                  )}
                  <FieldHint name="municipio" />
                </div>
                <div className="auth-input-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="auth-label">Estado *</label>
                  {estadosDisponibles.length > 0 ? (
                    <select
                      name="estado"
                      className="auth-input auth-input-plain"
                      value={formData.estado}
                      onChange={(e) => handleEstadoSelect(e.target.value)}
                      style={fieldBorder('estado')}
                      required
                    >
                      {estadosDisponibles.map((est, idx) => (
                        <option key={idx} value={est}>
                          {est}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input type="text" name="estado" className="auth-input auth-input-plain" placeholder="Ciudad de México" value={formData.estado} onChange={handleChange} style={fieldBorder('estado')} required />
                  )}
                  <FieldHint name="estado" />
                </div>
              </div>
            )}

            {step === 4 && (
              <div style={{ display: 'grid', gap: '0.875rem' }}>
                <div className="auth-input-group">
                  <label className="auth-label">Ocupación / Profesión *</label>
                  <select
                    name="ocupacion"
                    className="auth-input auth-input-plain"
                    value={formData.ocupacion}
                    onChange={(e) => {
                      const val = e.target.value;
                      handleChange(e);
                      if (val.includes('Sin trabajo fijo') || val.includes('Informal')) {
                        setFormData((prev) => ({ ...prev, empresa: prev.empresa || 'Sin trabajo fijo' }));
                      } else if (val === 'Estudiante') {
                        setFormData((prev) => ({ ...prev, empresa: prev.empresa || 'Estudiante' }));
                      } else if (val.includes('Hogar')) {
                        setFormData((prev) => ({ ...prev, empresa: prev.empresa || 'Labores del Hogar' }));
                      } else if (val.includes('Jubilado')) {
                        setFormData((prev) => ({ ...prev, empresa: prev.empresa || 'Jubilado / Pensionado' }));
                      }
                    }}
                    required
                  >
                    <option value="">Selecciona tu profesión u ocupación...</option>
                    {OCUPACIONES_CATALOGO.map((oc, idx) => (
                      <option key={idx} value={oc}>
                        {oc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="auth-input-group">
                  <label className="auth-label">Empresa / Empleador *</label>
                  <input
                    type="text"
                    name="empresa"
                    className="auth-input auth-input-plain"
                    placeholder="GestoPago Tech o selecciona una opción rápida"
                    value={formData.empresa}
                    onChange={handleChange}
                    style={fieldBorder('empresa')}
                    required
                  />
                  <FieldHint name="empresa" />
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.45rem' }}>
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, empresa: 'Sin trabajo fijo' }))}
                      style={{
                        padding: '0.25rem 0.65rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: formData.empresa === 'Sin trabajo fijo' ? '#0284c7' : 'var(--bg-base)',
                        color: formData.empresa === 'Sin trabajo fijo' ? '#ffffff' : 'var(--text-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      Sin trabajo fijo
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, empresa: 'Trabajador Independiente' }))}
                      style={{
                        padding: '0.25rem 0.65rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: formData.empresa === 'Trabajador Independiente' ? '#0284c7' : 'var(--bg-base)',
                        color: formData.empresa === 'Trabajador Independiente' ? '#ffffff' : 'var(--text-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      Independiente
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, empresa: 'Estudiante' }))}
                      style={{
                        padding: '0.25rem 0.65rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: formData.empresa === 'Estudiante' ? '#0284c7' : 'var(--bg-base)',
                        color: formData.empresa === 'Estudiante' ? '#ffffff' : 'var(--text-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      Estudiante
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, empresa: 'Labores del Hogar' }))}
                      style={{
                        padding: '0.25rem 0.65rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: formData.empresa === 'Labores del Hogar' ? '#0284c7' : 'var(--bg-base)',
                        color: formData.empresa === 'Labores del Hogar' ? '#ffffff' : 'var(--text-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      Hogar
                    </button>
                  </div>
                </div>

                <div className="auth-input-group">
                  <label className="auth-label">Ingreso Mensual (MXN) *</label>
                  <select
                    name="ingresoMensual"
                    className="auth-input auth-input-plain"
                    value={formData.ingresoMensual}
                    onChange={handleChange}
                    style={fieldBorder('ingresoMensual')}
                    required
                  >
                    <option value="">Selecciona tu rango de sueldo mensual</option>
                    <option value="5000.00">Menos de $5,000 MXN</option>
                    <option value="10000.00">$5,000 - $10,000 MXN</option>
                    <option value="15000.00">$10,001 - $20,000 MXN</option>
                    <option value="30000.00">$20,001 - $35,000 MXN</option>
                    <option value="45000.00">$35,001 - $50,000 MXN</option>
                    <option value="60000.00">Más de $50,000 MXN</option>
                  </select>
                  <FieldHint name="ingresoMensual" />
                </div>
              </div>
            )}

            {step === 5 && (
              <div style={{ display: 'grid', gap: '0.875rem' }}>
                <div style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '1rem 1.15rem',
                  fontSize: '0.8125rem'
                }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
                    Datos Personales y Fiscales
                  </div>
                  <div style={{ display: 'grid', gap: '0.35rem', color: 'var(--text-secondary)' }}>
                    <div><strong>Nombre completo:</strong> {[formData.nombre, formData.segundoNombre, formData.apellidoPaterno, formData.apellidoMaterno].filter(Boolean).join(' ')}</div>
                    <div><strong>Fecha de nacimiento:</strong> {formData.fechaNacimiento} · <strong>Sexo:</strong> {formData.sexo} · <strong>Estado civil:</strong> {formData.estadoCivil}</div>
                    <div><strong>Nacionalidad:</strong> {formData.nacionalidad} · <strong>Entidad nac.:</strong> {ENTIDADES_NACIMIENTO.find((e) => e.codigo === entidadNacimiento)?.nombre || entidadNacimiento}</div>
                    <div><strong>CURP:</strong> <span style={{ fontFamily: 'monospace' }}>{formData.curp}</span></div>
                    <div><strong>RFC:</strong> <span style={{ fontFamily: 'monospace' }}>{formData.rfc}</span></div>
                  </div>
                </div>

                <div style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '1rem 1.15rem',
                  fontSize: '0.8125rem'
                }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
                    Contacto y Acceso
                  </div>
                  <div style={{ display: 'grid', gap: '0.35rem', color: 'var(--text-secondary)' }}>
                    <div><strong>Correo electrónico:</strong> {formData.correoElectronico}</div>
                    <div><strong>Teléfono móvil:</strong> {formData.telefonoMovil}</div>
                    {formData.telefonoAlternativo && <div><strong>Teléfono alternativo:</strong> {formData.telefonoAlternativo}</div>}
                  </div>
                </div>

                <div style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '1rem 1.15rem',
                  fontSize: '0.8125rem'
                }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
                    Domicilio
                  </div>
                  <div style={{ display: 'grid', gap: '0.35rem', color: 'var(--text-secondary)' }}>
                    <div><strong>Dirección:</strong> {formData.calle} #{formData.numeroExterior}{formData.numeroInterior ? ` Int. ${formData.numeroInterior}` : ''}</div>
                    <div><strong>Colonia:</strong> {formData.colonia} · <strong>C.P.:</strong> {formData.codigoPostal}</div>
                    <div><strong>Municipio / Estado:</strong> {formData.municipio}, {formData.estado}</div>
                  </div>
                </div>

                <div style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '1rem 1.15rem',
                  fontSize: '0.8125rem'
                }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
                    Perfil Ocupacional
                  </div>
                  <div style={{ display: 'grid', gap: '0.35rem', color: 'var(--text-secondary)' }}>
                    <div><strong>Ocupación:</strong> {formData.ocupacion}</div>
                    <div><strong>Empresa / Empleador:</strong> {formData.empresa}</div>
                    <div><strong>Ingreso mensual:</strong> ${Number(formData.ingresoMensual || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</div>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.75rem' }}>
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  style={{
                    flex: 1,
                    padding: '0.9rem',
                    backgroundColor: 'var(--pill-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '0.875rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <ArrowLeft size={16} />
                  <span>Anterior</span>
                </button>
              ) : (
                <Link
                  to={APP_ROUTES.LOGIN}
                  style={{
                    flex: 1,
                    padding: '0.9rem',
                    backgroundColor: 'var(--pill-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    color: 'var(--text-secondary)',
                    fontSize: '0.875rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    textDecoration: 'none'
                  }}
                >
                  <ArrowLeft size={16} />
                  <span>Ir al Login</span>
                </Link>
              )}

              {step < STEPS.length ? (
                <button
                  key="btn-next"
                  type="button"
                  onClick={handleNext}
                  className="auth-btn-primary"
                  style={{ flex: 2, backgroundColor: '#0284c7' }}
                >
                  <span>Continuar</span>
                  <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  key="btn-submit"
                  type="button"
                  onClick={handleSubmit}
                  className="auth-btn-primary"
                  style={{ flex: 2, backgroundColor: '#0284c7' }}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                      <span>Procesando...</span>
                    </>
                  ) : (
                    <>
                      <span>Confirmar y Verificar Correo</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              )}
            </div>
          </form>

          <div style={{
            marginTop: '2rem',
            textAlign: 'center',
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)'
          }}>
            ¿Ya tienes una cuenta registrada?{' '}
            <Link
              to={APP_ROUTES.LOGIN}
              style={{
                color: '#0284c7',
                textDecoration: 'none',
                fontWeight: 800
              }}
            >
              Inicia sesión aquí
            </Link>
          </div>
        </div>

        <div style={{
          textAlign: 'center',
          fontSize: '0.6875rem',
          color: 'var(--text-muted)',
          marginTop: '2.5rem'
        }}>
          GestoPago KYC · Verificación de Cédula y RENAPO
        </div>
      </div>

      {showEmailVerifyModal && (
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
            maxWidth: '26rem',
            width: '100%',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: '1.25rem',
            padding: '2rem',
            boxShadow: '0 32px 64px -12px rgba(0,0,0,0.25)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
              <div style={{
                width: '3rem',
                height: '3rem',
                background: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)',
                borderRadius: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                flexShrink: 0
              }}>
                <Mail size={22} />
              </div>
              <div>
                <span style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#0284c7' }}>
                  Paso Final · Verificación
                </span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  Verifica tu Correo
                </h3>
              </div>
            </div>

            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 1rem 0', lineHeight: 1.5 }}>
              Enviamos un código de 6 dígitos a <strong>{formData.correoElectronico}</strong> para confirmar que es correcto.
            </p>

            {emailVerifyError && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'rgba(220,38,38,0.08)',
                border: '1px solid rgba(220,38,38,0.2)',
                borderRadius: '0.625rem',
                padding: '0.65rem 0.85rem',
                marginBottom: '1rem',
                fontSize: '0.8rem',
                color: '#dc2626',
                fontWeight: 500
              }}>
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                <span>{emailVerifyError}</span>
              </div>
            )}

            <form onSubmit={handleVerifyEmailOtpSubmit} noValidate>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                maxLength={6}
                value={emailOtp}
                onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  backgroundColor: 'var(--bg-base)',
                  border: `2px solid ${emailOtp.length === 6 ? '#0284c7' : 'var(--border-color)'}`,
                  borderRadius: '0.75rem',
                  padding: '0.85rem 1rem',
                  fontSize: '2rem',
                  fontWeight: 800,
                  letterSpacing: '0.45em',
                  textAlign: 'center',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  fontFamily: 'monospace',
                  marginBottom: '1.25rem'
                }}
                required
              />

              <button
                type="submit"
                disabled={verifyingEmail || emailOtp.length < 6}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0.75rem',
                  padding: '0.875rem',
                  fontSize: '0.875rem',
                  fontWeight: 700,
                  cursor: (verifyingEmail || emailOtp.length < 6) ? 'not-allowed' : 'pointer',
                  opacity: (verifyingEmail || emailOtp.length < 6) ? 0.55 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                {verifyingEmail ? (
                  <>
                    <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                    <span>Verificando...</span>
                  </>
                ) : (
                  <>
                    <span>Verificar y Aperturar Cuenta</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.1rem' }}>
                <button
                  type="button"
                  onClick={handleResendEmailOtp}
                  disabled={emailResendCooldown > 0 || verifyingEmail}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: emailResendCooldown > 0 ? 'var(--text-muted)' : '#0284c7',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: (emailResendCooldown > 0 || verifyingEmail) ? 'default' : 'pointer',
                    padding: 0
                  }}
                >
                  {emailResendCooldown > 0 ? `Reenviar en ${emailResendCooldown}s` : 'Reenviar código'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEmailVerifyModal(false)}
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
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Register;
