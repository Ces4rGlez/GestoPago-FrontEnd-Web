import React from 'react';
import { NavLink } from 'react-router-dom';
import { ShieldCheck, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks';
import { APP_ROUTES } from '../../constants';

export const Navbar = () => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const isLight = theme === 'light';
  const esAdmin = user?.rol === 'ADMIN' || user?.correoElectronico === 'admin@gestopago.com';

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 50,
      backgroundColor: 'var(--header-bg)',
      borderBottom: '1px solid var(--border-color)',
      backdropFilter: 'blur(16px)',
      boxShadow: isLight ? '0 4px 20px -5px rgba(0, 0, 0, 0.05)' : '0 4px 20px -5px rgba(0, 0, 0, 0.3)',
      transition: 'all 0.25s ease'
    }}>
      <div style={{
        maxWidth: '1440px',
        margin: '0 auto',
        padding: '0 2rem',
        height: '76px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '2.5rem' }}>
          <NavLink
            to={esAdmin ? APP_ROUTES.ADMIN : APP_ROUTES.DASHBOARD}
            style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', textDecoration: 'none' }}
          >
            <div style={{
              width: '42px',
              height: '42px',
              backgroundColor: '#0284c7',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 8px 16px -4px rgba(2, 132, 199, 0.4)',
              flexShrink: 0
            }}>
              <ShieldCheck size={24} />
            </div>
            <div>
              <div style={{
                fontSize: '1.15rem',
                fontWeight: 900,
                letterSpacing: '-0.025em',
                color: 'var(--text-primary)',
                lineHeight: 1.15,
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem'
              }}>
                <span>GestoPago</span>
                <span style={{
                  fontSize: '0.625rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  padding: '0.15rem 0.45rem',
                  borderRadius: '4px',
                  backgroundColor: 'var(--accent-cyan-bg)',
                  color: 'var(--accent-cyan)',
                  border: '1px solid var(--border-color)'
                }}>PRO</span>
              </div>
              <div style={{
                fontSize: '0.7rem',
                color: 'var(--text-muted)',
                fontWeight: 600,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                marginTop: '0.1rem'
              }}>
                Plataforma Financiera Digital
              </div>
            </div>
          </NavLink>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '2.5rem' }}>
            {!esAdmin && (
              <>
                <NavLink
                  to={APP_ROUTES.DASHBOARD}
                  style={({ isActive }) => ({
                    textDecoration: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                    borderBottom: isActive ? '2px solid #0284c7' : '2px solid transparent',
                    paddingBottom: '0.35rem',
                    transition: 'all 0.18s ease',
                    display: 'inline-flex',
                    alignItems: 'center'
                  })}
                >
                  Comercio
                </NavLink>

                <NavLink
                  to={APP_ROUTES.PROFILE}
                  style={({ isActive }) => ({
                    textDecoration: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                    borderBottom: isActive ? '2px solid #0284c7' : '2px solid transparent',
                    paddingBottom: '0.35rem',
                    transition: 'all 0.18s ease',
                    display: 'inline-flex',
                    alignItems: 'center'
                  })}
                >
                  Mi Perfil
                </NavLink>
              </>
            )}

            {esAdmin && (
              <NavLink
                to={APP_ROUTES.ADMIN}
                style={({ isActive }) => ({
                  textDecoration: 'none',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: isActive ? '#0284c7' : 'var(--text-muted)',
                  borderBottom: isActive ? '2px solid #0284c7' : '2px solid transparent',
                  paddingBottom: '0.35rem',
                  transition: 'all 0.18s ease',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                })}
              >
                <span>Panel de Control</span>
                <span style={{
                  fontSize: '0.5625rem',
                  fontWeight: 900,
                  padding: '0.1rem 0.35rem',
                  borderRadius: '4px',
                  backgroundColor: 'rgba(2, 132, 199, 0.15)',
                  color: '#0284c7',
                  border: '1px solid rgba(2, 132, 199, 0.3)'
                }}>ADMIN</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={toggleTheme}
            style={{
              width: '38px',
              height: '38px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--pill-bg)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              borderRadius: '10px',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            title={isLight ? 'Cambiar a Modo Oscuro' : 'Cambiar a Modo Claro'}
            aria-label={isLight ? 'Cambiar a Modo Oscuro' : 'Cambiar a Modo Claro'}
          >
            {isLight ? <Moon size={18} color="#0284c7" /> : <Sun size={18} color="#fbbf24" />}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
