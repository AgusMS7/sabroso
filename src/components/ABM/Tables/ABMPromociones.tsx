import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PromocionService from '../../../API/Requests/PromocionRequests/PromocionService';
import { PromocionDto, GetPromocionesQueryDto } from '../../../Interfaces/ABM/Promocion';
import { useSucursal } from '../../../context/SucursalProvider';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTags,
  faEdit,
  faToggleOn,
  faToggleOff,
  faPlus,
  faFilter,
  faRedo,
  faTimesCircle,
  faDollarSign,
  faImage,
  faTrash,
  faEye,
  faArrowLeft,
} from '@fortawesome/free-solid-svg-icons';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { formatearSoloFecha } from '../../../Utils/DateUtils';
import EstadoProduccionPromocion from '../../Promociones/EstadoProduccionPromocion';
import ModalActivacionPromocion from '../../Promociones/ModalActivacionPromocion';

const ITEMS_PER_PAGE_PROMOCIONES = 10;

interface PromocionFiltersState
  extends Omit<
    GetPromocionesQueryDto,
    'page' | 'limit' | 'sortBy' | 'order' | 'activa' | 'fechaDesde' | 'fechaHasta'
  > {
  activa?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  id?: string;
}

const initialPromocionFilters: PromocionFiltersState = {
  denominacion: undefined,
  sucursalId: undefined,
  activa: '',
  fechaDesde: '',
  fechaHasta: '',
  id: '',
};

export const ABMPromociones = () => {
  const navigate = useNavigate();
  const [promociones, setPromociones] = useState<PromocionDto[]>([]);
  const { sucursalActiva } = useSucursal();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<PromocionFiltersState>(initialPromocionFilters);
  const [activeFilters, setActiveFilters] = useState<GetPromocionesQueryDto>({});

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  // Estados para modal de activación
  const [modalActivacionOpen, setModalActivacionOpen] = useState(false);
  const [promocionParaActivar, setPromocionParaActivar] = useState<PromocionDto | null>(null);

  // Verificar que hay sucursal activa
  useEffect(() => {
    if (!sucursalActiva) {
      notify('Debe seleccionar una sucursal para gestionar promociones', 'error');
      // Opcional: redirigir a una página de selección de sucursal
    }
  }, [sucursalActiva]);

  const fetchPromociones = useCallback(
    async (currentAppliedFilters: GetPromocionesQueryDto, page: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const params: GetPromocionesQueryDto = {
          ...currentAppliedFilters,
          page: page,
          limit: ITEMS_PER_PAGE_PROMOCIONES,
        };

        // Procesar filtro de estado activa
  const activaValor = (currentAppliedFilters as any).activa;
  if (activaValor === 'true') params.activa = true;
  else if (activaValor === 'false') params.activa = false;
  else if (typeof activaValor === 'boolean') params.activa = activaValor;
        else delete params.activa;

        // Limpiar filtros vacíos
        if (params.fechaDesde === '') delete params.fechaDesde;
        if (params.fechaHasta === '') delete params.fechaHasta;
        if (params.id === '') delete params.id;
        if (params.denominacion === '') delete params.denominacion;
        if (params.sucursalId === '') delete params.sucursalId;

        // Si hay un ID específico, buscar solo esa promoción
        if (params.id && params.id.trim() !== '') {
          try {
            const promocionById = await PromocionService.getPromocionById(params.id.trim());
            setPromociones([promocionById]);
            setTotalItems(1);
            setTotalPages(1);
            setCurrentPage(1);
            return;
          } catch (idError) {
            // Si no se encuentra por ID, continuar con búsqueda normal
            console.warn('Promoci��n no encontrada por ID, realizando búsqueda general');
            delete params.id;
          }
        }

        const response = await PromocionService.getPromociones(params);
        setPromociones(response.data);
        setTotalItems(response.total);
        setTotalPages(response.totalPages);
        if (response.page) setCurrentPage(response.page);
      } catch (err) {
        const axiosError = err as AxiosError;
        const errorMsg =
          (axiosError.response?.data as { message?: string })?.message ||
          axiosError.message ||
          'Error al cargar promociones.';
        setError(errorMsg);
        notify(errorMsg, 'error');
        setPromociones([]);
        setTotalItems(0);
        setTotalPages(0);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchPromociones(activeFilters, currentPage);
  }, [activeFilters, currentPage, fetchPromociones]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value === '' ? undefined : value }));
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    setActiveFilters(filters as GetPromocionesQueryDto);
  };

  const handleClearFilters = () => {
    setFilters(initialPromocionFilters);
    setCurrentPage(1);
    setActiveFilters({});
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleToggleActiva = async (promo: PromocionDto) => {
    try {
      if (promo.activa) {
        // Desactivar directamente
        await PromocionService.deactivatePromocion(promo.id);
        notify(`Promoción ${promo.denominacion} desactivada`, 'success');
        fetchPromociones(activeFilters, currentPage);
      } else {
        // Verificar si la promoción está vencida antes de intentar activar
        const hoy = new Date();
        const fechaHasta = new Date(promo.fechaHasta);

        if (fechaHasta < hoy) {
          notify(
            `No se puede activar la promoción "${promo.denominacion}" porque ya venció`,
            'error'
          );
          return;
        }

        // Para activar, usar el modal con verificación de producción
        setPromocionParaActivar(promo);
        setModalActivacionOpen(true);
      }
    } catch (error) {
      const axiosError = error as AxiosError;
      notify(
        (axiosError.response?.data as { message?: string })?.message ||
          axiosError.message ||
          'Error al cambiar estado',
        'error'
      );
    }
  };

  const handleActivacionExitosa = () => {
    if (promocionParaActivar) {
      notify(`Promoción ${promocionParaActivar.denominacion} activada exitosamente`, 'success');
    }
    fetchPromociones(activeFilters, currentPage);
  };

  const handleCloseModalActivacion = () => {
    setModalActivacionOpen(false);
    setPromocionParaActivar(null);
  };

  const handleEditPromocion = (id: string) =>
    navigate(`/employee/ABM/Promociones/AddOrUpdate/${id}`);
  const handleViewPromocion = (id: string) => navigate(`/employee/ABM/Promociones/detail/${id}`);
  const handleAddPromocion = () => navigate('/employee/ABM/Promociones/AddOrUpdate');

  const handleDeletePromocion = async (promo: PromocionDto) => {
    if (
      window.confirm(`¿Estás seguro de que deseas eliminar la promoción "${promo.denominacion}"?`)
    ) {
      try {
        await PromocionService.deletePromocion(promo.id);
        notify(`Promoción ${promo.denominacion} eliminada`, 'success');
        fetchPromociones(activeFilters, currentPage);
      } catch (error) {
        const axiosError = error as AxiosError;
        notify(
          (axiosError.response?.data as { message?: string })?.message ||
            axiosError.message ||
            'Error al eliminar promoción',
          'error'
        );
      }
    }
  };

  const renderFilters = () => (
    <div className="mb-6 rounded-lg bg-dark-surface p-4 shadow-card-dark">
      <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
        <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" /> Filtros
      </h3>
      <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        <div>
          <label htmlFor="id" className="mb-1 block text-sm font-medium text-text-dark-secondary">
            ID
          </label>
          <input
            type="text"
            name="id"
            id="id"
            value={filters.id || ''}
            onChange={handleFilterChange}
            placeholder="Buscar por ID..."
            className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
          />
        </div>
        <div>
          <label
            htmlFor="denominacion"
            className="mb-1 block text-sm font-medium text-text-dark-secondary"
          >
            Denominación
          </label>
          <input
            type="text"
            name="denominacion"
            id="denominacion"
            value={filters.denominacion || ''}
            onChange={handleFilterChange}
            placeholder="Buscar por nombre..."
            className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
          />
        </div>
        <div>
          <label
            htmlFor="fechaDesde"
            className="mb-1 block text-sm font-medium text-text-dark-secondary"
          >
            Fecha Desde
          </label>
          <input
            type="date"
            name="fechaDesde"
            id="fechaDesde"
            value={filters.fechaDesde || ''}
            onChange={handleFilterChange}
            className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
          />
        </div>
        <div>
          <label
            htmlFor="fechaHasta"
            className="mb-1 block text-sm font-medium text-text-dark-secondary"
          >
            Fecha Hasta
          </label>
          <input
            type="date"
            name="fechaHasta"
            id="fechaHasta"
            value={filters.fechaHasta || ''}
            onChange={handleFilterChange}
            className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
          />
        </div>
        <div>
          <label
            htmlFor="sucursalActiva"
            className="mb-1 block text-sm font-medium text-text-dark-secondary"
          >
            Sucursal Activa
          </label>
          <div className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary">
            {sucursalActiva ? (
              <span className="flex items-center">
                <span className="mr-2 text-accent-cyan">📍</span>
                {sucursalActiva.nombre}
              </span>
            ) : (
              <span className="text-text-dark-secondary italic">Sin sucursal seleccionada</span>
            )}
          </div>
          <p className="mt-1 text-xs text-text-dark-secondary">
            Solo se muestran promociones de la sucursal activa
          </p>
        </div>
        <div>
          <label
            htmlFor="activa"
            className="mb-1 block text-sm font-medium text-text-dark-secondary"
          >
            Estado
          </label>
          <select
            name="activa"
            id="activa"
            value={filters.activa || ''}
            onChange={handleFilterChange}
            className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
          >
            <option value="">Todos</option>
            <option value="true">Activa</option>
            <option value="false">Inactiva</option>
          </select>
        </div>
        <div className="flex flex-col items-end justify-end gap-3 sm:col-span-full sm:flex-row md:col-span-1 xl:col-span-1">
          <Button
            type="button"
            content={
              <>
                <FontAwesomeIcon icon={faFilter} className="mr-2" />
                Aplicar
              </>
            }
            callback={handleApplyFilters}
            className="w-full justify-center bg-accent-cyan px-4 py-2 text-sm font-medium text-dark-primary hover:bg-accent-cyan-hover sm:w-auto"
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
            className="bg-dark-hover hover:bg-dark-hover-strong w-full justify-center px-4 py-2 text-sm font-medium text-text-dark-secondary sm:w-auto"
          />
        </div>
      </div>
    </div>
  );

  if (isLoading && promociones.length === 0) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 shadow-card-dark">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando promociones...</p>
      </div>
    );
  }

  if (error && promociones.length === 0 && !isLoading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 text-center shadow-card-dark">
        <FontAwesomeIcon icon={faTimesCircle} className="text-accent-red mb-4 text-5xl" />
        <h2 className="mb-2 text-xl font-semibold text-text-dark-primary">
          Error al Cargar Promociones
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
          callback={() => fetchPromociones(activeFilters, currentPage)}
          className="bg-accent-cyan px-4 py-2 text-sm text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  return (
    <div className="font-body min-h-screen bg-dark-primary p-4 md:p-8 lg:p-12">
      <ToastAlert />
      <div className="mx-auto max-w-screen-xl">
        <div className="mb-6 flex flex-col gap-4 md:mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                content={
                  <>
                    <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
                    Volver al Dashboard
                  </>
                }
                callback={() => navigate('/employee')}
                className="bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
              />
              <h1 className="flex items-center font-display text-2xl font-bold text-text-dark-primary lg:text-3xl">
                <FontAwesomeIcon icon={faTags} className="mr-3 text-accent-cyan" /> Gestión de
                Promociones
              </h1>
            </div>
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faPlus} className="mr-2" />
                  Nueva Promoción
                </>
              }
              callback={handleAddPromocion}
              className="bg-accent-green hover:bg-accent-green-hover rounded-lg px-4 py-2 text-dark-primary shadow-sm"
            />
          </div>
        </div>

        {renderFilters()}

        {isLoading && (
          <div className="my-4 flex justify-center">
            <MoonLoader size={30} color="#00E0FF" />
            <p className="ml-2 text-text-dark-secondary">Actualizando...</p>
          </div>
        )}

        {!isLoading && promociones.length === 0 && !error && (
          <div className="rounded-xl bg-dark-surface py-12 text-center shadow-card-dark">
            <img
              src="/no-results.svg"
              alt="No hay promociones"
              className="mx-auto mb-6 h-32 w-32 opacity-60"
            />
            <h3 className="mb-2 font-display text-xl text-text-dark-primary">
              No se encontraron Promociones
            </h3>
            <p className="mx-auto mb-6 max-w-md text-text-dark-secondary">
              No hay promociones que coincidan con los filtros o no hay promociones registradas.
            </p>
          </div>
        )}

        {promociones.length > 0 && (
          <div className="overflow-hidden rounded-xl bg-dark-surface shadow-card-dark">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm text-text-dark-secondary">
                <thead className="bg-dark-primary/50 font-semibold uppercase">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-4 py-3">Imagen</th>
                    <th className="px-4 py-3">Denominación</th>
                    <th className="px-4 py-3 text-center">Vigencia</th>
                    <th className="px-4 py-3 text-center">Horarios</th>
                    <th className="px-4 py-3 text-right">Precio</th>
                    <th className="px-4 py-3">Sucursal</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3 text-center">Producción</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {promociones.map((promo) => (
                    <tr
                      key={promo.id}
                      className={`transition-colors hover:bg-dark-primary/30 ${
                        !promo.activa ? 'opacity-60' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        {promo.urlImagen ? (
                          <img
                            src={promo.urlImagen}
                            alt={promo.denominacion}
                            className="h-10 w-10 rounded-md object-cover shadow-sm"
                          />
                        ) : (
                          <div className="bg-dark-hover flex h-10 w-10 items-center justify-center rounded-md">
                            <FontAwesomeIcon
                              icon={faImage}
                              className="text-text-dark-secondary/50"
                            />
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-text-dark-primary">
                        <div>{promo.denominacion}</div>
                        {promo.descripcion && (
                          <div className="mt-1 max-w-xs truncate text-xs text-text-dark-secondary">
                            {promo.descripcion}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-center text-xs">
                        <div>{formatearSoloFecha(promo.fechaDesde)}</div>
                        <div className="text-text-dark-secondary">hasta</div>
                        <div>{formatearSoloFecha(promo.fechaHasta)}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-center text-xs">
                        <div>{promo.horaDesde}</div>
                        <div className="text-text-dark-secondary">a</div>
                        <div>{promo.horaHasta}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono">
                        {promo.precioPromocional ? (
                          <div className="text-xs">
                            {promo.tipoPromocion === 'DESCUENTO' ? (
                              <>
                                <div className="text-orange-400 font-semibold">
                                  {promo.precioPromocional.toFixed(0)}% OFF
                                </div>
                                {promo.detalles && promo.detalles.length > 0 && (
                                  <div className="text-text-dark-secondary mt-1">
                                    {(() => {
                                      const totalOriginal = promo.detalles.reduce((total, detalle) => {
                                        const precio = detalle.articuloManufacturado?.precioVenta || 0;
                                        return total + precio * detalle.cantidad;
                                      }, 0);
                                      const descuento = (totalOriginal * promo.precioPromocional) / 100;
                                      const precioFinal = totalOriginal - descuento;
                                      return (
                                        <>
                                          <div className="line-through">${totalOriginal.toFixed(2)}</div>
                                          <div className="text-green-400">${precioFinal.toFixed(2)}</div>
                                        </>
                                      );
                                    })()}
                                  </div>
                                )}
                              </>
                            ) : (
                              <>
                                <FontAwesomeIcon
                                  icon={faDollarSign}
                                  className="mr-1 text-xs text-green-400"
                                />
                                {promo.precioPromocional.toFixed(2)}
                              </>
                            )}
                          </div>
                        ) : (
                          <span className="text-text-dark-secondary">-</span>
                        )}
                      </td>
                      <td className="max-w-xs whitespace-normal px-4 py-3">
                        <div className="text-sm">
                          {promo.sucursal?.nombre || sucursalActiva?.nombre || 'Sin sucursal'}
                        </div>
                        {((promo.detalles && promo.detalles.length > 0) ||
                          (promo.articulos && promo.articulos.length > 0)) && (
                          <div className="mt-1 text-xs text-text-dark-secondary">
                            {promo.detalles?.length || promo.articulos?.length || 0} artículo(s)
                            {promo.detalles && promo.detalles.length > 0 && (
                              <span className="ml-2">
                                (
                                {promo.detalles.reduce(
                                  (total, detalle) => total + (detalle.cantidad || 1),
                                  0
                                )}{' '}
                                unidades)
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {(() => {
                          const hoy = new Date();
                          const fechaHasta = new Date(promo.fechaHasta);
                          const estaVencida = fechaHasta < hoy;

                          if (estaVencida) {
                            return (
                              <span className="rounded-full bg-orange-500/20 px-2 py-1 text-xs font-semibold text-orange-300">
                                Vencida
                              </span>
                            );
                          }

                          return (
                            <span
                              className={`rounded-full px-2 py-1 text-xs font-semibold ${
                                promo.activa
                                  ? 'bg-green-500/20 text-green-300'
                                  : 'bg-red-500/20 text-red-300'
                              }`}
                            >
                              {promo.activa ? 'Activa' : 'Inactiva'}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <EstadoProduccionPromocion promocionId={promo.id} showDetailed={false} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            type="button"
                            callback={() => handleViewPromocion(promo.id)}
                            content={<FontAwesomeIcon icon={faEye} />}
                            className="rounded-md p-1.5 text-blue-400 transition-colors hover:bg-dark-primary/50 hover:text-blue-300"
                            title="Ver Detalle"
                          />
                          <Button
                            type="button"
                            callback={() => handleEditPromocion(promo.id)}
                            content={<FontAwesomeIcon icon={faEdit} />}
                            className="rounded-md p-1.5 text-accent-cyan transition-colors hover:bg-dark-primary/50 hover:text-accent-cyan-hover"
                            title="Editar"
                          />
                          {(() => {
                            const hoy = new Date();
                            const fechaHasta = new Date(promo.fechaHasta);
                            const estaVencida = fechaHasta < hoy;

                            return (
                              <Button
                                type="button"
                                callback={() => {
                                  if (estaVencida) return;
                                  handleToggleActiva(promo);
                                }}
                                content={
                                  <FontAwesomeIcon icon={promo.activa ? faToggleOff : faToggleOn} />
                                }
                                className={`${
                                  estaVencida
                                    ? 'cursor-not-allowed text-gray-500'
                                    : promo.activa
                                    ? 'text-red-400 hover:text-red-300'
                                    : 'text-green-400 hover:text-green-300'
                                } rounded-md p-1.5 transition-colors ${
                                  !estaVencida ? 'hover:bg-dark-primary/50' : ''
                                }`}
                                title={
                                  estaVencida
                                    ? 'Promoción vencida - No se puede activar'
                                    : promo.activa
                                    ? 'Desactivar'
                                    : 'Activar'
                                }
                              />
                            );
                          })()}
                          <Button
                            type="button"
                            callback={() => handleDeletePromocion(promo)}
                            content={<FontAwesomeIcon icon={faTrash} />}
                            className="rounded-md p-1.5 text-red-400 transition-colors hover:bg-dark-primary/50 hover:text-red-300"
                            title="Eliminar"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                itemsPerPage={ITEMS_PER_PAGE_PROMOCIONES}
                totalItems={totalItems}
              />
            )}
          </div>
        )}
      </div>

      {/* Modal de activación con verificación de producción */}
      <ModalActivacionPromocion
        isOpen={modalActivacionOpen}
        onClose={handleCloseModalActivacion}
        promocionId={promocionParaActivar?.id || ''}
        promocionNombre={promocionParaActivar?.denominacion || ''}
        onActivacionExitosa={handleActivacionExitosa}
      />
    </div>
  );
};
