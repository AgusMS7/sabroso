import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { PromocionDto, GetPromocionesQueryDto } from '../../Interfaces/ABM/Promocion';
import { SucursalDto } from '../../Interfaces/ABM/Sucursal';
import SucursalService from '../../API/Requests/SucursalRequests/SucursalService';
import { AxiosError } from 'axios';
import { Button } from '../Botones/Button';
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
  faCheckCircle,
  faCalendarAlt,
  faDollarSign,
  faImage,
  faTrash,
  faEye,
  faSearch,
  faStore,
  faGlobe,
  faClock,
  faPercent,
  faChartLine,
  faExclamationTriangle,
  faUtensils,
} from '@fortawesome/free-solid-svg-icons';
import { notify, ToastAlert } from '../Toast/ToastAlert';
import { PaginationControls } from '../Pagination/PaginationControls';
import { formatearSoloFecha, formatDateToInputTypeDate } from '../../Utils/DateUtils';
import { formatearPrecio } from '../../Utils/CalculosUtils';
import { PromocionDetailImproved } from './PromocionDetailImproved';

const ITEMS_PER_PAGE_PROMOCIONES = 12;

interface PromocionFiltersState {
  denominacion?: string;
  sucursalId?: string;
  activa?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  tipoPromocion?: string;
}

const initialPromocionFilters: PromocionFiltersState = {
  denominacion: '',
  sucursalId: '',
  activa: '',
  fechaDesde: '',
  fechaHasta: '',
  tipoPromocion: '',
};

export const PromocionManagementImproved = () => {
  const navigate = useNavigate();

  const [promociones, setPromociones] = useState<PromocionDto[]>([]);
  const [sucursales, setSucursales] = useState<SucursalDto[]>([]);
  const [filters, setFilters] = useState<PromocionFiltersState>(initialPromocionFilters);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedPromocion, setSelectedPromocion] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE_PROMOCIONES);

  // Cargar datos iniciales
  const loadInitialData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [promocionesResponse, sucursalesResponse] = await Promise.all([
        fetchPromociones(),
        SucursalService.getSucursales({ limit: 100, activa: true }),
      ]);

      if (sucursalesResponse?.data && Array.isArray(sucursalesResponse.data)) {
        setSucursales(sucursalesResponse.data);
      } else if (Array.isArray(sucursalesResponse)) {
        setSucursales(sucursalesResponse);
      }
    } catch (error: any) {
      console.error('Error loading initial data:', error);
      notify(`Error al cargar datos: ${error.message}`, 'error');
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  // Cargar promociones
  const fetchPromociones = useCallback(async () => {
    setIsLoading(true);
    try {
      const queryParams: GetPromocionesQueryDto = {
        page: currentPage,
        limit: ITEMS_PER_PAGE_PROMOCIONES,
      };

      // Agregar filtros si están definidos
      if (filters.denominacion?.trim()) {
        queryParams.denominacion = filters.denominacion.trim();
      }
      if (filters.sucursalId && filters.sucursalId !== '') {
        queryParams.sucursalId = filters.sucursalId;
      }
      if (filters.activa && filters.activa !== '') {
        queryParams.activa = filters.activa === 'true';
      }
      if (filters.fechaDesde) {
        queryParams.fechaDesde = filters.fechaDesde;
      }
      if (filters.fechaHasta) {
        queryParams.fechaHasta = filters.fechaHasta;
      }

      const response = await PromocionService.getPromociones(queryParams);

      if (response && Array.isArray(response.data)) {
        setPromociones(response.data);
        setTotalItems(response.total || response.data.length);
      } else if (Array.isArray(response)) {
        setPromociones(response);
        setTotalItems(response.length);
      } else {
        setPromociones([]);
        setTotalItems(0);
      }
    } catch (error: any) {
      console.error('Error fetching promociones:', error);
      notify(`Error al cargar promociones: ${error.message}`, 'error');
      setPromociones([]);
      setTotalItems(0);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, filters]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    fetchPromociones();
  }, [fetchPromociones]);

  const handleFilterChange = (key: keyof PromocionFiltersState, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleFilterSubmit = () => {
    setCurrentPage(1);
    fetchPromociones();
  };

  const handleClearFilters = () => {
    setFilters(initialPromocionFilters);
    setCurrentPage(1);
  };

  const handleToggleActiva = async (promocion: PromocionDto) => {
    try {
      if (promocion.activa) {
        await PromocionService.deactivatePromocion(promocion.id);
      } else {
        await PromocionService.activatePromocion(promocion.id);
      }
      fetchPromociones();
    } catch (error: any) {
      notify(
        `Error al ${promocion.activa ? 'desactivar' : 'activar'} promoción: ${error.message}`,
        'error'
      );
    }
  };

  const handleCreateNew = () => {
    navigate('/employee/ABM/Promociones/AddOrUpdate');
  };

  const handleEdit = (id: string) => {
    navigate(`/employee/ABM/Promociones/AddOrUpdate/${id}`);
  };

  const handleViewDetail = (id: string) => {
    setSelectedPromocion(id);
  };

  const handleDelete = async (promocion: PromocionDto) => {
    const confirmed = window.confirm(
      `¿Estás seguro de que deseas eliminar la promoción "${promocion.denominacion}"?`
    );
    if (!confirmed) return;

    try {
      await PromocionService.deletePromocion(promocion.id);
      notify(`Promoción "${promocion.denominacion}" eliminada exitosamente`, 'success');
      fetchPromociones();
    } catch (error: any) {
      notify(`Error al eliminar promoción: ${error.message}`, 'error');
    }
  };

  const isActiveNow = (promocion: PromocionDto) => {
    if (!promocion.activa) return false;

    try {
      const now = new Date();

      // Convertir fechas de manera segura
      const fechaDesde = new Date(promocion.fechaDesde + 'T00:00:00');
      const fechaHasta = new Date(promocion.fechaHasta + 'T23:59:59');

      // Verificar que las fechas son válidas
      if (isNaN(fechaDesde.getTime()) || isNaN(fechaHasta.getTime())) {
        return false;
      }

      return now >= fechaDesde && now <= fechaHasta;
    } catch (error) {
      console.warn('Error al validar fechas de promoción:', error);
      return false;
    }
  };

  const getStatusInfo = (promocion: PromocionDto) => {
    if (isActiveNow(promocion)) {
      return {
        text: 'Activa ahora',
        icon: faCheckCircle,
        color: 'text-green-400 bg-green-500/20',
        badge: true,
      };
    }
    if (promocion.activa) {
      return {
        text: 'Programada',
        icon: faClock,
        color: 'text-yellow-400 bg-yellow-500/20',
        badge: true,
      };
    }
    return {
      text: 'Inactiva',
      icon: faTimesCircle,
      color: 'text-red-400 bg-red-500/20',
      badge: true,
    };
  };

  const getSucursalInfo = (promocion: PromocionDto) => {
    if (!promocion.sucursal) {
      return { text: 'Global', icon: faGlobe, color: 'text-accent-cyan' };
    }
    return { text: promocion.sucursal.nombre, icon: faStore, color: 'text-accent-cyan' };
  };

  if (selectedPromocion) {
    return (
      <PromocionDetailImproved
        promocionId={selectedPromocion}
        onClose={() => setSelectedPromocion(null)}
        showActions={true}
      />
    );
  }

  if (isLoadingData) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8">
        <MoonLoader color="#00D2FF" size={40} />
        <p className="mt-4 text-text-dark-secondary">Cargando promociones...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-primary p-6">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="flex items-center text-3xl font-bold text-text-dark-primary">
              <FontAwesomeIcon icon={faTags} className="mr-3 text-accent-cyan" />
              Gestión de Promociones
            </h1>
            <p className="mt-2 text-text-dark-secondary">
              Gestiona las promociones y ofertas especiales
            </p>
          </div>
          <Button
            content={
              <>
                <FontAwesomeIcon icon={faPlus} className="mr-2" />
                Nueva Promoción
              </>
            }
            callback={handleCreateNew}
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
          />
        </div>

        {/* Filtros */}
        <div className="mb-6 rounded-xl bg-dark-surface p-6 shadow-card-dark">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-text-dark-primary">
              <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" />
              Filtros
            </h3>
            <Button
              content={showFilters ? 'Ocultar' : 'Mostrar'}
              callback={() => setShowFilters(!showFilters)}
              className="bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/80"
            />
          </div>

          {showFilters && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
                {/* Búsqueda por nombre */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                    Nombre
                  </label>
                  <div className="relative">
                    <FontAwesomeIcon
                      icon={faSearch}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dark-secondary"
                    />
                    <input
                      type="text"
                      placeholder="Buscar promoción..."
                      value={filters.denominacion || ''}
                      onChange={(e) => handleFilterChange('denominacion', e.target.value)}
                      className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary py-2 pl-10 pr-4 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                    />
                  </div>
                </div>

                {/* Filtro por sucursal */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                    Sucursal
                  </label>
                  <select
                    value={filters.sucursalId || ''}
                    onChange={(e) => handleFilterChange('sucursalId', e.target.value)}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  >
                    <option value="">Todas las sucursales</option>
                    {sucursales.map((sucursal) => (
                      <option key={sucursal.id} value={sucursal.id}>
                        {sucursal.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filtro por estado */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                    Estado
                  </label>
                  <select
                    value={filters.activa || ''}
                    onChange={(e) => handleFilterChange('activa', e.target.value)}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  >
                    <option value="">Todos los estados</option>
                    <option value="true">Activas</option>
                    <option value="false">Inactivas</option>
                  </select>
                </div>

                {/* Filtro por tipo */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                    Tipo
                  </label>
                  <select
                    value={filters.tipoPromocion || ''}
                    onChange={(e) => handleFilterChange('tipoPromocion', e.target.value)}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  >
                    <option value="">Todos los tipos</option>
                    <option value="PRECIO_FIJO">Precio Fijo</option>
                    <option value="DESCUENTO">Descuento Porcentual</option>
                  </select>
                </div>
              </div>

              {/* Segunda fila de filtros - Fechas */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Filtro fecha desde */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                    Fecha desde
                  </label>
                  <input
                    type="date"
                    value={filters.fechaDesde || ''}
                    onChange={(e) => handleFilterChange('fechaDesde', e.target.value)}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>

                {/* Filtro fecha hasta */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-dark-secondary">
                    Fecha hasta
                  </label>
                  <input
                    type="date"
                    value={filters.fechaHasta || ''}
                    onChange={(e) => handleFilterChange('fechaHasta', e.target.value)}
                    min={filters.fechaDesde || undefined}
                    className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2 text-text-dark-primary outline-none transition-all focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <Button
                  content={
                    <>
                      <FontAwesomeIcon icon={faSearch} className="mr-2" />
                      Aplicar Filtros
                    </>
                  }
                  callback={handleFilterSubmit}
                  className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
                />
                <Button
                  content={
                    <>
                      <FontAwesomeIcon icon={faRedo} className="mr-2" />
                      Limpiar
                    </>
                  }
                  callback={handleClearFilters}
                  className="bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/80"
                />
              </div>
            </div>
          )}
        </div>

        {/* Estadísticas rápidas */}
        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-green-500/20 bg-gradient-to-br from-green-500/10 to-green-500/5 p-4">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faCheckCircle} className="mr-3 text-2xl text-green-400" />
              <div>
                <p className="text-sm text-text-dark-secondary">Promociones Activas</p>
                <p className="text-xl font-bold text-green-400">
                  {promociones.filter((p) => isActiveNow(p)).length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-yellow-500/20 bg-gradient-to-br from-yellow-500/10 to-yellow-500/5 p-4">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faClock} className="mr-3 text-2xl text-yellow-400" />
              <div>
                <p className="text-sm text-text-dark-secondary">Programadas</p>
                <p className="text-xl font-bold text-yellow-400">
                  {promociones.filter((p) => p.activa && !isActiveNow(p)).length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-red-500/20 bg-gradient-to-br from-red-500/10 to-red-500/5 p-4">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faTimesCircle} className="mr-3 text-2xl text-red-400" />
              <div>
                <p className="text-sm text-text-dark-secondary">Inactivas</p>
                <p className="text-xl font-bold text-red-400">
                  {promociones.filter((p) => !p.activa).length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-accent-cyan/20 bg-gradient-to-br from-accent-cyan/10 to-accent-cyan/5 p-4">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faTags} className="mr-3 text-2xl text-accent-cyan" />
              <div>
                <p className="text-sm text-text-dark-secondary">Total</p>
                <p className="text-xl font-bold text-accent-cyan">{totalItems}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lista de promociones */}
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <MoonLoader color="#00D2FF" size={40} />
          </div>
        ) : promociones.length === 0 ? (
          <div className="rounded-xl bg-dark-surface p-12 text-center">
            <FontAwesomeIcon icon={faTags} className="mb-4 text-6xl text-text-dark-secondary/50" />
            <h3 className="mb-2 text-xl font-semibold text-text-dark-primary">
              No hay promociones
            </h3>
            <p className="mb-6 text-text-dark-secondary">
              No se encontraron promociones con los filtros aplicados.
            </p>
            <Button
              content={
                <>
                  <FontAwesomeIcon icon={faPlus} className="mr-2" />
                  Crear Primera Promoción
                </>
              }
              callback={handleCreateNew}
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
            />
          </div>
        ) : (
          <>
            {/* Grid de promociones */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
              {promociones.map((promocion) => {
                const statusInfo = getStatusInfo(promocion);
                const sucursalInfo = getSucursalInfo(promocion);

                return (
                  <div
                    key={promocion.id}
                    className="group rounded-xl bg-dark-surface p-6 shadow-card-dark transition-all hover:scale-[1.02] hover:shadow-xl"
                  >
                    {/* Header con estado */}
                    <div className="mb-4 flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-text-dark-primary transition-colors group-hover:text-accent-cyan">
                          {promocion.denominacion}
                        </h3>
                        <div className="mt-1 flex items-center">
                          <FontAwesomeIcon
                            icon={sucursalInfo.icon}
                            className={`mr-2 ${sucursalInfo.color}`}
                          />
                          <span className="text-sm text-text-dark-secondary">
                            {sucursalInfo.text}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.color}`}
                      >
                        <FontAwesomeIcon icon={statusInfo.icon} className="mr-1" />
                        {statusInfo.text}
                      </span>
                    </div>

                    {/* Imagen */}
                    {promocion.urlImagen && (
                      <div className="mb-4 overflow-hidden rounded-lg">
                        <img
                          src={promocion.urlImagen}
                          alt={promocion.denominacion}
                          className="h-32 w-full object-cover transition-transform group-hover:scale-105"
                        />
                      </div>
                    )}

                    {/* Información de precio */}
                    <div className="mb-4 rounded-lg bg-dark-primary/50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-text-dark-secondary">
                          Precio promocional:
                        </span>
                        <span className="text-lg font-bold text-accent-cyan">
                          {(() => {
                            if (promocion.tipoPromocion === 'PRECIO_FIJO') {
                              return formatearPrecio(promocion.precioPromocional || 0);
                            } else {
                              // Para descuento, calcular precio final basado en artículos
                              const precioOriginal =
                                promocion.articulos?.reduce(
                                  (sum, art) =>
                                    sum + Number(art.precioVenta || 0) * (art.cantidad || 1),
                                  0
                                ) || 0;
                              const descuento =
                                (precioOriginal * Number(promocion.precioPromocional || 0)) / 100;
                              return formatearPrecio(precioOriginal - descuento);
                            }
                          })()}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-text-dark-secondary">
                        {promocion.tipoPromocion === 'PRECIO_FIJO'
                          ? 'Tipo: Precio fijo'
                          : `Tipo: Descuento (${promocion.precioPromocional || 0}%)`}
                      </div>
                    </div>

                    {/* Fechas */}
                    <div className="mb-4 text-sm text-text-dark-secondary">
                      <div className="flex items-center">
                        <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                        <span>
                          {formatearSoloFecha(promocion.fechaDesde)} -{' '}
                          {formatearSoloFecha(promocion.fechaHasta)}
                        </span>
                      </div>
                    </div>

                    {/* Artículos */}
                    {promocion.detalles && promocion.detalles.length > 0 && (
                      <div className="mb-4">
                        <div className="mb-2 text-xs text-text-dark-secondary">
                          <FontAwesomeIcon icon={faUtensils} className="mr-1" />
                          {promocion.detalles.length} artículo
                          {promocion.detalles.length !== 1 ? 's' : ''}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {promocion.detalles.slice(0, 3).map((detalle, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center rounded-md bg-accent-cyan/10 px-2 py-1 text-xs text-accent-cyan"
                            >
                              {detalle.cantidad}x {detalle.articuloManufacturado?.denominacion}
                            </span>
                          ))}
                          {promocion.detalles.length > 3 && (
                            <span className="inline-flex items-center rounded-md bg-text-dark-secondary/10 px-2 py-1 text-xs text-text-dark-secondary">
                              +{promocion.detalles.length - 3} más
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Acciones */}
                    <div className="flex gap-2">
                      <Button
                        content={<FontAwesomeIcon icon={faEye} />}
                        callback={() => handleViewDetail(promocion.id)}
                        className="flex-1 bg-dark-primary text-accent-cyan hover:bg-dark-primary/80"
                        title="Ver detalle"
                      />
                      <Button
                        content={<FontAwesomeIcon icon={faEdit} />}
                        callback={() => handleEdit(promocion.id)}
                        className="flex-1 bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
                        title="Editar"
                      />
                      <Button
                        content={
                          <FontAwesomeIcon icon={promocion.activa ? faToggleOn : faToggleOff} />
                        }
                        callback={() => handleToggleActiva(promocion)}
                        className={`flex-1 ${
                          promocion.activa
                            ? 'bg-yellow-500 text-dark-primary hover:bg-yellow-600'
                            : 'bg-green-500 text-white hover:bg-green-600'
                        }`}
                        title={promocion.activa ? 'Desactivar' : 'Activar'}
                      />
                      <Button
                        content={<FontAwesomeIcon icon={faTrash} />}
                        callback={() => handleDelete(promocion)}
                        className="flex-1 bg-red-500 text-white hover:bg-red-600"
                        title="Eliminar"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="mt-8">
                <PaginationControls
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </>
        )}

        <ToastAlert />
      </div>
    </div>
  );
};

export default PromocionManagementImproved;
