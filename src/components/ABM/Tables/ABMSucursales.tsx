import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService';
import { SucursalDto, GetSucursalesQueryDto } from '../../../Interfaces/ABM/Sucursal';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBuilding,
  faEdit,
  faToggleOn,
  faToggleOff,
  faPlus,
  faFilter,
  faRedo,
  faTimesCircle,
  faClock,
  faMapMarkerAlt,
  faTrash,
  faEye,
  faSortUp,
  faSortDown,
  faSync,
  faArrowLeft,
} from '@fortawesome/free-solid-svg-icons';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { ConfirmationModal } from '../../Modal/ConfirmationModal';
import { ABMPageHeader } from '../Common/ABMPageHeader';

const ITEMS_PER_PAGE_SUCURSALES = 10;

interface SucursalFiltersState extends Omit<GetSucursalesQueryDto, 'page' | 'limit' | 'activa'> {
  activa?: string;
  id?: string;
}

const initialSucursalFilters: SucursalFiltersState = {
  nombre: undefined,
  activa: '',
  id: '',
};

const ABMSucursales = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sucursales, setSucursales] = useState<SucursalDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<SucursalFiltersState>(initialSucursalFilters);
  const [activeFilters, setActiveFilters] = useState<GetSucursalesQueryDto>({});

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [sortField, setSortField] = useState<'nombre' | 'empresa' | 'estado'>('nombre');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const fetchSucursales = useCallback(
    async (currentAppliedFilters: GetSucursalesQueryDto, page: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const params: GetSucursalesQueryDto = {
          ...currentAppliedFilters,
          page: page,
          limit: ITEMS_PER_PAGE_SUCURSALES,
        };

        // Limpiar filtros vacíos
        if (params.id === '') delete params.id;
        if (params.nombre === '') delete params.nombre;

        // Si hay un ID específico, buscar solo esa sucursal
        if (params.id && params.id.trim() !== '') {
          try {
            const sucursalById = await SucursalService.getSucursalById(params.id.trim());
            setSucursales([sucursalById]);
            setTotalItems(1);
            setTotalPages(1);
            setCurrentPage(1);
            return;
          } catch (idError) {
            console.warn('Sucursal no encontrada por ID, realizando búsqueda general');
            delete params.id;
          }
        }

        const response = await SucursalService.getSucursales(params);
        setSucursales(response.data);
        setTotalItems(response.total);
        setTotalPages(response.totalPages);
        if (response.page) setCurrentPage(response.page);
      } catch (err) {
        const axiosError = err as AxiosError;
        const errorMsg =
          (axiosError.response?.data as { message?: string })?.message ||
          axiosError.message ||
          'Error al cargar sucursales.';
        setError(errorMsg);
        notify(errorMsg, 'error');
        setSucursales([]);
        setTotalItems(0);
        setTotalPages(0);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchSucursales(activeFilters, currentPage);
  }, [activeFilters, currentPage, fetchSucursales]);

  // Refresh cuando se vuelve de editar/crear
  useEffect(() => {
    // Si venimos con estado de refresh, recargar los datos
    if (location.state?.refresh) {
      console.log('🔄 Refrescando tabla de sucursales...');
      fetchSucursales(activeFilters, currentPage);
      // Limpiar el estado para evitar recargas innecesarias
      window.history.replaceState({}, document.title);
    }
  }, [location.state, activeFilters, currentPage, fetchSucursales]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value === '' ? undefined : value }));
  };

  const handleApplyFilters = () => {
  const applied: GetSucursalesQueryDto = {};
  if (filters.nombre) applied.nombre = filters.nombre;
  if (filters.id) applied.id = filters.id;
  if (filters.activa === 'true') applied.activa = true;
  else if (filters.activa === 'false') applied.activa = false;
  setCurrentPage(1);
  setActiveFilters(applied);
  };

  const handleClearFilters = () => {
    setFilters(initialSucursalFilters);
    setCurrentPage(1);
    setActiveFilters({});
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const toggleSort = (field: 'nombre' | 'empresa' | 'estado') => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const compareStrings = (a?: string, b?: string) => (a || '').localeCompare(b || '', 'es', { sensitivity: 'base' });

  const handleToggleActiva = async (sucursal: SucursalDto) => {
    try {
      if (sucursal.activa) {
        await SucursalService.deactivateSucursal(sucursal.id);
        notify(`Sucursal ${sucursal.nombre} desactivada`, 'success');
      } else {
        await SucursalService.activateSucursal(sucursal.id);
        notify(`Sucursal ${sucursal.nombre} activada`, 'success');
      }
      fetchSucursales(activeFilters, currentPage);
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

  const handleEditSucursal = (id: string) => navigate(`/employee/ABM/Sucursales/edit/${id}`);
  const handleViewSucursal = (id: string) => navigate(`/employee/ABM/Sucursales/detail/${id}`);
  const handleAddSucursal = () => navigate('/employee/ABM/Sucursales/newRegister');
  const handleRefresh = () => {
    console.log('🔄 Refresh manual de sucursales');
    fetchSucursales(activeFilters, currentPage);
  };

  const handleDeleteSucursal = async (sucursal: SucursalDto) => {
    // Business rule: debe quedar al menos 1 sucursal en total
    if (totalItems <= 1 || sucursales.length <= 1) {
      notify('No se puede eliminar la última sucursal. Debe existir al menos una.', 'error');
      return;
    }

    // Show more detailed confirmation message
    let confirmMessage = `¿Estás seguro de que deseas eliminar la sucursal "${sucursal.nombre}"?`;

    // Check if sucursal has promotions
    if (sucursal.promociones && sucursal.promociones.length > 0) {
      confirmMessage += `\n\n⚠️ ADVERTENCIA: Esta sucursal tiene ${sucursal.promociones.length} promoción(es) asociada(s). Primero debes eliminar o reasignar las promociones antes de eliminar la sucursal.`;
    }

    confirmMessage += '\n\nEsta acción no se puede deshacer.';

    if (window.confirm(confirmMessage)) {
      try {
        await SucursalService.deleteSucursal(sucursal.id);
        notify(`Sucursal ${sucursal.nombre} eliminada`, 'success');
        fetchSucursales(activeFilters, currentPage);
      } catch (error) {
        // Error handling is now done in the service
        console.error('Error al eliminar sucursal:', error);
      }
    }
  };

  const renderFilters = () => (
    <div className="mb-6 rounded-lg bg-dark-surface p-4 shadow-card-dark">
      <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
        <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" /> Filtros
      </h3>
      <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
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
            htmlFor="nombre"
            className="mb-1 block text-sm font-medium text-text-dark-secondary"
          >
            Nombre
          </label>
          <input
            type="text"
            name="nombre"
            id="nombre"
            value={filters.nombre || ''}
            onChange={handleFilterChange}
            placeholder="Buscar por nombre..."
            className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/70 focus:ring-2 focus:ring-accent-cyan"
          />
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
            <option value="">Todas</option>
            <option value="true">Activa</option>
            <option value="false">Inactiva</option>
          </select>
        </div>
        <div className="flex flex-col items-end justify-end gap-3 sm:col-span-full sm:flex-row md:col-span-1">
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

  if (isLoading && sucursales.length === 0) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 shadow-card-dark">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando sucursales...</p>
      </div>
    );
  }

  if (error && sucursales.length === 0 && !isLoading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 text-center shadow-card-dark">
        <FontAwesomeIcon icon={faTimesCircle} className="text-accent-red mb-4 text-5xl" />
        <h2 className="mb-2 text-xl font-semibold text-text-dark-primary">
          Error al Cargar Sucursales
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
          callback={() => fetchSucursales(activeFilters, currentPage)}
          className="bg-accent-cyan px-4 py-2 text-sm text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 lg:p-12 font-body">
      <ToastAlert />
      <div className="mx-auto max-w-screen-xl">
        <ABMPageHeader
          title="Gestión de Sucursales"
          subtitle="Administra las sucursales de la empresa"
          icon={faBuilding}
          backPath="/employee"
          addLink="/employee/ABM/Sucursales/newRegister"
          addTitle="Nueva Sucursal"
          totalLabel={`Mostrando ${sucursales.length} de ${totalItems}`}
          searchValue={filters.nombre || ''}
          onSearchChange={(v) => {
            setFilters((prev) => ({ ...prev, nombre: v || undefined }));
            setActiveFilters((prev) => ({ ...prev, nombre: v || undefined }));
            setCurrentPage(1);
          }}
          filtersContent={(
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
              <div className="sm:col-span-1">
                <label className="block text-xs mb-1 text-text-dark-secondary">ID</label>
                <input
                  type="text"
                  value={filters.id || ''}
                  onChange={(e) => setFilters((p) => ({ ...p, id: e.target.value || undefined }))}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  placeholder="Buscar por ID"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="block text-xs mb-1 text-text-dark-secondary">Estado</label>
                <select
                  value={filters.activa || ''}
                  onChange={(e) => setFilters((p) => ({ ...p, activa: e.target.value || undefined }))}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                >
                  <option value="">Todas</option>
                  <option value="true">Activa</option>
                  <option value="false">Inactiva</option>
                </select>
              </div>
              <div className="flex items-end gap-2">
                <Button
                  type="button"
                  content={
                    <>
                      <FontAwesomeIcon icon={faFilter} className="mr-2" />
                      Aplicar
                    </>
                  }
                  callback={handleApplyFilters}
                  className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
                />
                <Button
                  type="button"
                  content={<FontAwesomeIcon icon={faRedo} />}
                  callback={handleClearFilters}
                  className="bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary"
                />
              </div>
            </div>
          )}
        />

        {isLoading && (
          <div className="my-4 flex justify-center">
            <MoonLoader size={30} color="#00E0FF" />
            <p className="ml-2 text-text-dark-secondary">Actualizando...</p>
          </div>
        )}

        {!isLoading && sucursales.length === 0 && !error && (
          <div className="rounded-xl bg-dark-surface py-12 text-center shadow-card-dark">
            <img
              src="/no-results.svg"
              alt="No hay sucursales"
              className="mx-auto mb-6 h-32 w-32 opacity-60"
            />
            <h3 className="mb-2 font-display text-xl text-text-dark-primary">
              No se encontraron Sucursales
            </h3>
            <p className="mx-auto mb-6 max-w-md text-text-dark-secondary">
              No hay sucursales que coincidan con los filtros o no hay sucursales registradas.
            </p>
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faPlus} className="mr-2" />
                  Crear Primera Sucursal
                </>
              }
              callback={handleAddSucursal}
              className="rounded-lg bg-accent-cyan px-4 py-2 text-dark-primary hover:bg-accent-cyan-hover"
            />
          </div>
        )}

        {sucursales.length > 0 && (
          <div className="overflow-hidden rounded-xl bg-dark-surface shadow-card-dark">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-4 py-3">
                      <button onClick={() => toggleSort('nombre')} className="flex items-center gap-2">
                        <span className={`${sortField === 'nombre' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Nombre</span>
                        <span className="inline-flex flex-col items-center leading-none -my-1">
                          <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'nombre' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                          <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'nombre' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                        </span>
                      </button>
                    </th>
                    <th className="px-4 py-3 text-center">Horarios</th>
                    <th className="px-4 py-3">Dirección</th>
                    <th className="px-4 py-3">
                      <button onClick={() => toggleSort('empresa')} className="flex items-center gap-2">
                        <span className={`${sortField === 'empresa' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Empresa</span>
                        <span className="inline-flex flex-col items-center leading-none -my-1">
                          <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'empresa' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                          <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'empresa' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                        </span>
                      </button>
                    </th>
                    <th className="px-4 py-3 text-center">
                      <button onClick={() => toggleSort('estado')} className="flex items-center gap-2 justify-center">
                        <span className={`${sortField === 'estado' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Estado</span>
                        <span className="inline-flex flex-col items-center leading-none -my-1">
                          <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'estado' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                          <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'estado' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                        </span>
                      </button>
                    </th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {sucursales.slice().sort((a,b) => {
                    const dir = sortDir === 'asc' ? 1 : -1;
                    if (sortField === 'nombre') return compareStrings(a.nombre, b.nombre) * dir;
                    if (sortField === 'empresa') return compareStrings(a.empresa?.nombre, b.empresa?.nombre) * dir;
                    const ae = a.activa ? 'activa' : 'inactiva';
                    const be = b.activa ? 'activa' : 'inactiva';
                    return compareStrings(ae, be) * dir;
                  }).map((sucursal) => (
                    <tr
                      key={sucursal.id}
                      className={`transition-colors hover:bg-dark-primary/30 ${
                        !sucursal.activa ? 'opacity-60' : ''
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-text-dark-primary">
                        <div className="flex items-center">
                          <FontAwesomeIcon icon={faBuilding} className="mr-2 text-accent-cyan" />
                          {sucursal.nombre}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-center text-xs">
                        <div className="flex items-center justify-center">
                          <FontAwesomeIcon icon={faClock} className="mr-1 text-accent-cyan" />
                          <div>
                            <div>{sucursal.horarioApertura?.substring(0, 5) || 'N/A'}</div>
                            <div className="text-text-dark-secondary">a</div>
                            <div>{sucursal.horarioCierre?.substring(0, 5) || 'N/A'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-xs whitespace-normal px-4 py-3">
                        <div className="flex items-start">
                          <FontAwesomeIcon
                            icon={faMapMarkerAlt}
                            className="mr-2 mt-0.5 flex-shrink-0 text-accent-cyan"
                          />
                          <div>
                            {sucursal.domicilio ? (
                              <>
                                <div className="text-sm">
                                  {sucursal.domicilio.calle} {sucursal.domicilio.numero}
                                  {sucursal.domicilio.numeroDpto &&
                                    ` - Dpto ${sucursal.domicilio.numeroDpto}`}
                                  {sucursal.domicilio.pisoDpto &&
                                    ` Piso ${sucursal.domicilio.pisoDpto}`}
                                </div>
                                <div className="text-xs text-text-dark-secondary">
                                  {sucursal.domicilio.localidad} (CP:{' '}
                                  {sucursal.domicilio.codigoPostal})
                                </div>
                                {sucursal.domicilio.direccionCompleta && (
                                  <div className="text-xs italic text-text-dark-secondary/80">
                                    {sucursal.domicilio.direccionCompleta}
                                  </div>
                                )}
                              </>
                            ) : (
                              <span className="text-text-dark-secondary">Sin dirección</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="text-sm">{sucursal.empresa?.nombre || 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-semibold ${
                            sucursal.activa
                              ? 'bg-green-500/20 text-green-300'
                              : 'bg-red-500/20 text-red-300'
                          }`}
                        >
                          {sucursal.activa ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            type="button"
                            callback={() => handleViewSucursal(sucursal.id)}
                            content={<FontAwesomeIcon icon={faEye} />}
                            className="rounded-md p-1.5 text-blue-400 transition-colors hover:bg-dark-primary/50 hover:text-blue-300"
                            title="Ver Detalle"
                          />
                          <Button
                            type="button"
                            callback={() => handleEditSucursal(sucursal.id)}
                            content={<FontAwesomeIcon icon={faEdit} />}
                            className="rounded-md p-1.5 text-accent-cyan transition-colors hover:bg-dark-primary/50 hover:text-accent-cyan-hover"
                            title="Editar"
                          />
                          <Button
                            type="button"
                            callback={() => handleToggleActiva(sucursal)}
                            content={
                              <FontAwesomeIcon icon={sucursal.activa ? faToggleOff : faToggleOn} />
                            }
                            className={`${
                              sucursal.activa
                                ? 'text-red-400 hover:text-red-300'
                                : 'text-green-400 hover:text-green-300'
                            } rounded-md p-1.5 transition-colors hover:bg-dark-primary/50`}
                            title={sucursal.activa ? 'Desactivar' : 'Activar'}
                          />
                          {(totalItems <= 1 || sucursales.length <= 1) ? (
                            <ConfirmationModal
                              triggerButtonContent={<FontAwesomeIcon icon={faTrash} />}
                              triggerButtonClassName="rounded-md p-1.5 text-red-400 transition-colors hover:bg-dark-primary/50 hover:text-red-300"
                              variant="warning"
                              contentText="No puedes eliminar la última sucursal"
                              aditionalInfo="Debe existir al menos una sucursal en el sistema."
                              confirmationText="Entendido"
                              hideCancel
                              callback={() => {}}
                            />
                          ) : (
                            <ConfirmationModal
                              triggerButtonContent={<FontAwesomeIcon icon={faTrash} />}
                              triggerButtonClassName="rounded-md p-1.5 text-red-400 transition-colors hover:bg-dark-primary/50 hover:text-red-300"
                              variant="warning"
                              contentText={`Eliminar sucursal "${sucursal.nombre}"`}
                              aditionalInfo={<span>Esta acción es irreversible y se eliminará toda la información referida a esta sucursal.</span>}
                              confirmationText="Eliminar definitivamente"
                              callback={() => handleDeleteSucursal(sucursal)}
                            />
                          )}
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
                itemsPerPage={ITEMS_PER_PAGE_SUCURSALES}
                totalItems={totalItems}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ABMSucursales;
