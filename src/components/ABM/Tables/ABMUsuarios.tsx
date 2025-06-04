import { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import UsuarioService from '../../../API/Requests/UsuarioRequests/UsuarioService';
import { UsuarioDto, GetUsuariosQueryDto, SystemRole } from '../../../Interfaces/ABM/Usuario';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUsers, // Icono para la sección de usuarios
  faEye, 
  faEdit, 
  faToggleOn, 
  faToggleOff, 
  faPlus, 
  faFilter, 
  faRedo,
  faTimesCircle,
  faUserCheck,
  faUserSlash,
  faKey,
  faEnvelope,
  faUserTag,
  faQuestionCircle
} from '@fortawesome/free-solid-svg-icons';
import { formatDateForDisplay } from '../../../Utils/DateUtils'; // Si queremos mostrar fechas de creación/actualización
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';

const ITEMS_PER_PAGE_USUARIOS = 10;

// Interfaz para los filtros del ABM Usuarios (simplificada por ahora)
interface UsuarioFiltersState extends Omit<GetUsuariosQueryDto, 'page' | 'limit' | 'sortBy' | 'order' | 'activo'> {
  activo?: string; // 'true', 'false', o '' para todos
}

const initialUsuarioFilters: UsuarioFiltersState = {
  role: undefined,
  activo: '', // Por defecto todos (ni true ni false)
  username: undefined,
  email: undefined
};

export const ABMUsuarios = () => {
  const navigate = useNavigate();
  const [usuarios, setUsuarios] = useState<UsuarioDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<UsuarioFiltersState>(initialUsuarioFilters);
  const [activeFilters, setActiveFilters] = useState<GetUsuariosQueryDto>({});
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const fetchUsuarios = useCallback(async (currentAppliedFilters: GetUsuariosQueryDto, page: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: GetUsuariosQueryDto = {
        ...currentAppliedFilters,
        page: page,
        limit: ITEMS_PER_PAGE_USUARIOS,
      };
      // Convertir el filtro 'activo' de string a boolean si es necesario para el backend
      if (currentAppliedFilters.activo === 'true') {
        params.activo = true;
      } else if (currentAppliedFilters.activo === 'false') {
        params.activo = false;
      } else {
        delete params.activo; // Si es '' o undefined, no enviar el filtro
      }

      const response = await UsuarioService.getUsuarios(params);
      setUsuarios(response.data);
      setTotalItems(response.total);
      setTotalPages(response.totalPages);
      if (response.page) setCurrentPage(response.page);
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMsg = axiosError.response?.data?.message || axiosError.message || 'Error al cargar los usuarios.';
      setError(errorMsg);
      notify(errorMsg, 'error');
      setUsuarios([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsuarios(activeFilters, currentPage);
  }, [activeFilters, currentPage, fetchUsuarios]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value === '' ? undefined : value }));
  };

  const handleApplyFilters = () => {
    setCurrentPage(1); // Reset page a 1 al aplicar filtros
    const processedFilters: GetUsuariosQueryDto = { ...filters };
    if (filters.activo === 'true') {
      processedFilters.activo = true;
    } else if (filters.activo === 'false') {
      processedFilters.activo = false;
    } else {
      delete processedFilters.activo; // No enviar si es '' (todos)
    }
    setActiveFilters(processedFilters);
  };

  const handleClearFilters = () => {
    setFilters(initialUsuarioFilters);
    setCurrentPage(1);
    setActiveFilters({});
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleToggleActivo = async (usuario: UsuarioDto) => {
    try {
      if (usuario.activo) {
        await UsuarioService.deactivateUsuario(usuario.id);
        notify(`Usuario ${usuario.username} desactivado`, 'success');
      } else {
        await UsuarioService.activateUsuario(usuario.id);
        notify(`Usuario ${usuario.username} activado`, 'success');
      }
      fetchUsuarios(activeFilters, currentPage); // Recargar
    } catch (error) {
      const axiosError = error as AxiosError;
      notify(axiosError.response?.data?.message || axiosError.message || 'Error al cambiar estado del usuario', 'error');
    }
  };
  
  const handleEditUsuario = (usuarioId: string) => navigate(`/employee/ABM/Usuarios/edit/${usuarioId}`);
  const handleAddUsuario = () => navigate('/employee/ABM/Usuarios/newRegister');

  const getRoleClassName = (role: SystemRole | string) => {
    switch(role) {
        case SystemRole.ADMINISTRADOR: return 'bg-red-500/80 text-white';
        case SystemRole.EMPLEADO: return 'bg-blue-500/80 text-white';
        case SystemRole.CLIENTE: return 'bg-green-500/80 text-white';
        default: return 'bg-gray-500/80 text-white';
    }
  }

  const renderUserFilters = () => (
    <div className="mb-6 p-4 bg-dark-surface rounded-lg shadow-card-dark">
        <h3 className="text-lg font-semibold text-text-dark-primary mb-4 flex items-center">
          <FontAwesomeIcon icon={faFilter} className="mr-2 text-accent-cyan" /> Filtros de Usuarios
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-end">
            <div>
                <label htmlFor="username" className="block text-sm font-medium text-text-dark-secondary mb-1">Username</label>
                <input type="text" name="username" id="username" value={filters.username || ''} onChange={handleFilterChange} placeholder="Buscar por username..." className="input-style" />
            </div>
            <div>
                <label htmlFor="email" className="block text-sm font-medium text-text-dark-secondary mb-1">Email</label>
                <input type="text" name="email" id="email" value={filters.email || ''} onChange={handleFilterChange} placeholder="Buscar por email..." className="input-style" />
            </div>
            <div>
                <label htmlFor="role" className="block text-sm font-medium text-text-dark-secondary mb-1">Rol</label>
                <select name="role" id="role" value={filters.role || ''} onChange={handleFilterChange} className="input-style">
                    <option value="">Todos los Roles</option>
                    {Object.values(SystemRole).map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)} 
                </select>
            </div>
            <div>
                <label htmlFor="activo" className="block text-sm font-medium text-text-dark-secondary mb-1">Estado</label>
                <select name="activo" id="activo" value={filters.activo || ''} onChange={handleFilterChange} className="input-style">
                    <option value="">Todos</option>
                    <option value="true">Activo</option>
                    <option value="false">Inactivo</option>
                </select>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:col-span-full md:col-auto justify-end md:col-start-3 lg:col-start-4">
                <Button content={<><FontAwesomeIcon icon={faFilter} className="mr-2"/>Aplicar</>} callback={handleApplyFilters} className="btn-primary w-full sm:w-auto justify-center"/>
                <Button content={<><FontAwesomeIcon icon={faRedo} className="mr-2"/>Limpiar</>} callback={handleClearFilters} className="btn-secondary w-full sm:w-auto justify-center"/>
            </div>
        </div>
         <style jsx>{`
            .input-style {
                @apply w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70;
            }
            .btn-primary {
                @apply bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 text-sm font-medium;
            }
            .btn-secondary {
                 @apply bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 text-sm font-medium;
            }
        `}</style>
    </div>
  );

  if (isLoading && usuarios.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando usuarios...</p>
      </div>
    );
  }
  
  if (error && usuarios.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
        <FontAwesomeIcon icon={faTimesCircle} className="text-5xl text-accent-red mb-4" />
        <h2 className="text-xl font-semibold text-text-dark-primary mb-2">Error al Cargar Usuarios</h2>
        <p className="text-text-dark-secondary mb-4">{error}</p>
        <Button content={<><FontAwesomeIcon icon={faRedo} className="mr-2"/>Reintentar</>} callback={() => fetchUsuarios(activeFilters, currentPage)} />
      </div>
    );
  }

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary flex items-center">
            <FontAwesomeIcon icon={faUsers} className="mr-3 text-accent-cyan" /> Gestión de Usuarios
          </h1>
          <Button 
            content={<><FontAwesomeIcon icon={faPlus} className="mr-2"/>Nuevo Usuario</>} 
            callback={handleAddUsuario} 
            className="bg-accent-green text-dark-primary hover:bg-accent-green-hover"
          />
        </div>

        {renderUserFilters()}

        {isLoading && <div className="flex justify-center my-4"><MoonLoader size={30} color="#00E0FF" /><p className="ml-2 text-text-dark-secondary">Actualizando...</p></div>}

        {!isLoading && usuarios.length === 0 && !error && (
           <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
             <img src="/no-results.svg" alt="No hay usuarios" className="mx-auto mb-6 h-32 w-32 opacity-60" />
             <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron Usuarios</h3>
             <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
               No hay usuarios que coincidan con los filtros actuales o no hay usuarios registrados.
             </p>
           </div>
        )}

        {usuarios.length > 0 && (
          <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Nombre Completo</th>
                    <th className="px-4 py-3 text-center">Rol</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {usuarios.map((usuario) => (
                    <tr key={usuario.id} className={`hover:bg-dark-primary/30 transition-colors ${!usuario.activo ? 'opacity-60 bg-gray-800/30' : 'even:bg-dark-primary/10'}`}>
                      <td className="px-4 py-3 font-medium text-text-dark-primary whitespace-nowrap">{usuario.username}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{usuario.email}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{usuario.nombre || ''} {usuario.apellido || ''}</td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${getRoleClassName(usuario.role)}`}>
                            {usuario.role.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full flex items-center justify-center gap-1.5 ${usuario.activo ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                           <FontAwesomeIcon icon={usuario.activo ? faUserCheck : faUserSlash} size="sm"/> {usuario.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Button type="button" content={<FontAwesomeIcon icon={faEdit} />} callback={() => handleEditUsuario(usuario.id)} className="btn-icon-accent" title="Editar Usuario"/>
                          <Button 
                            type="button" 
                            callback={() => handleToggleActivo(usuario)} 
                            content={<FontAwesomeIcon icon={usuario.activo ? faToggleOff : faToggleOn} />} 
                            className={`${usuario.activo ? 'btn-icon-danger' : 'btn-icon-success'}`} 
                            title={usuario.activo ? 'Desactivar Usuario' : 'Activar Usuario'}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 0 && (
              <PaginationControls currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} itemsPerPage={ITEMS_PER_PAGE_USUARIOS} totalItems={totalItems} />
            )}
          </div>
        )}
      </div>
      <ToastAlert />
      <style jsx>{`
        .input-style {
            @apply w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan transition-all placeholder:text-text-dark-secondary/70;
        }
        .btn-primary {
            @apply bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 text-sm font-medium;
        }
        .btn-secondary {
            @apply bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 text-sm font-medium;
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