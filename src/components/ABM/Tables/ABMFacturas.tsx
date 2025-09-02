/**
 * Componente ABM Facturas - Versión Refactorizada y Funcional
 * Gestión completa de facturas con filtros, paginación y acciones
 */

import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEye,
  faFilePdf,
  faBan,
  faReceipt,
  faFilter,
  faRedo,
  faExclamationCircle,
  faCheckCircle,
  faRefresh,
  faArrowLeft
} from '@fortawesome/free-solid-svg-icons';

// Importar el nuevo servicio
import facturaService, {
  FacturaDto,
  EstadoFactura,
  FormaPago,
  GetFacturasQueryDto,
  PaginatedFacturasResponse,
  AnularFacturaDto
} from '../../../Services/FacturaService';

import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { useUser } from '../../../context/UserProvider';
import { employeeRoles } from '../../../Utils/Constants/UserRoles';

// ================================
// CONSTANTES Y CONFIGURACIÓN
// ================================

const ITEMS_PER_PAGE = 10;

interface FacturaFilters {
  estado?: EstadoFactura;
  fechaDesde?: string;
  fechaHasta?: string;
  clienteId?: string;
  pedidoId?: string;
  nroFactura?: string;
  formaPago?: FormaPago;
}

const initialFilters: FacturaFilters = {
  estado: undefined,
  fechaDesde: '',
  fechaHasta: '',
  clienteId: '',
  pedidoId: '',
  nroFactura: '',
  formaPago: undefined,
};

// ================================
// COMPONENTE PRINCIPAL
// ================================

export const ABMFacturas: React.FC = () => {
  const navigate = useNavigate();
  const { userRole } = useUser();

  // Estados principales
  const [facturas, setFacturas] = useState<FacturaDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados de filtros y paginación
  const [filters, setFilters] = useState<FacturaFilters>(initialFilters);
  const [activeFilters, setActiveFilters] = useState<FacturaFilters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  // Estados de carga específicos
  const [downloadingPdf, setDownloadingPdf] = useState<string | null>(null);
  const [anulandoFactura, setAnulandoFactura] = useState<string | null>(null);

  // ================================
  // FUNCIONES PRINCIPALES
  // ================================

  /**
   * Cargar facturas con filtros y paginación
   */
  const loadFacturas = useCallback(async (appliedFilters: FacturaFilters, page: number) => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔄 Cargando facturas - Página:', page, 'Filtros:', appliedFilters);

      const params: GetFacturasQueryDto = {
        ...appliedFilters,
        page,
        limit: ITEMS_PER_PAGE,
      };

      const response: PaginatedFacturasResponse = await facturaService.getFacturas(params);

      console.log('✅ Facturas cargadas:', response);

      // Procesar datos para compatibilidad con el frontend
      let processedFacturas = response.data.map(factura => ({
        ...factura,
        cliente: factura.pedido?.cliente || factura.cliente,
        clienteId: factura.pedido?.cliente?.id || factura.clienteId,
      }));

      // Si es delivery, filtrar solo facturas de pedidos de delivery
      if (userRole === employeeRoles.DELIVERY) {
        processedFacturas = processedFacturas.filter(factura =>
          factura.pedido?.tipoEnvio === 'DELIVERY'
        );
      }

      setFacturas(processedFacturas);
      setTotalItems(response.meta.totalItems);
      setTotalPages(response.meta.totalPages);
      setCurrentPage(response.meta.currentPage);

    } catch (err: any) {
      console.error('❌ Error cargando facturas:', err);
      const errorMessage = err.message || 'Error al cargar las facturas';
      setError(errorMessage);
      notify(errorMessage, 'error');
      setFacturas([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  /**
   * Aplicar filtros
   */
  const handleApplyFilters = useCallback(() => {
    console.log('🔍 Aplicando filtros:', filters);
    setCurrentPage(1);
    setActiveFilters(filters);
  }, [filters]);

  /**
   * Limpiar filtros
   */
  const handleClearFilters = useCallback(() => {
    console.log('🧹 Limpiando filtros');
    setFilters(initialFilters);
    setCurrentPage(1);
    setActiveFilters({});
  }, []);

  /**
   * Cambiar página
   */
  const handlePageChange = useCallback((newPage: number) => {
    console.log('📄 Cambiando a página:', newPage);
    setCurrentPage(newPage);
  }, []);

  /**
   * Actualizar filtros
   */
  const handleFilterChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value === '' ? undefined : value
    }));
  }, []);

  /**
   * Descargar PDF de factura
   */
  const handleDownloadPdf = useCallback(async (facturaId: string) => {
    try {
      setDownloadingPdf(facturaId);
      console.log('📄 Descargando PDF para factura:', facturaId);

      const blob = await facturaService.downloadFacturaPdf(facturaId);
      
      // Crear enlace de descarga
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `factura_${facturaId}.pdf`;
      document.body.appendChild(link);
      link.click();
      
      // Limpiar
      link.remove();
      window.URL.revokeObjectURL(url);
      
      notify('PDF descargado exitosamente', 'success');

    } catch (err: any) {
      console.error('❌ Error descargando PDF:', err);
      if (err.response?.status === 501) {
        notify('La generación de PDF no está implementada aún', 'warning');
      } else {
        notify(err.message || 'Error al descargar PDF', 'error');
      }
    } finally {
      setDownloadingPdf(null);
    }
  }, []);

  /**
   * Anular factura
   */
  const handleAnularFactura = useCallback(async (facturaId: string) => {
    const motivo = prompt('Ingrese el motivo de anulación:');
    if (!motivo?.trim()) {
      notify('El motivo de anulación es requerido', 'warning');
      return;
    }

    try {
      setAnulandoFactura(facturaId);
      console.log('❌ Anulando factura:', facturaId, 'Motivo:', motivo);

      const datos: AnularFacturaDto = {
        motivo: motivo.trim(),
        motivoAnulacion: motivo.trim()
      };

      await facturaService.anularFactura(facturaId, datos);
      
      notify('Factura anulada exitosamente', 'success');
      
      // Recargar facturas
      await loadFacturas(activeFilters, currentPage);

    } catch (err: any) {
      console.error('❌ Error anulando factura:', err);
      notify(err.message || 'Error al anular factura', 'error');
    } finally {
      setAnulandoFactura(null);
    }
  }, [activeFilters, currentPage, loadFacturas]);

  /**
   * Recargar facturas manualmente
   */
  const handleRefresh = useCallback(() => {
    console.log('🔄 Recargando facturas manualmente');
    loadFacturas(activeFilters, currentPage);
  }, [activeFilters, currentPage, loadFacturas]);

  // ================================
  // EFECTOS
  // ================================

  useEffect(() => {
    loadFacturas(activeFilters, currentPage);
  }, [activeFilters, currentPage, loadFacturas]);

  // ================================
  // FUNCIONES DE UTILIDAD
  // ================================

  const getEstadoClass = (estado: EstadoFactura): string => {
    switch (estado) {
      case EstadoFactura.PAGADA:
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case EstadoFactura.PENDIENTE:
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case EstadoFactura.ANULADA:
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case EstadoFactura.CREDITO:
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getEstadoIcon = (estado: EstadoFactura) => {
    switch (estado) {
      case EstadoFactura.PAGADA:
        return faCheckCircle;
      case EstadoFactura.PENDIENTE:
        return faExclamationCircle;
      case EstadoFactura.ANULADA:
        return faBan;
      default:
        return faReceipt;
    }
  };

  const formatDate = (dateString: string): string => {
    try {
      return new Date(dateString).toLocaleDateString('es-AR');
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (amount: number): string => {
    return facturaService.formatCurrency(amount);
  };

  // ================================
  // RENDERIZADO CONDICIONAL
  // ================================

  if (loading && facturas.length === 0) {
    return (
      <div className="flex flex-col justify-center items-center h-96">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="ml-3 mt-4 text-text-dark-secondary">Cargando facturas...</p>
      </div>
    );
  }

  if (error && facturas.length === 0 && !loading) {
    return (
      <div className="text-center p-8">
        <FontAwesomeIcon icon={faExclamationCircle} className="text-red-500 text-4xl mb-4" />
        <h3 className="text-red-500 text-lg mb-4">Error al cargar facturas</h3>
        <p className="text-text-dark-secondary mb-4">{error}</p>
        <Button 
          type="button" 
          callback={handleRefresh} 
          content={
            <>
              <FontAwesomeIcon icon={faRefresh} className="mr-2" />
              Reintentar
            </>
          }
          className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  // ================================
  // RENDER PRINCIPAL
  // ================================

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12">
      <div className="max-w-screen-xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <div className="flex items-center gap-4">
            <Button
              type="button"
              callback={() => navigate('/employee')}
              content={
                <>
                  <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
                  Volver al Dashboard
                </>
              }
              className="bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
            />
            <h1 className="text-2xl lg:text-3xl font-bold text-text-dark-primary flex items-center">
              <FontAwesomeIcon icon={faReceipt} className="mr-3 text-accent-cyan" />
              {userRole === employeeRoles.DELIVERY ? 'Facturas de Delivery' : 'Gestión de Facturas'}
            </h1>
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              callback={handleRefresh}
              content={
                <>
                  <FontAwesomeIcon icon={faRefresh} className="mr-2" />
                  Actualizar
                </>
              }
              className="bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong"
            />
          </div>
        </div>

        {/* Filtros */}
        <div className="mb-6 p-4 bg-dark-surface rounded-lg shadow-card-dark">
          <h3 className="text-lg font-semibold text-text-dark-primary mb-4 flex items-center">
            <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" />
            Filtros de Búsqueda
          </h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-end">
            
            {/* Número de Factura */}
            <div>
              <label htmlFor="nroFactura" className="block text-sm font-medium text-text-dark-secondary mb-1">
                N° Factura
              </label>
              <input
                type="text"
                name="nroFactura"
                id="nroFactura"
                value={filters.nroFactura || ''}
                onChange={handleFilterChange}
                placeholder="Ej: 0001-00001234"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70"
              />
            </div>

            {/* Estado */}
            <div>
              <label htmlFor="estado" className="block text-sm font-medium text-text-dark-secondary mb-1">
                Estado
              </label>
              <select
                name="estado"
                id="estado"
                value={filters.estado || ''}
                onChange={handleFilterChange}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
              >
                <option value="">Todos los estados</option>
                {Object.values(EstadoFactura).map(estado => (
                  <option key={estado} value={estado}>
                    {estado.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            {/* Forma de Pago */}
            <div>
              <label htmlFor="formaPago" className="block text-sm font-medium text-text-dark-secondary mb-1">
                Forma de Pago
              </label>
              <select
                name="formaPago"
                id="formaPago"
                value={filters.formaPago || ''}
                onChange={handleFilterChange}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
              >
                <option value="">Todas las formas</option>
                {Object.values(FormaPago).map(forma => (
                  <option key={forma} value={forma}>
                    {forma}
                  </option>
                ))}
              </select>
            </div>

            {/* Fecha Desde */}
            <div>
              <label htmlFor="fechaDesde" className="block text-sm font-medium text-text-dark-secondary mb-1">
                Fecha Desde
              </label>
              <input
                type="date"
                name="fechaDesde"
                id="fechaDesde"
                value={filters.fechaDesde || ''}
                onChange={handleFilterChange}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
              />
            </div>

            {/* Fecha Hasta */}
            <div>
              <label htmlFor="fechaHasta" className="block text-sm font-medium text-text-dark-secondary mb-1">
                Fecha Hasta
              </label>
              <input
                type="date"
                name="fechaHasta"
                id="fechaHasta"
                value={filters.fechaHasta || ''}
                onChange={handleFilterChange}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"
              />
            </div>

            {/* ID Cliente */}
            <div>
              <label htmlFor="clienteId" className="block text-sm font-medium text-text-dark-secondary mb-1">
                ID Cliente
              </label>
              <input
                type="text"
                name="clienteId"
                id="clienteId"
                value={filters.clienteId || ''}
                onChange={handleFilterChange}
                placeholder="ID del cliente..."
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70"
              />
            </div>

            {/* ID Pedido */}
            <div>
              <label htmlFor="pedidoId" className="block text-sm font-medium text-text-dark-secondary mb-1">
                ID Pedido
              </label>
              <input
                type="text"
                name="pedidoId"
                id="pedidoId"
                value={filters.pedidoId || ''}
                onChange={handleFilterChange}
                placeholder="ID del pedido..."
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70"
              />
            </div>

            {/* Botones de Filtros */}
            <div className="flex flex-col sm:flex-row gap-3 lg:col-start-4">
              <Button
                type="button"
                content={
                  <>
                    <FontAwesomeIcon icon={faFilter} className="mr-2" />
                    Aplicar
                  </>
                }
                callback={handleApplyFilters}
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 text-sm font-medium"
              />
              <Button
                type="button"
                content={
                  <>
                    <FontAwesomeIcon icon={faRedo} className="mr-2" />
                    Limpiar
                  </>
                }
                callback={handleClearFilters}
                className="bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 text-sm font-medium"
              />
            </div>
          </div>
        </div>

        {/* Indicador de carga */}
        {loading && (
          <div className="flex justify-center my-4">
            <MoonLoader size={30} color="#00E0FF" />
            <p className="ml-2 text-text-dark-secondary">Actualizando...</p>
          </div>
        )}

        {/* Mensaje de sin resultados */}
        {!loading && facturas.length === 0 && !error && (
          <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
            <FontAwesomeIcon icon={faReceipt} className="text-6xl text-text-dark-secondary/50 mb-4" />
            <h3 className="text-xl font-semibold text-text-dark-primary mb-2">
              No se encontraron facturas
            </h3>
            <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
              {Object.keys(activeFilters).length > 0
                ? 'No hay facturas que coincidan con los filtros aplicados.'
                : 'Aún no hay facturas registradas en el sistema.'}
            </p>
            {Object.keys(activeFilters).length > 0 && (
              <Button
                type="button"
                callback={handleClearFilters}
                content={
                  <>
                    <FontAwesomeIcon icon={faRedo} className="mr-2" />
                    Limpiar Filtros
                  </>
                }
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
              />
            )}
          </div>
        )}

        {/* Tabla de Facturas */}
        {facturas.length > 0 && (
          <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-4 py-3">N° Factura</th>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Pedido</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3">Forma de Pago</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {facturas.map((factura) => (
                    <tr
                      key={factura.id}
                      className={`hover:bg-dark-primary/30 transition-colors ${
                        factura.estado === EstadoFactura.ANULADA
                          ? 'opacity-60 bg-red-900/10'
                          : 'even:bg-dark-primary/10'
                      }`}
                    >
                      {/* Número de Factura */}
                      <td className="px-4 py-3 font-medium text-text-dark-primary whitespace-nowrap">
                        {factura.nroFactura || factura.id.substring(0, 8).toUpperCase()}
                      </td>

                      {/* Fecha */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatDate(factura.fechaFacturacion)}
                      </td>

                      {/* Cliente */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {factura.cliente
                          ? `${factura.cliente.nombre || ''} ${factura.cliente.apellido || ''}`.trim()
                          : factura.clienteId?.substring(0, 8) || 'N/A'}
                      </td>

                      {/* Pedido */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {factura.pedidoId ? (
                          <Link
                            to={`/employee/ABM/Pedidos/${factura.pedidoId}`}
                            className="text-accent-cyan hover:underline"
                          >
                            {factura.pedidoId.substring(0, 8).toUpperCase()}
                          </Link>
                        ) : (
                          'N/A'
                        )}
                      </td>

                      {/* Estado */}
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-semibold rounded-full border flex items-center justify-center gap-1.5 ${getEstadoClass(
                            factura.estado
                          )}`}
                        >
                          <FontAwesomeIcon icon={getEstadoIcon(factura.estado)} size="sm" />
                          {factura.estado.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Forma de Pago */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-text-dark-primary">
                          {factura.formaPago}
                        </span>
                      </td>

                      {/* Total */}
                      <td className="px-4 py-3 whitespace-nowrap text-right font-medium text-text-dark-primary">
                        {formatCurrency(factura.totalVenta)}
                      </td>

                      {/* Acciones */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          
                          {/* Ver Detalle */}
                          <Link
                            to={`/employee/ABM/Facturas/detail/${factura.id}`}
                            className="text-blue-400 hover:text-blue-300 p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                            title="Ver Detalle"
                          >
                            <FontAwesomeIcon icon={faEye} />
                          </Link>

                          {/* Descargar PDF */}
                          <button
                            onClick={() => handleDownloadPdf(factura.id)}
                            disabled={downloadingPdf === factura.id}
                            className="text-green-400 hover:text-green-300 p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors disabled:opacity-50"
                            title="Descargar PDF"
                          >
                            {downloadingPdf === factura.id ? (
                              <MoonLoader size={16} color="#00E0FF" />
                            ) : (
                              <FontAwesomeIcon icon={faFilePdf} />
                            )}
                          </button>

                          {/* Anular Factura */}
                          {factura.estado !== EstadoFactura.ANULADA && (
                            <button
                              onClick={() => handleAnularFactura(factura.id)}
                              disabled={anulandoFactura === factura.id}
                              className="text-red-400 hover:text-red-300 p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors disabled:opacity-50"
                              title="Anular Factura"
                            >
                              {anulandoFactura === factura.id ? (
                                <MoonLoader size={16} color="#00E0FF" />
                              ) : (
                                <FontAwesomeIcon icon={faBan} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="border-t border-border-dark-subtle p-4">
                <PaginationControls
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  itemsPerPage={ITEMS_PER_PAGE}
                  onPageChange={handlePageChange}
                />
              </div>
            )}
          </div>
        )}

        {/* Información de totales */}
        {facturas.length > 0 && (
          <div className="mt-4 text-sm text-text-dark-secondary text-center">
            Mostrando {facturas.length} de {totalItems} facturas totales
          </div>
        )}
      </div>
    </div>
  );
};
