import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, Smartphone, Zap, ArrowRight, RefreshCw, AlertCircle,
  ChevronLeft, ChevronRight, Tag, CheckCircle2, Shield, Info
} from 'lucide-react';
import { commerceService } from '../../services';
import { formatCurrency, sanitizeSearch } from '../../utils';
import { API_ENDPOINTS } from '../../constants';

export const Catalog = ({ onSelectProduct, initialFilter, selectedProductId }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState(initialFilter || 'ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  useEffect(() => {
    if (initialFilter) {
      setActiveFilter(initialFilter);
      setCurrentPage(1);
    }
  }, [initialFilter]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await commerceService.getProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'No fue posible cargar el catálogo de productos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeFilter, pageSize]);

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const isRecarga = item.tipoFront === 1;
      const isServicio = item.tipoFront === 2;

      let matchesCategory = true;
      if (activeFilter === 'RECARGAS') {
        matchesCategory = isRecarga;
      } else if (activeFilter === 'SERVICIOS') {
        matchesCategory = isServicio;
      }

      const query = searchQuery.trim().toLowerCase();
      const name = (item.producto || '').toLowerCase();
      const service = (item.servicio || '').toLowerCase();
      const legend = (item.legend || '').toLowerCase();

      const matchesSearch =
        !query ||
        name.includes(query) ||
        service.includes(query) ||
        legend.includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [products, activeFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + pageSize);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 400, behavior: 'smooth' });
    }
  };

  return (
    <div>
      <div style={{
        backgroundColor: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        borderRadius: '16px',
        padding: '1.25rem 1.5rem',
        marginBottom: '2rem',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        boxShadow: '0 4px 20px -5px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setActiveFilter('ALL')}
            style={{
              padding: '0.55rem 1.15rem',
              fontSize: '0.8125rem',
              fontWeight: 700,
              borderRadius: '9px',
              border: activeFilter === 'ALL' ? '1px solid #0284c7' : '1px solid var(--border-color)',
              backgroundColor: activeFilter === 'ALL' ? 'var(--accent-cyan-bg)' : 'var(--pill-bg)',
              color: activeFilter === 'ALL' ? '#0284c7' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            Todos ({products.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('RECARGAS')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.55rem 1.15rem',
              fontSize: '0.8125rem',
              fontWeight: 700,
              borderRadius: '9px',
              border: activeFilter === 'RECARGAS' ? '1px solid #0284c7' : '1px solid var(--border-color)',
              backgroundColor: activeFilter === 'RECARGAS' ? 'var(--accent-cyan-bg)' : 'var(--pill-bg)',
              color: activeFilter === 'RECARGAS' ? '#0284c7' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Smartphone size={15} />
            <span>Recargas Móviles</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('SERVICIOS')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.55rem 1.15rem',
              fontSize: '0.8125rem',
              fontWeight: 700,
              borderRadius: '9px',
              border: activeFilter === 'SERVICIOS' ? '1px solid #0284c7' : '1px solid var(--border-color)',
              backgroundColor: activeFilter === 'SERVICIOS' ? 'var(--accent-cyan-bg)' : 'var(--pill-bg)',
              color: activeFilter === 'SERVICIOS' ? '#0284c7' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Zap size={15} />
            <span>Pago de Servicios</span>
          </button>
        </div>

        <div style={{ position: 'relative', flex: '1', minWidth: '260px', maxWidth: '420px' }}>
          <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Buscar por servicio, empresa o producto..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(sanitizeSearch(e.target.value))}
            style={{
              width: '100%',
              backgroundColor: 'var(--input-bg)',
              border: '1px solid var(--input-border)',
              borderRadius: '10px',
              padding: '0.65rem 1rem 0.65rem 2.5rem',
              fontSize: '0.8125rem',
              color: 'var(--text-primary)',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        </div>
      </div>

      {loading && (
        <div style={{ padding: '5rem 0', textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw size={26} style={{ animation: 'spin 1s linear infinite', marginBottom: '0.75rem' }} />
          <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>Cargando catálogo oficial GestoPago...</p>
        </div>
      )}

      {error && !loading && (
        <div style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid #ef4444',
          borderRadius: '12px',
          padding: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#ef4444',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <AlertCircle size={22} />
            <span style={{ fontSize: '0.875rem' }}>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchProducts}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: 'var(--card-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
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

      {!loading && !error && filteredProducts.length === 0 && (
        <div style={{
          padding: '4rem 2rem',
          textAlign: 'center',
          backgroundColor: 'var(--card-bg)',
          border: '1px solid var(--card-border)',
          borderRadius: '16px',
          color: 'var(--text-muted)'
        }}>
          <Search size={32} style={{ marginBottom: '0.75rem', opacity: 0.3 }} />
          <p style={{ fontSize: '1rem', color: 'var(--text-primary)', fontWeight: 700, marginBottom: '0.25rem' }}>
            No se encontraron coincidencias
          </p>
          <p style={{ fontSize: '0.8125rem' }}>
            Intenta ajustando el término de búsqueda o cambiando la categoría.
          </p>
        </div>
      )}

      {!loading && !error && filteredProducts.length > 0 && (
        <>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1.25rem',
            fontSize: '0.75rem',
            color: 'var(--text-muted)'
          }}>
            <span>
              Mostrando {startIndex + 1} - {Math.min(startIndex + pageSize, filteredProducts.length)} de {filteredProducts.length} productos
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>Por página:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                style={{
                  backgroundColor: 'var(--input-bg)',
                  border: '1px solid var(--input-border)',
                  color: 'var(--text-primary)',
                  padding: '0.25rem 0.5rem',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value={12}>12</option>
                <option value={24}>24</option>
                <option value={48}>48</option>
              </select>
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: '1.25rem',
            marginBottom: '2rem'
          }}>
            {paginatedProducts.map((prod) => {
              const isRecarga = prod.tipoFront === 1;
              const numPrecio = parseFloat(prod.precio);
              const hasFixedPrice = !isNaN(numPrecio) && numPrecio > 0;
              const isSelected = selectedProductId && selectedProductId === prod.idProducto;

              return (
                <div
                  key={prod.idProducto}
                  onClick={() => onSelectProduct(prod)}
                  style={{
                    backgroundColor: 'var(--card-bg)',
                    border: isSelected ? '2px solid #0284c7' : '1px solid var(--card-border)',
                    borderRadius: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '290px',
                    boxShadow: isSelected
                      ? '0 0 0 3px rgba(2, 132, 199, 0.2), 0 12px 28px -6px rgba(2, 132, 199, 0.2)'
                      : '0 4px 16px -2px rgba(0,0,0,0.05)',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#0284c7';
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0 16px 32px -8px rgba(2, 132, 199, 0.18)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = isSelected ? '#0284c7' : 'var(--card-border)';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = isSelected
                      ? '0 0 0 3px rgba(2, 132, 199, 0.2), 0 12px 28px -6px rgba(2, 132, 199, 0.2)'
                      : '0 4px 16px -2px rgba(0,0,0,0.05)';
                  }}
                >
                  <div style={{
                    position: 'relative',
                    width: '100%',
                    height: '110px',
                    backgroundColor: '#ffffff',
                    backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(2, 132, 199, 0.04) 0%, rgba(248, 250, 252, 0.8) 100%)',
                    borderBottom: '1px solid #f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '12px 20px'
                  }}>
                    <img
                      src={API_ENDPOINTS.GESTO_PAGO.SERVICE_LOGO(prod.idServicio)}
                      alt={prod.servicio || prod.producto}
                      loading="lazy"
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.06))'
                      }}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextElementSibling) {
                          e.currentTarget.nextElementSibling.style.display = 'flex';
                        }
                      }}
                    />
                    <div style={{
                      display: 'none',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      color: isRecarga ? '#0284c7' : '#0d9488'
                    }}>
                      {isRecarga ? <Smartphone size={32} /> : <Zap size={32} />}
                      <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>{prod.servicio}</span>
                    </div>

                    <span style={{
                      position: 'absolute',
                      top: '10px',
                      right: '12px',
                      fontSize: '0.625rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      backgroundColor: isRecarga ? 'rgba(2, 132, 199, 0.12)' : 'rgba(13, 148, 136, 0.12)',
                      color: isRecarga ? '#0284c7' : '#0d9488',
                      border: `1px solid ${isRecarga ? 'rgba(2, 132, 199, 0.25)' : 'rgba(13, 148, 136, 0.25)'}`,
                      borderRadius: '6px',
                      padding: '0.2rem 0.55rem',
                      backdropFilter: 'blur(4px)'
                    }}>
                      {isRecarga ? 'Recarga Móvil' : 'Servicio Digital'}
                    </span>
                  </div>

                  <div style={{
                    padding: '1.25rem 1.4rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    flex: 1
                  }}>
                    <div>
                      <div style={{
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        marginBottom: '0.25rem'
                      }}>
                        {prod.servicio || 'Proveedor Autorizado'}
                      </div>

                      <h4 style={{
                        fontSize: '1.05rem',
                        fontWeight: 800,
                        color: 'var(--text-primary)',
                        marginBottom: '0.45rem',
                        lineHeight: 1.35
                      }}>
                        {prod.producto}
                      </h4>

                      {prod.legend && (
                        <p style={{
                          fontSize: '0.78125rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.5,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          margin: 0
                        }}>
                          {prod.legend}
                        </p>
                      )}
                    </div>

                    <div style={{
                      borderTop: '1px solid var(--border-subtle)',
                      paddingTop: '1rem',
                      marginTop: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem'
                    }}>
                      <div>
                        <div style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                          {hasFixedPrice ? 'Costo Fijo' : 'Tarifa'}
                        </div>
                        <div style={{ fontSize: '1.15rem', fontWeight: 800, color: hasFixedPrice ? 'var(--success-text)' : 'var(--text-primary)' }}>
                          {hasFixedPrice ? formatCurrency(numPrecio) : 'Monto Variable'}
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          padding: '0.55rem 1rem',
                          backgroundColor: '#0284c7',
                          borderRadius: '8px',
                          color: '#ffffff',
                          fontSize: '0.78125rem',
                          fontWeight: 700,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <span>{isRecarga ? 'Recargar' : 'Pagar'}</span>
                        <ArrowRight size={13} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              marginTop: '2rem',
              paddingTop: '1.5rem',
              borderTop: '1px solid var(--border-color)'
            }}>
              <button
                type="button"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  padding: '0.5rem 1rem',
                  backgroundColor: 'var(--card-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  color: currentPage === 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                }}
              >
                <ChevronLeft size={14} />
                <span>Anterior</span>
              </button>

              <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                Página <strong style={{ color: 'var(--text-primary)' }}>{currentPage}</strong> de <strong style={{ color: 'var(--text-primary)' }}>{totalPages}</strong>
              </span>

              <button
                type="button"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  padding: '0.5rem 1rem',
                  backgroundColor: 'var(--card-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  color: currentPage === totalPages ? 'var(--text-muted)' : 'var(--text-primary)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
                }}
              >
                <span>Siguiente</span>
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Catalog;
