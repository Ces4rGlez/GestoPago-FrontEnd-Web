export const formatCurrency = (val) => {
  const num = Number(val);
  if (isNaN(num)) return '$0.00 MXN';
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  }).format(num);
};

export const formatDate = (dateString) => {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(date);
  } catch (e) {
    return dateString;
  }
};

export const formatDateTime = formatDate;

export const formatAccountNumber = (account) => {
  if (!account) return 'No disponible';
  return String(account).trim();
};

export const maskAccountNumber = (account) => {
  if (!account) return '****';
  const str = String(account).trim();
  if (str.length <= 4) return str;
  return `**** **** ${str.slice(-4)}`;
};

export const maskPhone = (phone) => {
  if (!phone) return '****';
  const clean = String(phone).replace(/\D/g, '');
  if (clean.length !== 10) return phone;
  return `${clean.slice(0, 2)}****${clean.slice(-4)}`;
};

export const maskEmail = (email) => {
  if (!email || !email.includes('@')) return '****';
  const [user, domain] = email.split('@');
  if (user.length <= 2) return `${user[0]}***@${domain}`;
  return `${user[0]}***${user[user.length - 1]}@${domain}`;
};

export const getUserInitials = (name) => {
  if (!name || typeof name !== 'string') return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

export const getInitials = getUserInitials;
