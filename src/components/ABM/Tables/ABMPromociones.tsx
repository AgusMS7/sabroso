import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PromocionService from '../../../API/Requests/PromocionRequests/PromocionService';
import { PromocionDto, GetPromocionesQueryDto } from '../../../Interfaces/ABM/Promocion';
import { SucursalDto } from '../../../Interfaces/ABM/Sucursal';
import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService';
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
  faCheckCircle,
  faCalendarAlt,
  faDollarSign,
  faImage,
  faTrash,
  faEye
} from '@fortawesome/free-solid-svg-icons';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { formatearSoloFecha, formatDateToInputTypeDate } from '../../../Utils/DateUtils';

const ITEMS_PER_PAGE_PROMOCIONES = 10;

interface PromocionFiltersState extends Omit<GetPromocionesQueryDto, 'page' | 'limit' | 'sortBy' | 'order' | 'activa' | 'fechaDesde' | 'fechaHasta'> {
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
  id: ''
};

export const ABMPromociones = () => {
  const navigate = useNavigate();
  const [promociones, setPromociones] = useState<PromocionDto[]>([]);
  const [sucursales, setSucursales] = useState<SucursalDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<PromocionFiltersState>(initialPromocionFilters);
  const [activeFilters, setActiveFilters] = useState<GetPromocionesQueryDto>({});
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const fetchSucursalesParaFiltro = useCallback(async () => {
    try {
      const response = await SucursalService.getSucursales({ limit: 500, activa: true }); 
      setSucursales(response.data);
    } catch (err) {
      console.error("Error al cargar sucursales para filtro:", err);
      notify("Error al cargar sucursales para el filtro", "error");
    }
  }, []);

  useEffect(() => {
    fetchSucursalesParaFiltro();
  }, [fetchSucursalesParaFiltro]);

  const fetchPromociones = useCallback(async (currentAppliedFilters: GetPromocionesQueryDto, page: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: GetPromocionesQueryDto = {
        ...currentAppliedFilters,
        page: page,
        limit: ITEMS_PER_PAGE_PROMOCIONES,
      };
      
      // Procesar filtro de estado activa
      if (currentAppliedFilters.activa === 'true') params.activa = true;
      else if (currentAppliedFilters.activa === 'false') params.activa = false;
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
          console.warn('Promoción no encontrada por ID, realizando búsqueda general');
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
      const errorMsg = (axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al cargar promociones.';
      setError(errorMsg);
      notify(errorMsg, 'error');
      setPromociones([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPromociones(activeFilters, currentPage);
  }, [activeFilters, currentPage, fetchPromociones]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value === '' ? undefined : value }));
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
        await PromocionService.deactivatePromocion(promo.id);
        notify(`Promoción ${promo.denominacion} desactivada`, 'success');
      } else {
        await PromocionService.activatePromocion(promo.id);
        notify(`Promoción ${promo.denominacion} activada`, 'success');
      }
      fetchPromociones(activeFilters, currentPage);
    } catch (error) {
      const axiosError = error as AxiosError;
      notify((axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al cambiar estado', 'error');
    }
  };
  
  const handleEditPromocion = (id: string) => navigate(`/employee/ABM/Promociones/edit/${id}`);
  const handleViewPromocion = (id: string) => navigate(`/employee/ABM/Promociones/detail/${id}`);
  const handleAddPromocion = () => navigate('/employee/ABM/Promociones/newRegister');

  const handleDeletePromocion = async (promo: PromocionDto) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar la promoción "${promo.denominacion}"?`)) {
      try {
        await PromocionService.deletePromocion(promo.id);
        notify(`Promoción ${promo.denominacion} eliminada`, 'success');
        fetchPromociones(activeFilters, currentPage);
      } catch (error) {
        const axiosError = error as AxiosError;
        notify((axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al eliminar promoción', 'error');
      }
    }
  };

  const renderFilters = () => (
    <div className="mb-6 p-4 bg-dark-surface rounded-lg shadow-card-dark">
        <h3 className="text-lg font-semibold text-text-dark-primary mb-4 flex items-center">
          <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" /> Filtros
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 items-end">
            <div>
                <label htmlFor="id" className="block text-sm font-medium text-text-dark-secondary mb-1">ID</label>
                <input type="text" name="id" id="id" value={filters.id || ''} onChange={handleFilterChange} placeholder="Buscar por ID..." className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70" />
            </div>
            <div>
                <label htmlFor="denominacion" className="block text-sm font-medium text-text-dark-secondary mb-1">Denominación</label>
                <input type="text" name="denominacion" id="denominacion" value={filters.denominacion || ''} onChange={handleFilterChange} placeholder="Buscar por nombre..." className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70" />
            </div>
            <div>
                <label htmlFor="fechaDesde" className="block text-sm font-medium text-text-dark-secondary mb-1">Fecha Desde</label>
                <input type="date" name="fechaDesde" id="fechaDesde" value={filters.fechaDesde || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70" />
            </div>
            <div>
                <label htmlFor="fechaHasta" className="block text-sm font-medium text-text-dark-secondary mb-1">Fecha Hasta</label>
                <input type="date" name="fechaHasta" id="fechaHasta" value={filters.fechaHasta || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70" />
            </div>
            <div>
                <label htmlFor="sucursalId" className="block text-sm font-medium text-text-dark-secondary mb-1">Sucursal</label>
                <select name="sucursalId" id="sucursalId" value={filters.sucursalId || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70">
                    <option value="">Todas las Sucursales</option>
                    {sucursales && sucursales.length > 0 ? sucursales.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>) : <option value="" disabled>No hay sucursales disponibles</option>} 
                </select>
            </div>
            <div>
                <label htmlFor="activa" className="block text-sm font-medium text-text-dark-secondary mb-1">Estado</label>
                <select name="activa" id="activa" value={filters.activa || ''} onChange={handleFilterChange} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70">
                    <option value="">Todos</option>
                    <option value="true">Activa</option>
                    <option value="false">Inactiva</option>
                </select>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:col-span-full md:col-span-1 xl:col-span-1 justify-end items-end">
                <Button type="button" content={<><FontAwesomeIcon icon={faFilter} className="mr-2"/>Aplicar</>} callback={handleApplyFilters} className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 text-sm font-medium w-full sm:w-auto justify-center"/>
                <Button type="button" content={<><FontAwesomeIcon icon={faRedo} className="mr-2"/>Limpiar</>} callback={handleClearFilters} className="bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 text-sm font-medium w-full sm:w-auto justify-center"/>
            </div>
        </div>
    </div>
  );

  if (isLoading && promociones.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando promociones...</p>
      </div>
    );
  }
  
  if (error && promociones.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
        <FontAwesomeIcon icon={faTimesCircle} className="text-5xl text-accent-red mb-4" />
        <h2 className="text-xl font-semibold text-text-dark-primary mb-2">Error al Cargar Promociones</h2>
        <p className="text-text-dark-secondary mb-4">{error}</p>
        <Button type="button" content={<><FontAwesomeIcon icon={faRedo} className="mr-2"/>Reintentar</>} callback={() => fetchPromociones(activeFilters, currentPage)} className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 text-sm" />
      </div>
    );
  }

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <ToastAlert />
      <div className="max-w-screen-xl mx-auto">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary flex items-center">
            <FontAwesomeIcon icon={faTags} className="mr-3 text-accent-cyan" /> Gestión de Promociones
          </h1>
          <Button 
            type="button"
            content={<><FontAwesomeIcon icon={faPlus} className="mr-2"/>Nueva Promoción</>} 
            callback={handleAddPromocion} 
            className="bg-accent-green text-dark-primary hover:bg-accent-green-hover px-4 py-2 rounded-lg shadow-sm"
          />
        </div>

        {renderFilters()}

        {isLoading && <div className="flex justify-center my-4"><MoonLoader size={30} color="#00E0FF" /><p className="ml-2 text-text-dark-secondary">Actualizando...</p></div>}

        {!isLoading && promociones.length === 0 && !error && (
           <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
             <img src="/no-results.svg" alt="No hay promociones" className="mx-auto mb-6 h-32 w-32 opacity-60" />
             <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron Promociones</h3>
             <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
               No hay promociones que coincidan con los filtros o no hay promociones registradas.
             </p>
           </div>
        )}

        {promociones.length > 0 && (
          <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-4 py-3">Imagen</th>
                    <th className="px-4 py-3">Denominación</th>
                    <th className="px-4 py-3 text-center">Vigencia</th>
                    <th className="px-4 py-3 text-center">Horarios</th>
                    <th className="px-4 py-3 text-right">Precio</th>
                    <th className="px-4 py-3">Sucursal</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {promociones.map((promo) => (
                    <tr key={promo.id} className={`hover:bg-dark-primary/30 transition-colors ${!promo.activa ? 'opacity-60' : ''}`}>
                       <td className="px-4 py-3">
                        {promo.urlImagen ? (
                          <img src={promo.urlImagen} alt={promo.denominacion} className="h-10 w-10 rounded-md object-cover shadow-sm" />
                        ) : (
                          <div className="h-10 w-10 rounded-md bg-dark-hover flex items-center justify-center">
                            <FontAwesomeIcon icon={faImage} className="text-text-dark-secondary/50"/>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-text-dark-primary font-medium">
                        <div>{promo.denominacion}</div>
                        {promo.descripcion && (
                          <div className="text-xs text-text-dark-secondary mt-1 truncate max-w-xs">
                            {promo.descripcion}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center text-xs">
                        <div>{formatearSoloFecha(promo.fechaDesde)}</div>
                        <div className="text-text-dark-secondary">hasta</div>
                        <div>{formatearSoloFecha(promo.fechaHasta)}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center text-xs">
                        <div>{promo.horaDesde}</div>
                        <div className="text-text-dark-secondary">a</div>
                        <div>{promo.horaHasta}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right font-mono">
                        {promo.precioPromocional ? (
                          <>
                            <FontAwesomeIcon icon={faDollarSign} className="text-xs text-green-400 mr-1" />
                            {promo.precioPromocional.toFixed(2)}
                          </>
                        ) : (
                          <span className="text-text-dark-secondary">-</span>
                        )}
                      </td>
                       <td className="px-4 py-3 whitespace-normal max-w-xs">
                        <div className="text-sm">{promo.sucursal?.nombre || 'N/A'}</div>
                        {promo.articulos && promo.articulos.length > 0 && (
                          <div className="text-xs text-text-dark-secondary mt-1">
                            {promo.articulos.length} artículo(s)
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${promo.activa ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                          {promo.activa ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button 
                            type="button"
                            callback={() => handleViewPromocion(promo.id)} 
                            content={<FontAwesomeIcon icon={faEye}/>} 
                            className="text-blue-400 hover:text-blue-300 p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                            title="Ver Detalle"
                          />
                          <Button 
                            type="button"
                            callback={() => handleEditPromocion(promo.id)} 
                            content={<FontAwesomeIcon icon={faEdit}/>} 
                            className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                            title="Editar"
                          />
                          <Button 
                            type="button"
                            callback={() => handleToggleActiva(promo)} 
                            content={<FontAwesomeIcon icon={promo.activa ? faToggleOff : faToggleOn}/>} 
                            className={`${promo.activa ? 'text-red-400 hover:text-red-300' : 'text-green-400 hover:text-green-300'} p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors`}
                            title={promo.activa ? 'Desactivar' : 'Activar'}
                          />
                          <Button 
                            type="button"
                            callback={() => handleDeletePromocion(promo)} 
                            content={<FontAwesomeIcon icon={faTrash}/>} 
                            className="text-red-400 hover:text-red-300 p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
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
    </div>
  );
}; 