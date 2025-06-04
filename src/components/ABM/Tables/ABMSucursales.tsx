import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService';
import { SucursalDto, GetSucursalesQueryDto } from '../../../Interfaces/ABM/Sucursal';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faStore, 
  faEdit, 
  faToggleOn, 
  faToggleOff, 
  faPlus, 
  faFilter, 
  faRedo,
  faTimesCircle,
  faCheckCircle,
  faExclamationTriangle,
  faBuilding, faMapMarkerAlt, faStoreAltSlash
} from '@fortawesome/free-solid-svg-icons';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';

const ITEMS_PER_PAGE_SUCURSALES = 10;

interface SucursalFiltersState extends Omit<GetSucursalesQueryDto, 'page' | 'limit' | 'sortBy' | 'order' | 'activa' | 'esCasaMatriz'> {
  activa?: string; // 'true', 'false', o '' para todos
  esCasaMatriz?: string;
}

const initialSucursalFilters: SucursalFiltersState = {
  nombre: undefined,
  localidad: undefined,
  activa: '', // Todos
  esCasaMatriz: '' //Todas
};

export const ABMSucursales = () => {
  const navigate = useNavigate();
  const [sucursales, setSucursales] = useState<SucursalDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<SucursalFiltersState>(initialSucursalFilters);
  const [activeFilters, setActiveFilters] = useState<GetSucursalesQueryDto>({});
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const fetchSucursales = useCallback(async (currentAppliedFilters: GetSucursalesQueryDto, page: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: GetSucursalesQueryDto = {
        ...currentAppliedFilters,
        page: page,
        limit: ITEMS_PER_PAGE_SUCURSALES,
      };
      if (currentAppliedFilters.activa === 'true') params.activa = true;
      else if (currentAppliedFilters.activa === 'false') params.activa = false;
      else delete params.activa;

      if (currentAppliedFilters.esCasaMatriz === 'true') params.esCasaMatriz = true;
      else if (currentAppliedFilters.esCasaMatriz === 'false') params.esCasaMatriz = false;
      else delete params.esCasaMatriz;

      const response = await SucursalService.getSucursales(params);
      setSucursales(response.data);
      setTotalItems(response.total);
      setTotalPages(response.totalPages);
      if (response.page) setCurrentPage(response.page);
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMsg = axiosError.response?.data?.message || axiosError.message || 'Error al cargar las sucursales.';
      setError(errorMsg);
      notify(errorMsg, 'error');
      setSucursales([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSucursales(activeFilters, currentPage);
  }, [activeFilters, currentPage, fetchSucursales]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value === '' ? undefined : value }));
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    setActiveFilters(filters as GetSucursalesQueryDto); // Cast as GetSucursalesQueryDto after processing string to boolean
  };

  const handleClearFilters = () => {
    setFilters(initialSucursalFilters);
    setCurrentPage(1);
    setActiveFilters({});
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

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
      notify(axiosError.response?.data?.message || axiosError.message || 'Error al cambiar estado', 'error');
    }
  };
  
  const handleEditSucursal = (id: string) => navigate(`/employee/ABM/Sucursales/edit/${id}`);
  const handleAddSucursal = () => navigate('/employee/ABM/Sucursales/newRegister');

  const renderFilters = () => (
    <div className="mb-6 p-4 bg-dark-surface rounded-lg shadow-card-dark">
        <h3 className="text-lg font-semibold text-text-dark-primary mb-4 flex items-center">
          <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" /> Filtros
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
            <div>
                <label htmlFor="nombre" className="block text-sm font-medium text-text-dark-secondary mb-1">Nombre</label>
                <input type="text" name="nombre" id="nombre" value={filters.nombre || ''} onChange={handleFilterChange} placeholder="Buscar por nombre..." className="input-style" />
            </div>
            <div>
                <label htmlFor="localidad" className="block text-sm font-medium text-text-dark-secondary mb-1">Localidad</label>
                <input type="text" name="localidad" id="localidad" value={filters.localidad || ''} onChange={handleFilterChange} placeholder="Buscar por localidad..." className="input-style" />
            </div>
            <div>
                <label htmlFor="activa" className="block text-sm font-medium text-text-dark-secondary mb-1">Estado</label>
                <select name="activa" id="activa" value={filters.activa || ''} onChange={handleFilterChange} className="input-style">
                    <option value="">Todos</option>
                    <option value="true">Activa</option>
                    <option value="false">Inactiva</option>
                </select>
            </div>
             <div>
                <label htmlFor="esCasaMatriz" className="block text-sm font-medium text-text-dark-secondary mb-1">Tipo</label>
                <select name="esCasaMatriz" id="esCasaMatriz" value={filters.esCasaMatriz || ''} onChange={handleFilterChange} className="input-style">
                    <option value="">Todas</option>
                    <option value="true">Casa Matriz</option>
                    <option value="false">Sucursal Regular</option>
                </select>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:col-span-full md:col-span-auto justify-end items-end md:col-start-3 lg:col-start-4">
                <Button content={<><FontAwesomeIcon icon={faFilter} className="mr-2"/>Aplicar</>} callback={handleApplyFilters} className="btn-primary w-full sm:w-auto justify-center"/>
                <Button content={<><FontAwesomeIcon icon={faRedo} className="mr-2"/>Limpiar</>} callback={handleClearFilters} className="btn-secondary w-full sm:w-auto justify-center"/>
            </div>
        </div>
    </div>
  );

  if (isLoading && sucursales.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando sucursales...</p>
      </div>
    );
  }
  
  if (error && sucursales.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
        <FontAwesomeIcon icon={faTimesCircle} className="text-5xl text-accent-red mb-4" />
        <h2 className="text-xl font-semibold text-text-dark-primary mb-2">Error al Cargar Sucursales</h2>
        <p className="text-text-dark-secondary mb-4">{error}</p>
        <Button content={<><FontAwesomeIcon icon={faRedo} className="mr-2"/>Reintentar</>} callback={() => fetchSucursales(activeFilters, currentPage)} />
      </div>
    );
  }

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <ToastAlert />
      <div className="max-w-screen-xl mx-auto">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary flex items-center">
            <FontAwesomeIcon icon={faBuilding} className="mr-3 text-accent-cyan" /> Gestión de Sucursales
          </h1>
          <Button 
            content={<><FontAwesomeIcon icon={faPlus} className="mr-2"/>Nueva Sucursal</>} 
            callback={handleAddSucursal} 
            className="bg-accent-green text-dark-primary hover:bg-accent-green-hover"
          />
        </div>

        {renderFilters()}

        {isLoading && <div className="flex justify-center my-4"><MoonLoader size={30} color="#00E0FF" /><p className="ml-2 text-text-dark-secondary">Actualizando...</p></div>}

        {!isLoading && sucursales.length === 0 && !error && (
           <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
             <img src="/no-results.svg" alt="No hay sucursales" className="mx-auto mb-6 h-32 w-32 opacity-60" /> {/* Considerar un SVG específico para sucursales */}
             <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron Sucursales</h3>
             <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
               No hay sucursales que coincidan con los filtros o no hay sucursales registradas.
             </p>
           </div>
        )}

        {sucursales.length > 0 && (
          <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Dirección (Localidad)</th>
                    <th className="px-4 py-3 text-center">Casa Matriz</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {sucursales.map((suc) => (
                    <tr key={suc.id} className={`hover:bg-dark-primary/30 transition-colors ${!suc.activa ? 'opacity-60 bg-gray-800/30' : 'even:bg-dark-primary/10'}`}>
                      <td className="px-4 py-3 font-medium text-text-dark-primary whitespace-nowrap">{suc.nombre}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{`${suc.direccion.calle} ${suc.direccion.numero}, ${suc.direccion.localidad}`}</td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${suc.esCasaMatriz ? 'bg-accent-purple/80 text-white' : 'bg-gray-500/80 text-white'}`}>
                            {suc.esCasaMatriz ? 'SÍ' : 'NO'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full flex items-center justify-center gap-1.5 ${suc.activa ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                           <FontAwesomeIcon icon={suc.activa ? faCheckCircle : faStoreAltSlash} size="sm"/> {suc.activa ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Button type="button" content={<FontAwesomeIcon icon={faEdit} />} callback={() => handleEditSucursal(suc.id)} className="btn-icon-accent" title="Editar Sucursal"/>
                          <Button 
                            type="button" 
                            callback={() => handleToggleActiva(suc)} 
                            content={<FontAwesomeIcon icon={suc.activa ? faToggleOff : faToggleOn} />} 
                            className={`${suc.activa ? 'btn-icon-danger' : 'btn-icon-success'}`} 
                            title={suc.activa ? 'Desactivar' : 'Activar'}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 0 && (
              <PaginationControls currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} itemsPerPage={ITEMS_PER_PAGE_SUCURSALES} totalItems={totalItems} />
            )}
          </div>
        )}
      </div>
      <style jsx>{`
        .input-style {
            @apply w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70;
        }
        .btn-primary {
            @apply bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 text-sm font-medium rounded-lg;
        }
        .btn-secondary {
            @apply bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 text-sm font-medium rounded-lg;
        }
        .btn-icon-accent {
            @apply text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors;
        }
        .btn-icon-danger {
            @apply text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors;
        }
        .btn-icon-success {
            @apply text-green-500 hover:text-green-400 p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors;
        }
      `}</style>
    </div>
  );
}; 