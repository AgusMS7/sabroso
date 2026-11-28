/**
 * Vista de Detalle de Pedido Completamente Renovada
 * Maneja artículos manufacturados, insumos y promociones de forma unificada
 * Con diseño integrado al sistema y manejo correcto de precios/descuentos
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faSearch, faDownload, faSortAlphaDown, faSortAlphaUp, faChartBar, faCalendar, faTruck, faShoppingBag, faCog, faTag, faBoxes, faImage, faGift, faSpinner, faExclamationTriangle, faMapMarkerAlt, faUser } from '@fortawesome/free-solid-svg-icons';

import { notify } from '../../components/Toast/ToastAlert';
import { pedidoService } from '../../API/Services/PedidoService';
import { TipoPromocion } from '../../Interfaces/ABM/Promocion';
import { useAuth0Enhanced } from '../../components/Auth0/Auth0ProviderWithNavigate';
import { requireAuth0Id } from '../../Utils/AuthUtils';

// Tipos de datos unificados
interface PedidoDetallado {
  id: string;
  fechaPedido: string;
  total: string | number;
  estado: string;
  tipoEnvio: string;
  sucursal?: {
    id: string;
    nombre: string;
    horarioApertura: string;
    horarioCierre: string;
    domicilio?: {
      calle: string;
      numero: string;
      localidad: string;
      codigoPostal?: string;
    };
    empresa?: {
      nombre: string;
    };
  };
  cliente?: {
    nombre?: string;
    email?: string;
  };
  domicilio?: {
    calle?: string;
    numero?: number;
    localidad?: string;
  };
  detalles: DetalleItem[];
}

interface DetalleItem {
  id: string;
  cantidad: number;
  subtotal: string | number;
  articuloManufacturado?: {
    id: string;
    denominacion: string;
    precioVenta: number;
    urlImagen?: string;
    descripcion?: string;
    tiempoEstimadoCocina?: number;
  };
  articuloInsumo?: {
    id: string;
    denominacion: string;
    precioCompra: number;
    unidadMedida?: string;
    stockActual?: number;
    urlImagen?: string;
  };
  promocion?: {
    id: string;
    denominacion: string;
    precioPromocional: number;
    tipoPromocion?: TipoPromocion;
    precio?: number;
    urlImagen?: string;
    descripcion?: string;
    detalles?: Array<{
      cantidad: number;
      articulo: string | { precioVenta?: number };
    }>;
  };
}

interface EstadisticasPedido {
  totalArticulos: number;
  totalInsumos: number;
  totalPromociones: number;
  valorTotal: number;
  itemMasCaro: { nombre: string; precio: number } | null;
  itemMasBarato: { nombre: string; precio: number } | null;
}

export const DetallePedidoView: React.FC = () => {
  const { id: pedidoId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth0Enhanced();

  // Estados principales
  const [pedido, setPedido] = useState<PedidoDetallado | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados de filtros y búsqueda
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'manufacturado' | 'insumo' | 'promocion'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'quantity' | 'subtotal'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [, ] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // Cargar datos del pedido
  useEffect(() => {
    if (pedidoId) {
      cargarPedido();
    }
  }, [pedidoId]);

  const cargarPedido = async () => {
    if (!pedidoId) return;

    try {
      setLoading(true);
      setError(null);

      // Obtener auth0Id del usuario autenticado
      const auth0Id = requireAuth0Id(user, isAuthenticated);

      console.log('🔍 Cargando pedido:', pedidoId, 'para usuario:', auth0Id);
      const pedidoData = await pedidoService.getPedidoCompleto(pedidoId, auth0Id);
      console.log('✅ Pedido cargado:', pedidoData);
      console.log('✅ Detalles del pedido:', pedidoData.detalles);

      // El backend devuelve una estructura equivalente a PedidoDetallado
      setPedido(pedidoData as unknown as PedidoDetallado);
    } catch (err: any) {
      console.error('❌ Error al cargar pedido:', err);
      setError(err.message || 'Error al cargar el pedido');
      notify('Error al cargar el pedido', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Funciones utilitarias movidas aquí para evitar error de hoisting
  const getItemType = (detalle: DetalleItem): 'manufacturado' | 'insumo' | 'promocion' => {
    if (detalle.articuloManufacturado) return 'manufacturado';
    if (detalle.articuloInsumo) return 'insumo';
    if (detalle.promocion) return 'promocion';
    return 'manufacturado'; // fallback
  };

  const getItemName = (detalle: DetalleItem): string => {
    if (detalle.articuloManufacturado) return detalle.articuloManufacturado.denominacion;
    if (detalle.articuloInsumo) return detalle.articuloInsumo.denominacion;
    if (detalle.promocion) return detalle.promocion.denominacion;
    return 'Producto desconocido';
  };

  const getItemPrice = (detalle: DetalleItem): number => {
    // Para pedidos ya realizados, usar el precio real pagado (subtotal / cantidad)
    // Esto refleja el precio final con todos los descuentos ya aplicados
    return parseFloat(String(detalle.subtotal)) / detalle.cantidad;
  };

  // Función para obtener información de promoción para mostrar descuentos
  const getPromocionPricing = (detalle: DetalleItem) => {
    if (!detalle.promocion) return null;

    const precioFinal = parseFloat(String(detalle.subtotal)) / detalle.cantidad;
    const promocion = detalle.promocion;

    // Calcular precio original a partir de los artículos incluidos en la promoción
    const precioOriginal = promocion.detalles?.reduce((total, detalle) => {
      const precio = typeof detalle.articulo === 'object' ? detalle.articulo.precioVenta : 0;
      return total + (precio || 0) * detalle.cantidad;
    }, 0) || 0;

    if (promocion.tipoPromocion === 'PRECIO_FIJO') {
      const ahorro = precioOriginal - precioFinal;
      const porcentajeDescuento = precioOriginal > 0 ? (ahorro / precioOriginal) * 100 : 0;

      return {
        precioFinal,
        precioOriginal,
        ahorro,
        porcentajeDescuento: Math.round(porcentajeDescuento),
        tipoPromocion: 'PRECIO_FIJO' as const
      };
    }

    if (promocion.tipoPromocion === 'DESCUENTO' && promocion.precioPromocional) {
      const porcentajeDescuento = promocion.precioPromocional;
      const ahorro = precioOriginal - precioFinal;

      return {
        precioFinal,
        precioOriginal,
        ahorro,
        porcentajeDescuento,
        tipoPromocion: 'DESCUENTO' as const
      };
    }

    return {
      precioFinal,
      precioOriginal,
      ahorro: 0,
      porcentajeDescuento: 0,
      tipoPromocion: promocion.tipoPromocion || 'PRECIO_FIJO' as const
    };
  };

  const getItemImage = (detalle: DetalleItem): string | null => {
    const urls = [
      detalle.articuloManufacturado?.urlImagen,
      detalle.promocion?.urlImagen,
      detalle.articuloInsumo?.urlImagen
    ].filter(Boolean);

    for (const url of urls) {
      // Solo usar URLs de Cloudinary o locales, no las de example.com
      if (url && (url.includes('cloudinary.com') || url.startsWith('/') || url.includes('localhost'))) {
        return url;
      }
    }

    return null; // No hay imagen válida
  };

  const getItemValue = (detalle: DetalleItem, sortBy: string) => {
    switch (sortBy) {
      case 'name': return getItemName(detalle);
      case 'price': return getItemPrice(detalle);
      case 'quantity': return detalle.cantidad;
      case 'subtotal': return parseFloat(String(detalle.subtotal));
      default: return getItemName(detalle);
    }
  };

  // Procesar y filtrar detalles
  const detallesProcesados = useMemo(() => {
    if (!pedido?.detalles) return [];

    let detalles = [...pedido.detalles];

    // Filtrar por término de búsqueda
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      detalles = detalles.filter(detalle => 
        getItemName(detalle).toLowerCase().includes(searchLower)
      );
    }

    // Filtrar por tipo
    if (filterType !== 'all') {
      detalles = detalles.filter(detalle => getItemType(detalle) === filterType);
    }

    // Ordenar
    detalles.sort((a, b) => {
      const aValue = getItemValue(a, sortBy);
      const bValue = getItemValue(b, sortBy);
      
      let result = 0;
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        result = aValue.localeCompare(bValue, 'es');
      } else {
        result = Number(aValue) - Number(bValue);
      }
      
      return sortOrder === 'asc' ? result : -result;
    });

    return detalles;
  }, [pedido, searchTerm, filterType, sortBy, sortOrder]);

  // Estadísticas del pedido
  const estadisticas = useMemo((): EstadisticasPedido => {
    if (!pedido?.detalles) {
      return {
        totalArticulos: 0,
        totalInsumos: 0,
        totalPromociones: 0,
        valorTotal: 0,
        itemMasCaro: null,
        itemMasBarato: null
      };
    }

    let totalArticulos = 0;
    let totalInsumos = 0;
    let totalPromociones = 0;
    let valorTotal = 0;
    let itemMasCaro: { nombre: string; precio: number } | null = null;
    let itemMasBarato: { nombre: string; precio: number } | null = null;

    pedido.detalles.forEach(detalle => {
      const tipo = getItemType(detalle);
      const precio = getItemPrice(detalle);
      const nombre = getItemName(detalle);
      const subtotal = parseFloat(String(detalle.subtotal));

      // Contar por tipo
      switch (tipo) {
        case 'manufacturado':
          totalArticulos++;
          break;
        case 'insumo':
          totalInsumos++;
          break;
        case 'promocion':
          totalPromociones++;
          break;
      }

      valorTotal += subtotal;

      // Encontrar más caro
      if (!itemMasCaro || precio > itemMasCaro.precio) {
        itemMasCaro = { nombre, precio };
      }

      // Encontrar más barato
      if (!itemMasBarato || precio < itemMasBarato.precio) {
        itemMasBarato = { nombre, precio };
      }
    });

    return {
      totalArticulos,
      totalInsumos,
      totalPromociones,
      valorTotal,
      itemMasCaro,
      itemMasBarato
    };
  }, [pedido]);



  const handleSort = (newSortBy: typeof sortBy) => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('asc');
    }
  };

  const handleExportCSV = () => {
    if (!pedido) return;

    const csvContent = [
      ['ID', 'Producto', 'Tipo', 'Cantidad', 'Precio Unitario', 'Subtotal'].join(','),
      ...detallesProcesados.map(detalle => [
        detalle.id,
        `"${getItemName(detalle)}"`,
        getItemType(detalle),
        detalle.cantidad,
        getItemPrice(detalle).toFixed(2),
        parseFloat(String(detalle.subtotal)).toFixed(2)
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `pedido_${pedido.id}_detalle.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };



  // Estados de carga y error
  if (loading) {
    return (
      <div className="min-h-screen bg-dark-surface flex items-center justify-center">
        <div className="text-center">
          <FontAwesomeIcon icon={faSpinner} spin className="text-6xl text-accent-cyan mb-4" />
          <h2 className="text-2xl font-semibold text-text-dark-primary mb-2">
            Cargando detalles del pedido...
          </h2>
          <p className="text-text-dark-secondary">
            Obteniendo la información completa del pedido
          </p>
        </div>
      </div>
    );
  }

  if (error || !pedido) {
    return (
      <div className="min-h-screen bg-dark-surface flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <FontAwesomeIcon icon={faExclamationTriangle} className="text-6xl text-red-400 mb-4" />
          <h2 className="text-2xl font-semibold text-text-dark-primary mb-4">
            Error al cargar el pedido
          </h2>
          <p className="text-text-dark-secondary mb-6">
            {error || 'No se pudo encontrar el pedido solicitado'}
          </p>
          <div className="space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
              Volver
            </button>
            <button
              onClick={cargarPedido}
              className="px-6 py-3 bg-accent-cyan text-dark-surface rounded-lg hover:bg-accent-cyan/90 transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-surface">
      {/* Header con estilo del sistema */}
      <div className="bg-dark-primary shadow-card-dark border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(-1)}
                className="p-3 rounded-lg bg-dark-surface text-text-dark-primary hover:bg-gray-700 transition-colors"
              >
                <FontAwesomeIcon icon={faArrowLeft} className="text-xl" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-text-dark-primary font-display">
                  Detalle del Pedido
                </h1>
                <p className="text-text-dark-secondary mt-1">
                  Información completa del pedido #{pedido.id.slice(-8).toUpperCase()}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowStats(!showStats)}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  showStats 
                    ? 'bg-accent-cyan text-dark-surface' 
                    : 'bg-dark-surface text-text-dark-primary hover:bg-gray-700'
                }`}
              >
                <FontAwesomeIcon icon={faChartBar} className="mr-2" />
                Estadísticas
              </button>
              <button
                onClick={handleExportCSV}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <FontAwesomeIcon icon={faDownload} className="mr-2" />
                Exportar CSV
              </button>
            </div>
          </div>

          {/* Información del pedido */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-dark-surface rounded-xl p-4 shadow-card-dark">
            <div className="flex items-center text-text-dark-secondary text-sm mb-2">
              <FontAwesomeIcon icon={faCalendar} className="mr-2 text-accent-cyan" />
              Fecha del pedido
            </div>
            <div className="text-text-dark-primary font-semibold">
              {new Date(pedido.fechaPedido).toLocaleDateString('es-ES', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </div>
          </div>

          <div className="bg-dark-surface rounded-xl p-4 shadow-card-dark">
            <div className="flex items-center text-text-dark-secondary text-sm mb-2">
              <FontAwesomeIcon icon={faTruck} className="mr-2 text-accent-cyan" />
              Tipo de envío
            </div>
            <div className="text-text-dark-primary font-semibold">
              {pedido.tipoEnvio === 'DELIVERY' ? 'Delivery' : 'Retiro en local'}
            </div>
          </div>

          <div className="bg-dark-surface rounded-xl p-4 shadow-card-dark">
            <div className="flex items-center text-text-dark-secondary text-sm mb-2">
              <FontAwesomeIcon icon={faShoppingBag} className="mr-2 text-accent-cyan" />
              Total de items
            </div>
            <div className="text-text-dark-primary font-semibold">
              {pedido.detalles?.length || 0} productos
            </div>
          </div>
        </div>

        {/* Información de la sucursal */}
        {pedido.sucursal && (
          <div className="mt-6 bg-dark-surface rounded-xl p-4 shadow-card-dark">
            <h3 className="text-lg font-semibold text-text-dark-primary mb-3 flex items-center">
              <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
              Información de la sucursal
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-text-dark-secondary text-sm">Sucursal:</span>
                <p className="text-text-dark-primary font-medium">{pedido.sucursal.nombre}</p>
              </div>
              <div>
                <span className="text-text-dark-secondary text-sm">Horario de atención:</span>
                <p className="text-text-dark-primary font-medium">
                  {pedido.sucursal.horarioApertura} - {pedido.sucursal.horarioCierre}
                </p>
              </div>
              {pedido.sucursal.domicilio && (
                <div className="md:col-span-2">
                  <span className="text-text-dark-secondary text-sm">Dirección de la sucursal:</span>
                  <p className="text-text-dark-primary font-medium">
                    {pedido.sucursal.domicilio.calle} {pedido.sucursal.domicilio.numero}
                    {pedido.sucursal.domicilio.localidad && `, ${pedido.sucursal.domicilio.localidad}`}
                    {pedido.sucursal.domicilio.codigoPostal && ` (CP: ${pedido.sucursal.domicilio.codigoPostal})`}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

          {/* Información del cliente y domicilio */}
          {(pedido.cliente || pedido.domicilio) && (
            <div className="mt-6 bg-dark-surface rounded-xl p-4 shadow-card-dark">
              <h3 className="text-lg font-semibold text-text-dark-primary mb-3 flex items-center">
                <FontAwesomeIcon icon={faUser} className="mr-2 text-accent-cyan" />
                Información del cliente
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pedido.cliente && (
                  <div>
                    <span className="text-text-dark-secondary text-sm">Cliente:</span>
                    <p className="text-text-dark-primary font-medium">
                      {pedido.cliente.nombre || pedido.cliente.email || 'Cliente'}
                    </p>
                  </div>
                )}
                {pedido.domicilio && pedido.tipoEnvio === 'DELIVERY' && (
                  <div>
                    <span className="text-text-dark-secondary text-sm flex items-center">
                      <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-1" />
                      Dirección de entrega:
                    </span>
                    <p className="text-text-dark-primary font-medium">
                      {pedido.domicilio.calle} {pedido.domicilio.numero}
                      {pedido.domicilio.localidad && `, ${pedido.domicilio.localidad}`}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Estadísticas (opcional) */}
      {showStats && (
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-6">
            <h3 className="text-xl font-semibold text-text-dark-primary mb-6 flex items-center">
              <FontAwesomeIcon icon={faChartBar} className="mr-3 text-accent-cyan" />
              Estadísticas del Pedido
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-4 bg-dark-primary rounded-lg">
                <div className="text-2xl font-bold text-blue-400">{estadisticas.totalArticulos}</div>
                <div className="text-sm text-text-dark-secondary">Artículos</div>
              </div>
              <div className="text-center p-4 bg-dark-primary rounded-lg">
                <div className="text-2xl font-bold text-orange-400">{estadisticas.totalInsumos}</div>
                <div className="text-sm text-text-dark-secondary">Insumos</div>
              </div>
              <div className="text-center p-4 bg-dark-primary rounded-lg">
                <div className="text-2xl font-bold text-purple-400">{estadisticas.totalPromociones}</div>
                <div className="text-sm text-text-dark-secondary">Promociones</div>
              </div>
              <div className="text-center p-4 bg-dark-primary rounded-lg">
                <div className="text-2xl font-bold text-accent-cyan">
                  ${estadisticas.valorTotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </div>
                <div className="text-sm text-text-dark-secondary">Total</div>
              </div>
              <div className="text-center p-4 bg-dark-primary rounded-lg">
                <div className="text-2xl font-bold text-green-400">{detallesProcesados.length}</div>
                <div className="text-sm text-text-dark-secondary">Items únicos</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Controles de filtrado */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-dark-surface rounded-xl shadow-card-dark p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            {/* Búsqueda */}
            <div className="relative flex-1 max-w-md">
              <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-dark-secondary" />
              <input
                type="text"
                placeholder="Buscar productos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-dark-primary border border-gray-600 rounded-lg text-text-dark-primary placeholder-text-dark-secondary focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan"
              />
            </div>

            {/* Filtros */}
            <div className="flex items-center space-x-4">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as any)}
                className="px-4 py-3 bg-dark-primary border border-gray-600 rounded-lg text-text-dark-primary focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan"
              >
                <option value="all">Todos los productos</option>
                <option value="manufacturado">Artículos manufacturados</option>
                <option value="insumo">Insumos</option>
                <option value="promocion">Promociones</option>
              </select>

              <div className="flex items-center space-x-2">
                <span className="text-text-dark-secondary text-sm">Ordenar:</span>
                <button
                  onClick={() => handleSort('name')}
                  className={`px-3 py-2 rounded-lg text-sm ${
                    sortBy === 'name' 
                      ? 'bg-accent-cyan text-dark-surface' 
                      : 'bg-dark-primary text-text-dark-primary hover:bg-gray-700'
                  }`}
                >
                  Nombre {sortBy === 'name' && (
                    <FontAwesomeIcon icon={sortOrder === 'asc' ? faSortAlphaDown : faSortAlphaUp} className="ml-1" />
                  )}
                </button>
                <button
                  onClick={() => handleSort('price')}
                  className={`px-3 py-2 rounded-lg text-sm ${
                    sortBy === 'price' 
                      ? 'bg-accent-cyan text-dark-surface' 
                      : 'bg-dark-primary text-text-dark-primary hover:bg-gray-700'
                  }`}
                >
                  Precio {sortBy === 'price' && (
                    <FontAwesomeIcon icon={sortOrder === 'asc' ? faSortAlphaDown : faSortAlphaUp} className="ml-1" />
                  )}
                </button>
                <button
                  onClick={() => handleSort('quantity')}
                  className={`px-3 py-2 rounded-lg text-sm ${
                    sortBy === 'quantity' 
                      ? 'bg-accent-cyan text-dark-surface' 
                      : 'bg-dark-primary text-text-dark-primary hover:bg-gray-700'
                  }`}
                >
                  Cantidad {sortBy === 'quantity' && (
                    <FontAwesomeIcon icon={sortOrder === 'asc' ? faSortAlphaDown : faSortAlphaUp} className="ml-1" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 text-sm text-text-dark-secondary">
            Mostrando {detallesProcesados.length} de {pedido.detalles?.length || 0} items
          </div>
        </div>

        {/* Tabla de productos */}
        {detallesProcesados.length === 0 ? (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-12 text-center border border-border-dark-subtle">
            <div className="text-text-dark-secondary text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-text-dark-primary mb-2">
              No se encontraron productos
            </h3>
            <p className="text-text-dark-secondary">
              {searchTerm.trim() || filterType !== 'all'
                ? 'Intenta ajustar los filtros de búsqueda'
                : 'Este pedido no tiene productos registrados'
              }
            </p>
            {(searchTerm.trim() || filterType !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterType('all');
                }}
                className="mt-4 px-6 py-3 bg-accent-cyan text-dark-surface rounded-lg hover:bg-accent-cyan/90 transition-colors"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="bg-dark-surface rounded-xl border border-border-dark-subtle overflow-hidden shadow-card-dark">
            <table className="min-w-full">
              <thead className="bg-dark-primary border-b border-border-dark-subtle">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-text-dark-primary">Producto</th>
                  <th className="px-6 py-4 text-center font-semibold text-text-dark-primary">Cantidad</th>
                  <th className="px-6 py-4 text-right font-semibold text-text-dark-primary">Precio Unit.</th>
                  <th className="px-6 py-4 text-right font-semibold text-text-dark-primary">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dark-subtle">
                {detallesProcesados.map((detalle) => {
                  const tipo = getItemType(detalle);
                  const nombre = getItemName(detalle);
                  const precio = getItemPrice(detalle);
                  const subtotal = parseFloat(String(detalle.subtotal));
                  const imagen = getItemImage(detalle);

                  const getTypeConfig = () => {
                    switch (tipo) {
                      case 'manufacturado':
                        return {
                          iconColor: 'text-blue-400',
                          badgeColor: 'bg-blue-500/20 text-blue-400',
                          icon: faCog,
                          label: 'Artículo'
                        };
                      case 'insumo':
                        return {
                          iconColor: 'text-orange-400',
                          badgeColor: 'bg-orange-500/20 text-orange-400',
                          icon: faBoxes,
                          label: 'Insumo'
                        };
                      case 'promocion':
                        return {
                          iconColor: 'text-purple-400',
                          badgeColor: 'bg-purple-500/20 text-purple-400',
                          icon: faTag,
                          label: 'Promoción'
                        };
                      default:
                        return {
                          iconColor: 'text-text-dark-secondary',
                          badgeColor: 'bg-gray-500/20 text-gray-400',
                          icon: faImage,
                          label: 'Producto'
                        };
                    }
                  };

                  const config = getTypeConfig();

                  return (
                    <tr key={detalle.id} className="hover:bg-dark-hover/50 transition-colors">
                      <td className="px-6 py-5">
                        <div className="flex items-center space-x-4">
                          {/* Imagen o icono */}
                          <div className="flex-shrink-0">
                            {imagen ? (
                              <img
                                src={imagen}
                                alt={nombre}
                                className="w-14 h-14 rounded-lg object-cover border border-border-dark-subtle shadow-sm"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <div className={`w-14 h-14 rounded-lg bg-dark-primary flex items-center justify-center border border-border-dark-subtle ${imagen ? 'hidden' : ''}`}>
                              <FontAwesomeIcon icon={config.icon} className={`text-lg ${config.iconColor}`} />
                            </div>
                          </div>

                          {/* Información del producto */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <FontAwesomeIcon icon={config.icon} className={`${config.iconColor} text-xs`} />
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.badgeColor} border border-current border-opacity-30`}>
                                {config.label}
                              </span>
                              {tipo === 'promocion' && (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30">
                                  <FontAwesomeIcon icon={faGift} className="mr-1" />
                                  Oferta
                                </span>
                              )}
                            </div>
                            <p className="text-base font-semibold text-text-dark-primary leading-tight">
                              {nombre}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-primary border border-border-dark-subtle text-lg font-bold text-accent-cyan">
                          {detalle.cantidad}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-right">
                        {tipo === 'promocion' ? (
                          (() => {
                            const promocionPricing = getPromocionPricing(detalle);
                            if (promocionPricing && promocionPricing.precioOriginal > 0) {
                              return (
                                <div className="text-right space-y-1">
                                  <div className="text-xs text-text-dark-secondary line-through">
                                    ${promocionPricing.precioOriginal.toFixed(2)}
                                  </div>
                                  <div className="text-sm font-bold text-purple-400">
                                    ${promocionPricing.precioFinal.toFixed(2)}
                                  </div>
                                  <div className="flex items-center justify-end space-x-2 text-xs">
                                    <span className="bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded">
                                      -{promocionPricing.porcentajeDescuento}%
                                    </span>
                                    <span className="text-green-400">
                                      -${promocionPricing.ahorro.toFixed(2)}
                                    </span>
                                  </div>
                                </div>
                              );
                            } else {
                              return (
                                <div className="text-sm font-bold text-purple-400">
                                  ${precio.toFixed(2)}
                                </div>
                              );
                            }
                          })()
                        ) : (
                          <div className="text-sm font-bold text-text-dark-primary">
                            ${precio.toFixed(2)}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className={`text-xl font-bold ${tipo === 'promocion' ? 'text-purple-400' : 'text-accent-cyan'}`}>
                          ${subtotal.toFixed(2)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Total en footer */}
            {pedido && (
              <div className="bg-dark-primary border-t-2 border-accent-cyan px-6 py-5">
                <div className="flex justify-between items-center">
                  <span className="text-xl font-bold text-text-dark-primary">TOTAL DEL PEDIDO:</span>
                  <span className="text-2xl font-bold text-accent-cyan">${Number(pedido.total).toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
