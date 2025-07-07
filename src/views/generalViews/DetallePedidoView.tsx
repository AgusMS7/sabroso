/**
 * Componente principal para mostrar detalles completos de un pedido
 * Soporte completo para artículos manufacturados, insumos y promociones
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faArrowLeft, 
  faSearch, 
  faFilter, 
  faDownload, 
  faSortAlphaDown, 
  faSortAlphaUp,
  faChartBar,
  faCalendar,
  faTruck,
  faShoppingBag
} from '@fortawesome/free-solid-svg-icons';

import { DetallePedidoService } from '../../Services/DetallePedidoService';
import { 
  ResumenPedido, 
  DetallePedidoCompleto, 
  TipoProductoPedido, 
  FiltrosDetallePedido 
} from '../../Interfaces/PedidoDetalle';
import { ArticuloManufacturadoDetalle } from '../../components/PedidoDetalle/ArticuloManufacturadoDetalle';
import { InsumoDetalle } from '../../components/PedidoDetalle/InsumoDetalle';
import { PromocionDetalle } from '../../components/PedidoDetalle/PromocionDetalle';
import { notify } from '../../components/Toast/ToastAlert';
import { Loader } from '../../components/Loader/Loader';

export const DetallePedidoView: React.FC = () => {
  const { id: pedidoId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const detallePedidoService = DetallePedidoService.getInstance();

  // Estados principales
  const [resumenPedido, setResumenPedido] = useState<ResumenPedido | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados de filtros y búsqueda
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [filtros, setFiltros] = useState<FiltrosDetallePedido>({});
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [ordenamiento, setOrdenamiento] = useState<{
    criterio: 'nombre' | 'precio' | 'cantidad' | 'subtotal' | 'tipo';
    direccion: 'asc' | 'desc';
  }>({ criterio: 'nombre', direccion: 'asc' });

  // Estados de vista
  const [vistaActual, setVistaActual] = useState<'lista' | 'grupos'>('lista');
  const [mostrarEstadisticas, setMostrarEstadisticas] = useState(false);

  // Cargar datos del pedido
  useEffect(() => {
    if (pedidoId) {
      cargarDetallePedido();
    }
  }, [pedidoId]);

  const cargarDetallePedido = async () => {
    if (!pedidoId) return;

    try {
      setLoading(true);
      setError(null);
      
      const resumen = await detallePedidoService.obtenerDetallesPedido(pedidoId);
      setResumenPedido(resumen);
    } catch (err: any) {
      console.error('Error al cargar detalle del pedido:', err);
      setError(err.message || 'Error al cargar los detalles del pedido');
      notify('Error al cargar los detalles del pedido', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Detalles filtrados y ordenados
  const detallesProcesados = useMemo(() => {
    if (!resumenPedido) return [];

    let detalles = [...resumenPedido.detalles];

    // Aplicar búsqueda
    if (terminoBusqueda.trim()) {
      detalles = detallePedidoService.buscarEnDetalles(detalles, terminoBusqueda);
    }

    // Aplicar filtros
    if (Object.keys(filtros).length > 0) {
      detalles = detallePedidoService.filtrarDetalles(detalles, filtros);
    }

    // Aplicar ordenamiento
    detalles = detallePedidoService.ordenarDetalles(
      detalles, 
      ordenamiento.criterio, 
      ordenamiento.direccion
    );

    return detalles;
  }, [resumenPedido, terminoBusqueda, filtros, ordenamiento]);

  // Detalles agrupados por tipo
  const detallesAgrupados = useMemo(() => {
    if (!resumenPedido) return {};
    return detallePedidoService.agruparPorTipo(detallesProcesados);
  }, [detallesProcesados]);

  // Handlers
  const handleFiltroTipo = (tipos: TipoProductoPedido[]) => {
    setFiltros(prev => ({ ...prev, tipoProducto: tipos.length > 0 ? tipos : undefined }));
  };

  const handleFiltroPrecios = (min: number, max: number) => {
    setFiltros(prev => ({ 
      ...prev, 
      rangoPrecios: min > 0 || max < Infinity ? { min, max } : undefined 
    }));
  };

  const handleOrdenamiento = (criterio: typeof ordenamiento.criterio) => {
    setOrdenamiento(prev => ({
      criterio,
      direccion: prev.criterio === criterio && prev.direccion === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleExportarCSV = () => {
    if (!resumenPedido) return;
    detallePedidoService.exportarACSV(
      detallesProcesados, 
      `detalle-pedido-${resumenPedido.id}`
    );
    notify('Archivo CSV descargado exitosamente', 'success');
  };

  const renderDetalle = (detalle: DetallePedidoCompleto) => {
    const key = detalle.id;
    const commonProps = {
      cantidad: detalle.cantidad,
      subtotal: detalle.subtotal,
      className: 'mb-4'
    };

    if (detalle.articuloManufacturado) {
      return (
        <ArticuloManufacturadoDetalle
          key={key}
          articulo={detalle.articuloManufacturado}
          {...commonProps}
        />
      );
    }

    if (detalle.articuloInsumo) {
      return (
        <InsumoDetalle
          key={key}
          insumo={detalle.articuloInsumo}
          {...commonProps}
        />
      );
    }

    if (detalle.promocion) {
      return (
        <PromocionDetalle
          key={key}
          promocion={detalle.promocion}
          {...commonProps}
        />
      );
    }

    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader texto="Cargando detalles de pedidos..." />
      </div>
    );
  }

  if (error || !resumenPedido) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error al cargar el pedido</h2>
          <p className="text-gray-600 mb-4">{error || 'No se pudo encontrar el pedido'}</p>
          <button
            onClick={() => navigate(-1)}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
            Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header del pedido */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(-1)}
                className="text-gray-600 hover:text-gray-900 transition-colors"
              >
                <FontAwesomeIcon icon={faArrowLeft} className="text-xl" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Detalle del Pedido #{resumenPedido.id.slice(-8)}
                </h1>
                <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                  <span className="flex items-center">
                    <FontAwesomeIcon icon={faCalendar} className="mr-1" />
                    {new Date(resumenPedido.fechaPedido).toLocaleDateString()}
                  </span>
                  <span className="flex items-center">
                    <FontAwesomeIcon icon={faTruck} className="mr-1" />
                    {resumenPedido.tipoEnvio === 'DELIVERY' ? 'Delivery' : 'Retiro en local'}
                  </span>
                  <span className="flex items-center">
                    <FontAwesomeIcon icon={faShoppingBag} className="mr-1" />
                    {resumenPedido.cantidadItems} items
                  </span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                resumenPedido.estado === 'COMPLETADO' ? 'bg-green-100 text-green-800' :
                resumenPedido.estado === 'PREPARACION' ? 'bg-yellow-100 text-yellow-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {resumenPedido.estado}
              </span>
              <div className="text-right">
                <div className="text-sm text-gray-600">Total</div>
                <div className="text-2xl font-bold text-gray-900">
                  ${resumenPedido.total.toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controles de búsqueda y filtros */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            {/* Búsqueda */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <FontAwesomeIcon 
                  icon={faSearch} 
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" 
                />
                <input
                  type="text"
                  placeholder="Buscar productos..."
                  value={terminoBusqueda}
                  onChange={(e) => setTerminoBusqueda(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Controles */}
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setMostrarFiltros(!mostrarFiltros)}
                className={`px-3 py-2 rounded-lg border transition-colors ${
                  mostrarFiltros 
                    ? 'bg-blue-500 text-white border-blue-500' 
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                <FontAwesomeIcon icon={faFilter} className="mr-2" />
                Filtros
              </button>

              <button
                onClick={() => setMostrarEstadisticas(!mostrarEstadisticas)}
                className={`px-3 py-2 rounded-lg border transition-colors ${
                  mostrarEstadisticas 
                    ? 'bg-green-500 text-white border-green-500' 
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                <FontAwesomeIcon icon={faChartBar} className="mr-2" />
                Estadísticas
              </button>

              <button
                onClick={handleExportarCSV}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <FontAwesomeIcon icon={faDownload} className="mr-2" />
                Exportar
              </button>
            </div>
          </div>

          {/* Panel de filtros */}
          {mostrarFiltros && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Filtro por tipo */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de producto
                  </label>
                  <div className="space-y-2">
                    {Object.values(TipoProductoPedido).map(tipo => (
                      <label key={tipo} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={filtros.tipoProducto?.includes(tipo) || false}
                          onChange={(e) => {
                            const tipos = filtros.tipoProducto || [];
                            if (e.target.checked) {
                              handleFiltroTipo([...tipos, tipo]);
                            } else {
                              handleFiltroTipo(tipos.filter(t => t !== tipo));
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          {tipo === TipoProductoPedido.ARTICULO_MANUFACTURADO ? 'Artículos Manufacturados' :
                           tipo === TipoProductoPedido.ARTICULO_INSUMO ? 'Insumos' : 'Promociones'}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Filtro por precio */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rango de precios
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="number"
                      placeholder="Mín"
                      value={filtros.rangoPrecios?.min || ''}
                      onChange={(e) => {
                        const min = parseFloat(e.target.value) || 0;
                        const max = filtros.rangoPrecios?.max || Infinity;
                        handleFiltroPrecios(min, max);
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Máx"
                      value={filtros.rangoPrecios?.max === Infinity ? '' : filtros.rangoPrecios?.max || ''}
                      onChange={(e) => {
                        const max = parseFloat(e.target.value) || Infinity;
                        const min = filtros.rangoPrecios?.min || 0;
                        handleFiltroPrecios(min, max);
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                {/* Filtro por cantidad */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cantidad mínima
                  </label>
                  <input
                    type="number"
                    placeholder="Cantidad mínima"
                    value={filtros.cantidadMinima || ''}
                    onChange={(e) => {
                      const cantidad = parseInt(e.target.value) || undefined;
                      setFiltros(prev => ({ ...prev, cantidadMinima: cantidad }));
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              {/* Limpiar filtros */}
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => setFiltros({})}
                  className="px-3 py-1 text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Limpiar filtros
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Estadísticas */}
        {mostrarEstadisticas && resumenPedido.estadisticas && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Estadísticas del Pedido</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {resumenPedido.estadisticas.totalArticulosManufacturados}
                </div>
                <div className="text-sm text-blue-600">Artículos</div>
              </div>
              <div className="bg-orange-50 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {resumenPedido.estadisticas.totalInsumos}
                </div>
                <div className="text-sm text-orange-600">Insumos</div>
              </div>
              <div className="bg-purple-50 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {resumenPedido.estadisticas.totalPromociones}
                </div>
                <div className="text-sm text-purple-600">Promociones</div>
              </div>
              <div className="bg-green-50 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-green-600">
                  ${resumenPedido.estadisticas.promedioPrecios.toFixed(2)}
                </div>
                <div className="text-sm text-green-600">Precio Promedio</div>
              </div>
            </div>
          </div>
        )}

        {/* Controles de ordenamiento y vista */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Ordenar por:</span>
            {(['nombre', 'precio', 'cantidad', 'subtotal', 'tipo'] as const).map(criterio => (
              <button
                key={criterio}
                onClick={() => handleOrdenamiento(criterio)}
                className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                  ordenamiento.criterio === criterio
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {criterio.charAt(0).toUpperCase() + criterio.slice(1)}
                {ordenamiento.criterio === criterio && (
                  <FontAwesomeIcon 
                    icon={ordenamiento.direccion === 'asc' ? faSortAlphaDown : faSortAlphaUp} 
                    className="ml-1" 
                  />
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Vista:</span>
            <button
              onClick={() => setVistaActual('lista')}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                vistaActual === 'lista'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Lista
            </button>
            <button
              onClick={() => setVistaActual('grupos')}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                vistaActual === 'grupos'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Por Tipo
            </button>
          </div>
        </div>

        {/* Contenido principal */}
        {detallesProcesados.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <div className="text-gray-400 text-6xl mb-4">🔍</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No se encontraron productos
            </h3>
            <p className="text-gray-600">
              {terminoBusqueda.trim() || Object.keys(filtros).length > 0
                ? 'Intenta ajustar los filtros de búsqueda'
                : 'Este pedido no tiene productos registrados'
              }
            </p>
          </div>
        ) : (
          <>
            {vistaActual === 'lista' ? (
              <div className="space-y-4">
                {detallesProcesados.map(renderDetalle)}
              </div>
            ) : (
              <div className="space-y-8">
                {(Object.entries(detallesAgrupados) as [TipoProductoPedido, DetallePedidoCompleto[]][]).map(([tipo, detalles]) => {
                  if (detalles.length === 0) return null;
                  
                  const tipoLegible = 
                    tipo === TipoProductoPedido.ARTICULO_MANUFACTURADO ? 'Artículos Manufacturados' :
                    tipo === TipoProductoPedido.ARTICULO_INSUMO ? 'Insumos' : 'Promociones';

                  return (
                    <div key={tipo}>
                      <h3 className="text-xl font-semibold text-gray-900 mb-4">
                        {tipoLegible} ({detalles.length})
                      </h3>
                      <div className="space-y-4">
                        {detalles.map(renderDetalle)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
