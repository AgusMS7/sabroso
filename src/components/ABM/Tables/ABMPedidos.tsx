import { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import PedidoService from '../../../API/Requests/PedidoRequests/PedidoService';
import { PedidoDto, EstadoPedido, GetPedidosQueryDto, TipoEnvio, FormaPago } from '../../../Interfaces/ABM/Pedido';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEye,
  faTruck,
  faBoxOpen,
  faCheckCircle,
  faTimesCircle,
  faHourglassHalf,
  faBan,
  faReceipt, // Para pedidos
  faPlus,
  faFilter,
  faRedo,
  faCalendarDay,
  faSearch
} from '@fortawesome/free-solid-svg-icons';
import { formatearSoloFecha, formatearHora } from '../../../Utils/DateUtils';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { debounce } from 'lodash';
import { PaginationControls } from '../../Pagination/PaginationControls';

const ITEMS_PER_PAGE = 10;

interface FiltersState extends Omit<GetPedidosQueryDto, 'page' | 'limit' | 'sortBy' | 'order'> {
  // Para facilitar el manejo en el estado del componente
  // Los campos opcionales ya están marcados en GetPedidosQueryDto
}

const initialFilters: FiltersState = {
  estado: undefined,
  tipoEnvio: undefined,
  formaPago: undefined,
  fechaDesde: '',
  fechaHasta: '',
  clienteId: undefined, // O un campo de búsqueda general para cliente, ej: clienteQuery
};

export const ABMPedidos = () => {
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState<PedidoDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<FiltersState>(initialFilters);
  const [activeFilters, setActiveFilters] = useState<GetPedidosQueryDto>({});
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const fetchPedidos = useCallback(async (currentAppliedFilters: GetPedidosQueryDto, page: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: GetPedidosQueryDto = {
        ...currentAppliedFilters,
        page: page,
        limit: ITEMS_PER_PAGE,
      };
      const response = await PedidoService.getPedidos(params);
      setPedidos(response.data);
      setTotalItems(response.meta.totalItems);
      setTotalPages(response.meta.totalPages); 
      setCurrentPage(response.meta.currentPage);

    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMsg = (axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al cargar los pedidos.';
      setError(errorMsg);
      notify(errorMsg, 'error');
      setPedidos([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPedidos(activeFilters, currentPage);
  }, [activeFilters, currentPage, fetchPedidos]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value === '' ? undefined : value }));
  };

  const handleApplyFilters = () => {
    setCurrentPage(1); 
    setActiveFilters(filters);
  };

  const handleClearFilters = () => {
    setFilters(initialFilters);
    setCurrentPage(1);
    setActiveFilters({});
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };
  
  const handleUpdateEstado = async (pedidoId: string, nuevoEstado: EstadoPedido) => { 
    try { 
      await PedidoService.updateEstadoPedido(pedidoId, { estado: nuevoEstado }); 
      notify('Estado del pedido actualizado', 'success'); 
      fetchPedidos(activeFilters, currentPage);
    } catch (err) { 
      const axiosError = err as AxiosError; 
      notify((axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al actualizar estado', 'error'); 
    } 
  };

  const handleCancelarPedido = async (pedidoId: string) => { 
    if (!window.confirm('¿Está seguro de que desea cancelar este pedido?')) return; 
    try { 
      await PedidoService.cancelarPedido(pedidoId); 
      notify('Pedido cancelado', 'success'); 
      fetchPedidos(activeFilters, currentPage);
    } catch (err) { 
      const axiosError = err as AxiosError; 
      notify((axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al cancelar el pedido', 'error'); 
    } 
  };

  const getEstadoIcon = (estado: EstadoPedido) => {
    switch (estado) {
      case EstadoPedido.PENDIENTE_PAGO: return faHourglassHalf;
      case EstadoPedido.PAGADO: return faCheckCircle;
      case EstadoPedido.PREPARACION: return faBoxOpen;
      case EstadoPedido.PENDIENTE_ENTREGA: return faTruck;
      case EstadoPedido.EN_CAMINO: return faTruck;
      case EstadoPedido.ENTREGADO: return faCheckCircle;
      case EstadoPedido.CANCELADO: return faBan;
      case EstadoPedido.RECHAZADO: return faTimesCircle;
      default: return faHourglassHalf;
    }
  };

  const getEstadoClass = (estado: EstadoPedido) => {
    switch (estado) {
      case EstadoPedido.PENDIENTE_PAGO: return 'bg-yellow-500/20 text-yellow-400';
      case EstadoPedido.PAGADO: return 'bg-blue-500/20 text-blue-400';
      case EstadoPedido.PREPARACION: return 'bg-indigo-500/20 text-indigo-400';
      case EstadoPedido.PENDIENTE_ENTREGA: return 'bg-purple-500/20 text-purple-400';
      case EstadoPedido.EN_CAMINO: return 'bg-teal-500/20 text-teal-400';
      case EstadoPedido.ENTREGADO: return 'bg-green-500/20 text-green-400';
      case EstadoPedido.CANCELADO: return 'bg-red-500/20 text-red-400';
      case EstadoPedido.RECHAZADO: return 'bg-pink-600/20 text-pink-500';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  const renderFilters = () => {
    return (
      <div className="mb-6 p-4 bg-dark-surface rounded-lg shadow-card-dark">
        <h3 className="text-lg font-semibold text-text-dark-primary mb-4 flex items-center">
          <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" /> Filtros de Búsqueda
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="estado" className="block text-sm font-medium text-text-dark-secondary mb-1">Estado</label>
            <select name="estado" id="estado" value={filters.estado || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all">
              <option value="">Todos</option>
              {Object.values(EstadoPedido).map(estado => (<option key={estado} value={estado}>{estado.replace('_',' ')}</option>))}
            </select>
          </div>
          <div>
            <label htmlFor="tipoEnvio" className="block text-sm font-medium text-text-dark-secondary mb-1">Tipo Envío</label>
            <select name="tipoEnvio" id="tipoEnvio" value={filters.tipoEnvio || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all">
              <option value="">Todos</option>
              {Object.values(TipoEnvio).map(tipo => (<option key={tipo} value={tipo}>{tipo.replace('_',' ')}</option>))}
            </select>
          </div>
          <div>
            <label htmlFor="formaPago" className="block text-sm font-medium text-text-dark-secondary mb-1">Forma Pago</label>
            <select name="formaPago" id="formaPago" value={filters.formaPago || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all">
              <option value="">Todas</option>
              {Object.values(FormaPago).map(forma => (<option key={forma} value={forma}>{forma.replace('_',' ')}</option>))}
            </select>
          </div>
          <div>
            <label htmlFor="fechaDesde" className="block text-sm font-medium text-text-dark-secondary mb-1"><FontAwesomeIcon icon={faCalendarDay} className="mr-1"/> Desde</label>
            <input type="date" name="fechaDesde" id="fechaDesde" value={filters.fechaDesde || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"/>
          </div>
          <div>
            <label htmlFor="fechaHasta" className="block text-sm font-medium text-text-dark-secondary mb-1"><FontAwesomeIcon icon={faCalendarDay} className="mr-1"/> Hasta</label>
            <input type="date" name="fechaHasta" id="fechaHasta" value={filters.fechaHasta || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all"/>
          </div>
          <div>
            <label htmlFor="clienteId" className="block text-sm font-medium text-text-dark-secondary mb-1"><FontAwesomeIcon icon={faSearch} className="mr-1"/> ID Cliente</label>
            <input type="text" name="clienteId" id="clienteId" placeholder="ID cliente..." value={filters.clienteId || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70"/>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 sm:col-span-full md:col-span-1 lg:col-span-2 ">
            <Button type="button" content={<><FontAwesomeIcon icon={faFilter} className="mr-2" />Aplicar</>} callback={handleApplyFilters} className="w-full sm:w-auto bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 justify-center"/>
            <Button type="button" content={<><FontAwesomeIcon icon={faRedo} className="mr-2" />Limpiar</>} callback={handleClearFilters} className="w-full sm:w-auto bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 justify-center"/>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading && pedidos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando pedidos...</p>
      </div>
    );
  }
  
  if (error && pedidos.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
        <FontAwesomeIcon icon={faTimesCircle} className="text-5xl text-accent-red mb-4" />
        <h2 className="text-xl font-semibold text-text-dark-primary mb-2">Error al Cargar Pedidos</h2>
        <p className="text-text-dark-secondary mb-4">{error}</p>
        <Button type="button" content={<><FontAwesomeIcon icon={faRedo} className="mr-2"/>Reintentar</>} callback={() => fetchPedidos(activeFilters, currentPage)} className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 text-sm" />
      </div>
    );
  }

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <ToastAlert />
      <div className="max-w-screen-2xl mx-auto">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary flex items-center">
            <FontAwesomeIcon icon={faReceipt} className="mr-3 text-accent-cyan" /> Gestión de Pedidos
          </h1>
        </div>

        {renderFilters()}

        {isLoading && <div className="flex justify-center my-4"><MoonLoader size={30} color="#00E0FF" /><p className="ml-2 text-text-dark-secondary">Actualizando...</p></div>}

        {!isLoading && pedidos.length === 0 && !error && (
           <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
             <img src="/no-results.svg" alt="No hay pedidos" className="mx-auto mb-6 h-32 w-32 opacity-60" />
             <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron Pedidos</h3>
             <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
               No hay pedidos que coincidan con los filtros actuales o no hay pedidos registrados.
             </p>
           </div>
        )}

        {pedidos.length > 0 && (
          <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-5 py-3">N° Pedido</th>
                    <th className="px-5 py-3">Cliente</th>
                    <th className="px-5 py-3">Fecha</th>
                    <th className="px-5 py-3">Tipo Envío</th>
                    <th className="px-5 py-3">Forma Pago</th>
                    <th className="px-5 py-3 text-right">Total</th>
                    <th className="px-5 py-3 text-center">Estado</th>
                    <th className="px-5 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {pedidos.map((pedido) => (
                    <tr
                      key={pedido.id}
                      className={`hover:bg-dark-primary/30 transition-colors duration-150 ${pedido.deletedAt ? 'opacity-50' : 'even:bg-dark-primary/10'}`}
                    >
                      <td className="px-5 py-3 font-medium text-text-dark-primary whitespace-nowrap">
                        {pedido.id.substring(0, 8).toUpperCase()}
                        {pedido.deletedAt && <span className="ml-2 text-xs text-red-400">(Anulado)</span>}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">{pedido.cliente?.nombre ? `${pedido.cliente.nombre} ${pedido.cliente.apellido}` : pedido.clienteId || 'N/A'}</td>
                      <td className="px-5 py-3 whitespace-nowrap">{formatearSoloFecha(pedido.fechaPedido)} {pedido.horaEstimadaFinalizacion ? `(${formatearHora(pedido.horaEstimadaFinalizacion)})` : ''}</td>
                      <td className="px-5 py-3 whitespace-nowrap">{pedido.tipoEnvio.replace('_',' ')}</td>
                      <td className="px-5 py-3 whitespace-nowrap">{pedido.formaPago.replace('_',' ')}</td>
                      <td className="px-5 py-3 whitespace-nowrap text-right">${Number(pedido.total).toFixed(2)}</td>
                      <td className="px-5 py-3 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full flex items-center justify-center gap-1.5 ${getEstadoClass(pedido.estado)}`}>
                          <FontAwesomeIcon icon={getEstadoIcon(pedido.estado)} size="sm"/> 
                          {pedido.estado.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Link to={`/employee/ABM/Pedidos/detail/${pedido.id}`}>
                            <Button type="button" content={<FontAwesomeIcon icon={faEye} />} className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors" title="Ver Detalles" />
                          </Link>
                          {pedido.estado !== EstadoPedido.ENTREGADO && pedido.estado !== EstadoPedido.CANCELADO && pedido.estado !== EstadoPedido.RECHAZADO && (
                            <Button type="button" callback={() => handleCancelarPedido(pedido.id)} content={<FontAwesomeIcon icon={faBan} />} className="text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors" title="Cancelar Pedido" />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 0 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={totalItems}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}; 