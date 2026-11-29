export const sanitizeInput = (val) => {
  if (typeof val !== 'string') return '';
  return val
    .replace(/\0/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]*>?/gm, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/--|\/\*|\*\//g, '')
    .replace(/[<>'"`]/g, (char) => {
      const entities = {
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;',
        '`': '&#96;'
      };
      return entities[char] || char;
    })
    .trim();
};

export const sanitizeSearch = (val) => {
  if (typeof val !== 'string') return '';
  return val
    .replace(/\0/g, '')
    .replace(/<[^>]*>?/gm, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/[;'"\\]/g, '')
    .trim();
};

export const sanitizeDigits = (val) => {
  if (!val) return '';
  return String(val).replace(/\D/g, '');
};

export const sanitizeAlphanumeric = (val) => {
  if (typeof val !== 'string') return '';
  return val.replace(/[^a-zA-Z0-9\s\-_#]/g, '').trim();
};

export const sanitizeName = (val) => {
  if (typeof val !== 'string') return '';
  return val
    .replace(/\0/g, '')
    .replace(/[^a-zA-ZáéíóúüñÁÉÍÓÚÜÑàèìòùâêîôûäëïöÿçÇ\s\-]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, 80);
};

export const formatTitleCase = (val) => {
  if (!val || typeof val !== 'string') return '';
  return val.replace(/\S+/g, (word) => {
    return word
      .split('-')
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
      .join('-');
  });
};

export const sanitizeEmail = (email) => {
  if (typeof email !== 'string') return '';
  return email
    .replace(/\0/g, '')
    .replace(/<[^>]*>?/gm, '')
    .replace(/\s+/g, '')
    .toLowerCase()
    .trim();
};

export const hasInjectionPattern = (val) => {
  if (typeof val !== 'string') return false;
  const sqlInjectionRegex = /(\b(UNION(\s+ALL)?\s+SELECT|DROP\s+TABLE|ALTER\s+TABLE|TRUNCATE\s+TABLE|DELETE\s+FROM|INSERT\s+INTO|EXEC(\s+XP_|\s+SP_))\b|--|\/\*|\*\/|'\s*(OR|AND)\s*'?\d+'?\s*=\s*'?\d+|;\s*(DROP|DELETE|UPDATE|INSERT)\b)/i;
  const nosqlInjectionRegex = /(\$where|\$regex|\$gt|\$lt|\$ne)\s*:/i;
  return sqlInjectionRegex.test(val) || nosqlInjectionRegex.test(val);
};

export const parseJwt = (token) => {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

export const isJwtExpired = (token) => {
  const decoded = parseJwt(token);
  if (!decoded || typeof decoded.exp !== 'number') return true;
  return decoded.exp * 1000 <= Date.now();
};

export const getTimeUntilJwtExpiry = (token) => {
  const decoded = parseJwt(token);
  if (!decoded || typeof decoded.exp !== 'number') return 0;
  const remaining = decoded.exp * 1000 - Date.now();
  return remaining > 0 ? remaining : 0;
};

export const validateEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  const regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return regex.test(email.trim()) && email.length <= 100;
};

export const validatePhone = (phone) => {
  if (!phone) return false;
  return /^\d{10}$/.test(sanitizeDigits(phone));
};

export const validateCurp = (curp) => {
  if (!curp || typeof curp !== 'string') return false;
  return /^[A-Z]{4}\d{6}[HM][A-Z]{5}[0-9A-Z]\d$/.test(curp.trim().toUpperCase());
};

export const validateRfc = (rfc) => {
  if (!rfc || typeof rfc !== 'string') return false;
  return /^([A-ZÃ‘&]{3,4}) ?(?:- ?)?(\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])) ?(?:- ?)?([A-Z\d]{2})([A\d])$/.test(rfc.trim().toUpperCase());
};

export const validatePassword = (pwd) => {
  const password = pwd || '';
  const hasMinLength = password.length >= 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[@#$%^&+=!_\-#.*?]/.test(password);

  const isValid = hasMinLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar;

  return {
    isValid,
    hasMinLength,
    hasUpperCase,
    hasLowerCase,
    hasNumber,
    hasSpecialChar
  };
};

export const evaluatePasswordStrength = (pwd) => {
  if (!pwd || typeof pwd !== 'string') {
    return { valid: false, score: 0, label: 'Muy debil', errors: ['La contrasena es obligatoria'] };
  }

  const errors = [];
  let score = 0;

  if (pwd.length >= 8) score++;
  else errors.push('Minimo 8 caracteres');

  if (/[A-Z]/.test(pwd)) score++;
  else errors.push('Al menos una letra mayuscula');

  if (/[a-z]/.test(pwd)) score++;
  else errors.push('Al menos una letra minuscula');

  if (/[0-9]/.test(pwd)) score++;
  else errors.push('Al menos un numero');

  if (/[@#$%^&+=!_\-#.*?]/.test(pwd)) score++;
  else errors.push('Al menos un caracter especial');

  const labels = ['Muy debil', 'Debil', 'Aceptable', 'Buena', 'Fuerte'];
  const label = labels[Math.min(score, 4)] || 'Muy debil';

  return {
    valid: score === 5,
    score,
    label,
    errors
  };
};

export const checkRateLimitLock = (key, maxAttempts = 5, lockDurationSeconds = 30) => {
  try {
    const data = JSON.parse(sessionStorage.getItem(`rate_limit_${key}`) || '{}');
    const now = Date.now();

    if (data.lockedUntil && now < data.lockedUntil) {
      const remainingSeconds = Math.ceil((data.lockedUntil - now) / 1000);
      return { locked: true, remainingSeconds };
    }

    if (data.lockedUntil && now >= data.lockedUntil) {
      sessionStorage.removeItem(`rate_limit_${key}`);
      return { locked: false, remainingSeconds: 0 };
    }

    return { locked: false, remainingSeconds: 0 };
  } catch {
    return { locked: false, remainingSeconds: 0 };
  }
};

export const recordFailedAttempt = (key, maxAttempts = 5, lockDurationSeconds = 30) => {
  try {
    const data = JSON.parse(sessionStorage.getItem(`rate_limit_${key}`) || '{}');
    const now = Date.now();
    const attempts = (data.attempts || 0) + 1;

    if (attempts >= maxAttempts) {
      const lockedUntil = now + lockDurationSeconds * 1000;
      sessionStorage.setItem(`rate_limit_${key}`, JSON.stringify({ attempts, lockedUntil }));
      return { locked: true, remainingSeconds: lockDurationSeconds };
    }

    sessionStorage.setItem(`rate_limit_${key}`, JSON.stringify({ attempts, lockedUntil: null }));
    return { locked: false, remainingSeconds: 0 };
  } catch {
    return { locked: false, remainingSeconds: 0 };
  }
};

export const resetRateLimit = (key) => {
  try {
    sessionStorage.removeItem(`rate_limit_${key}`);
  } catch {}
};

export const loginRateLimiter = {
  checkRateLimit() {
    const status = checkRateLimitLock('auth_login', 5, 30);
    if (status.locked) {
      return {
        allowed: false,
        message: `Demasiados intentos fallidos. Intente nuevamente en ${status.remainingSeconds} segundos.`
      };
    }
    return { allowed: true };
  },
  recordFailedAttempt() {
    return recordFailedAttempt('auth_login', 5, 30);
  },
  reset() {
    resetRateLimit('auth_login');
  }
};

export const pinRateLimiter = {
  checkRateLimit(key = 'default') {
    const status = checkRateLimitLock(`pin_auth_${key}`, 5, 1800);
    if (status.locked) {
      const minutes = Math.max(1, Math.ceil(status.remainingSeconds / 60));
      return {
        allowed: false,
        remainingMinutes: minutes,
        message: `Ha superado el maximo de 5 intentos fallidos de contrasena o PIN de autorizacion. Podra intentar nuevamente en ${minutes} minutos por seguridad.`
      };
    }
    return { allowed: true, remainingMinutes: 0 };
  },
  recordFailedAttempt(key = 'default') {
    const result = recordFailedAttempt(`pin_auth_${key}`, 5, 1800);
    if (result.locked) {
      const minutes = Math.max(1, Math.ceil(result.remainingSeconds / 60));
      return {
        locked: true,
        remainingMinutes: minutes,
        message: `Ha superado el maximo de 5 intentos fallidos de contrasena o PIN de autorizacion. Podra intentar nuevamente en ${minutes} minutos por seguridad.`
      };
    }
    return { locked: false, remainingMinutes: 0 };
  },
  reset(key = 'default') {
    resetRateLimit(`pin_auth_${key}`);
  }
};
