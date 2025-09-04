import { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { PedidoService } from '../../../API/Services/PedidoService';
import {
  PedidoDto,
  EstadoPedido,
  GetPedidosQueryDto,
  TipoEnvio,
  FormaPago,
} from '../../../Interfaces/ABM/Pedido';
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
  faSearch,
} from '@fortawesome/free-solid-svg-icons';
import { formatearSoloFecha, formatearHora } from '../../../Utils/DateUtils';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { debounce } from 'lodash';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { useUser } from '../../../context/UserProvider';
import { employeeRoles } from '../../../Utils/Constants/UserRoles';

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
  const { userRole } = useUser();
  const [pedidos, setPedidos] = useState<PedidoDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FiltersState>(initialFilters);
  const [activeFilters, setActiveFilters] = useState<GetPedidosQueryDto>({});

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const fetchPedidos = useCallback(
    async (currentAppliedFilters: GetPedidosQueryDto, page: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const params: GetPedidosQueryDto = {
          ...currentAppliedFilters,
          page: page,
          limit: ITEMS_PER_PAGE,
          // Si es delivery, filtrar solo pedidos de delivery
          ...(userRole === employeeRoles.DELIVERY && { tipoEnvio: TipoEnvio.DELIVERY })
        };
        const response = await PedidoService.getInstance().getPedidos(params);
        setPedidos(response.data);
        setTotalItems(response.meta.totalItems);
        setTotalPages(response.meta.totalPages);
        setCurrentPage(response.meta.currentPage);
      } catch (err) {
        const axiosError = err as AxiosError;
        const errorMsg =
          (axiosError.response?.data as { message?: string })?.message ||
          axiosError.message ||
          'Error al cargar los pedidos.';
        setError(errorMsg);
        notify(errorMsg, 'error');
        setPedidos([]);
        setTotalItems(0);
        setTotalPages(0);
      } finally {
        setIsLoading(false);
      }
    },
    [userRole]
  );

  useEffect(() => {
    fetchPedidos(activeFilters, currentPage);
  }, [activeFilters, currentPage, fetchPedidos]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value === '' ? undefined : value }));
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
      await PedidoService.getInstance().cambiarEstadoPedido(pedidoId, nuevoEstado);
      notify('Estado del pedido actualizado', 'success');
      fetchPedidos(activeFilters, currentPage);
    } catch (err) {
      const axiosError = err as AxiosError;
      notify(
        (axiosError.response?.data as { message?: string })?.message ||
          axiosError.message ||
          'Error al actualizar estado',
        'error'
      );
    }
  };

  const handleCancelarPedido = async (pedidoId: string) => {
    if (!window.confirm('¿Está seguro de que desea cancelar este pedido?')) return;
    try {
      await PedidoService.getInstance().cancelarPedido(pedidoId);
      notify('Pedido cancelado', 'success');
      fetchPedidos(activeFilters, currentPage);
    } catch (err) {
      const axiosError = err as AxiosError;
      notify(
        (axiosError.response?.data as { message?: string })?.message ||
          axiosError.message ||
          'Error al cancelar el pedido',
        'error'
      );
    }
  };

  const getEstadoIcon = (estado: EstadoPedido) => {
    switch (estado) {
      case EstadoPedido.PENDIENTE_PAGO:
        return faHourglassHalf;
      case EstadoPedido.PAGADO:
        return faCheckCircle;
      case EstadoPedido.PREPARACION:
        return faBoxOpen;
      case EstadoPedido.PENDIENTE_ENTREGA:
        return faTruck;
      case EstadoPedido.EN_CAMINO:
        return faTruck;
      case EstadoPedido.ENTREGADO:
        return faCheckCircle;
      case EstadoPedido.CANCELADO:
        return faBan;
      case EstadoPedido.RECHAZADO:
        return faTimesCircle;
      default:
        return faHourglassHalf;
    }
  };

  const getEstadoClass = (estado: EstadoPedido) => {
    switch (estado) {
      case EstadoPedido.PENDIENTE_PAGO:
        return 'bg-yellow-500/20 text-yellow-400';
      case EstadoPedido.PAGADO:
        return 'bg-blue-500/20 text-blue-400';
      case EstadoPedido.PREPARACION:
        return 'bg-indigo-500/20 text-indigo-400';
      case EstadoPedido.PENDIENTE_ENTREGA:
        return 'bg-purple-500/20 text-purple-400';
      case EstadoPedido.EN_CAMINO:
        return 'bg-teal-500/20 text-teal-400';
      case EstadoPedido.ENTREGADO:
        return 'bg-green-500/20 text-green-400';
      case EstadoPedido.CANCELADO:
        return 'bg-red-500/20 text-red-400';
      case EstadoPedido.RECHAZADO:
        return 'bg-pink-600/20 text-pink-500';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const renderFilters = () => {
    return (
      <div className="mb-6 rounded-lg bg-dark-surface p-4 shadow-card-dark">
        <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
          <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" /> Filtros de Búsqueda
        </h3>
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          <div>
            <label
              htmlFor="estado"
              className="mb-1 block text-sm font-medium text-text-dark-secondary"
            >
              Estado
            </label>
            <select
              name="estado"
              id="estado"
              value={filters.estado || ''}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
            >
              <option value="">Todos</option>
              {Object.values(EstadoPedido).map((estado) => (
                <option key={estado} value={estado}>
                  {estado.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          {/* Solo mostrar filtro de tipo de envío si no es delivery (ya está filtrado automáticamente) */}
          {userRole !== employeeRoles.DELIVERY && (
            <div>
              <label
                htmlFor="tipoEnvio"
                className="mb-1 block text-sm font-medium text-text-dark-secondary"
              >
                Tipo Env��o
              </label>
              <select
                name="tipoEnvio"
                id="tipoEnvio"
                value={filters.tipoEnvio || ''}
                onChange={handleFilterChange}
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
              >
                <option value="">Todos</option>
                {Object.values(TipoEnvio).map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Mostrar indicador para usuarios delivery de que solo ven pedidos delivery */}
          {userRole === employeeRoles.DELIVERY && (
            <div>
              <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                Tipo Envío
              </label>
              <div className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary/50 px-3 py-2 text-sm text-accent-cyan">
                🚚 Solo pedidos DELIVERY
              </div>
            </div>
          )}
          <div>
            <label
              htmlFor="formaPago"
              className="mb-1 block text-sm font-medium text-text-dark-secondary"
            >
              Forma Pago
            </label>
            <select
              name="formaPago"
              id="formaPago"
              value={filters.formaPago || ''}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
            >
              <option value="">Todas</option>
              {Object.values(FormaPago).map((forma) => (
                <option key={forma} value={forma}>
                  {forma.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="fechaDesde"
              className="mb-1 block text-sm font-medium text-text-dark-secondary"
            >
              <FontAwesomeIcon icon={faCalendarDay} className="mr-1" /> Desde
            </label>
            <input
              type="date"
              name="fechaDesde"
              id="fechaDesde"
              value={filters.fechaDesde || ''}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
            />
          </div>
          <div>
            <label
              htmlFor="fechaHasta"
              className="mb-1 block text-sm font-medium text-text-dark-secondary"
            >
              <FontAwesomeIcon icon={faCalendarDay} className="mr-1" /> Hasta
            </label>
            <input
              type="date"
              name="fechaHasta"
              id="fechaHasta"
              value={filters.fechaHasta || ''}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
            />
          </div>
          <div>
            <label
              htmlFor="clienteId"
              className="mb-1 block text-sm font-medium text-text-dark-secondary"
            >
              <FontAwesomeIcon icon={faSearch} className="mr-1" /> ID Cliente
            </label>
            <input
              type="text"
              name="clienteId"
              id="clienteId"
              placeholder="ID cliente..."
              value={filters.clienteId || ''}
              onChange={handleFilterChange}
              className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
            />
          </div>
          <div className="flex flex-col gap-3 sm:col-span-full sm:flex-row md:col-span-1 lg:col-span-2 ">
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faFilter} className="mr-2" />
                  Aplicar
                </>
              }
              callback={handleApplyFilters}
              className="w-full justify-center bg-accent-cyan px-4 py-2 text-dark-primary hover:bg-accent-cyan-hover sm:w-auto"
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
              className="bg-dark-hover hover:bg-dark-hover-strong w-full justify-center px-4 py-2 text-text-dark-secondary sm:w-auto"
            />
          </div>
        </div>
      </div>
    );
  };

  if (isLoading && pedidos.length === 0) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 shadow-card-dark">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando pedidos...</p>
      </div>
    );
  }

  if (error && pedidos.length === 0 && !isLoading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 text-center shadow-card-dark">
        <FontAwesomeIcon icon={faTimesCircle} className="text-accent-red mb-4 text-5xl" />
        <h2 className="mb-2 text-xl font-semibold text-text-dark-primary">
          Error al Cargar Pedidos
        </h2>
        <p className="mb-4 text-text-dark-secondary">{error}</p>
        <Button
          type="button"
          content={
            <>
              <FontAwesomeIcon icon={faRedo} className="mr-2" />
              Reintentar
            </>
          }
          callback={() => fetchPedidos(activeFilters, currentPage)}
          className="bg-accent-cyan px-4 py-2 text-sm text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  return (
    <div className="font-body min-h-screen bg-dark-primary p-4 md:p-8 lg:p-12">
      <ToastAlert />
      <div className="mx-auto max-w-screen-2xl">
        <div className="mb-6 flex items-center justify-between md:mb-8">
          <h1 className="flex items-center font-display text-2xl font-bold text-text-dark-primary lg:text-3xl">
            <FontAwesomeIcon
              icon={userRole === employeeRoles.DELIVERY ? faTruck : faReceipt}
              className="mr-3 text-accent-cyan"
            />
            {userRole === employeeRoles.DELIVERY ? 'Mis Pedidos de Delivery' : 'Gestión de Pedidos'}
          </h1>
          <Button
            type="button"
            content="Volver al Dashboard"
            callback={() => navigate('/employee')}
            className="bg-dark-surface hover:bg-dark-hover text-text-dark-secondary hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
        </div>

        {renderFilters()}

        {isLoading && (
          <div className="my-4 flex justify-center">
            <MoonLoader size={30} color="#00E0FF" />
            <p className="ml-2 text-text-dark-secondary">Actualizando...</p>
          </div>
        )}

        {!isLoading && pedidos.length === 0 && !error && (
          <div className="rounded-xl bg-dark-surface py-12 text-center shadow-card-dark">
            <img
              src="/no-results.svg"
              alt="No hay pedidos"
              className="mx-auto mb-6 h-32 w-32 opacity-60"
            />
            <h3 className="mb-2 font-display text-xl text-text-dark-primary">
              No se encontraron Pedidos
            </h3>
            <p className="mx-auto mb-6 max-w-md text-text-dark-secondary">
              No hay pedidos que coincidan con los filtros actuales o no hay pedidos registrados.
            </p>
          </div>
        )}

        {pedidos.length > 0 && (
          <div className="overflow-hidden rounded-xl bg-dark-surface shadow-card-dark">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm text-text-dark-secondary">
                <thead className="bg-dark-primary/50 font-semibold uppercase">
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
                      className={`transition-colors duration-150 hover:bg-dark-primary/30 ${
                        pedido.deletedAt ? 'opacity-50' : 'even:bg-dark-primary/10'
                      }`}
                    >
                      <td className="whitespace-nowrap px-5 py-3 font-medium text-text-dark-primary">
                        {pedido.id.substring(0, 8).toUpperCase()}
                        {pedido.deletedAt && (
                          <span className="ml-2 text-xs text-red-400">(Anulado)</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        {pedido.cliente?.nombre
                          ? `${pedido.cliente.nombre} ${pedido.cliente.apellido}`
                          : pedido.clienteId || 'N/A'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        {formatearSoloFecha(pedido.fechaPedido)}{' '}
                        {pedido.horaEstimadaFinalizacion
                          ? `(${formatearHora(pedido.horaEstimadaFinalizacion)})`
                          : ''}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        {pedido.tipoEnvio.replace('_', ' ')}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        {pedido.formaPago.replace('_', ' ')}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        ${Number(pedido.total).toFixed(2)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-center">
                        <span
                          className={`flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${getEstadoClass(
                            pedido.estado
                          )}`}
                        >
                          <FontAwesomeIcon icon={getEstadoIcon(pedido.estado)} size="sm" />
                          {pedido.estado.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Link to={`/employee/ABM/Pedidos/detail/${pedido.id}`}>
                            <Button
                              type="button"
                              content={<FontAwesomeIcon icon={faEye} />}
                              className="rounded-md p-1.5 text-accent-cyan transition-colors hover:bg-dark-primary/50 hover:text-accent-cyan-hover"
                              title="Ver Detalles"
                            />
                          </Link>
                          {pedido.estado !== EstadoPedido.ENTREGADO &&
                            pedido.estado !== EstadoPedido.CANCELADO &&
                            pedido.estado !== EstadoPedido.RECHAZADO && (
                              <Button
                                type="button"
                                callback={() => handleCancelarPedido(pedido.id)}
                                content={<FontAwesomeIcon icon={faBan} />}
                                className="rounded-md p-1.5 text-accent-magenta transition-colors hover:bg-dark-primary/50 hover:text-accent-magenta-hover"
                                title="Cancelar Pedido"
                              />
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
