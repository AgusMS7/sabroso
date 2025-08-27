import { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import UsuarioService from '../../../API/Requests/UsuarioRequests/UsuarioService';
import { UsuarioDto, GetUsuariosQueryDto, SystemRole } from '../../../Interfaces/ABM/Usuario';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUsers,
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
  faSearch,
} from '@fortawesome/free-solid-svg-icons';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';

const ITEMS_PER_PAGE_USUARIOS = 10;

export const ABMUsuarios = () => {
  const navigate = useNavigate();
  const [usuarios, setUsuarios] = useState<UsuarioDto[]>([]);
  const [filteredUsuarios, setFilteredUsuarios] = useState<UsuarioDto[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const fetchUsuarios = useCallback(async (page: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: GetUsuariosQueryDto = {
        page: page,
        limit: ITEMS_PER_PAGE_USUARIOS,
      };

      const response = await UsuarioService.getUsuarios(params);
      setUsuarios(response.users);
      setFilteredUsuarios(response.users);
      setTotalItems(response.total);
      setTotalPages(Math.ceil(response.total / response.limit));
      setCurrentPage(response.page);
    } catch (err) {
      const axiosError = err as AxiosError;
      const errorMsg = (axiosError.response?.data as any)?.message || 'Error al cargar los usuarios.';
      setError(errorMsg);
      notify(errorMsg, 'error');
      setUsuarios([]);
      setFilteredUsuarios([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsuarios(currentPage);
  }, [currentPage, fetchUsuarios]);

  const applyFilters = useCallback((term: string, role: string) => {
    let filtered = usuarios;

    if (term.trim() !== '') {
      filtered = filtered.filter(usuario =>
        usuario.username?.toLowerCase().includes(term.toLowerCase())
      );
    }

    if (role !== '') {
      filtered = filtered.filter(usuario => usuario.role === role);
    }

    setFilteredUsuarios(filtered);
  }, [usuarios]);

  useEffect(() => {
    // Aplicar filtros cuando cambien los usuarios
    applyFilters(searchTerm, selectedRole);
  }, [usuarios, searchTerm, selectedRole, applyFilters]);

  const handleSearch = (term: string) => {
    setSearchTerm(term);
  };

  const handleRoleFilter = (role: string) => {
    setSelectedRole(role);
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleToggleActivo = async (usuario: UsuarioDto) => {
    try {
      if (usuario.deletedAt) {
        await UsuarioService.activateUsuario(usuario.id);
        notify(`Usuario ${usuario.username} activado`, 'success');
      } else {
        await UsuarioService.deactivateUsuario(usuario.id);
        notify(`Usuario ${usuario.username} desactivado`, 'success');
      }
      fetchUsuarios(currentPage);
    } catch (error) {
      const axiosError = error as AxiosError;
      notify((axiosError.response?.data as any)?.message || 'Error al cambiar estado del usuario', 'error');
    }
  };
  
  const handleEditUsuario = (usuarioId: string) => navigate(`/employee/ABM/Usuarios/edit/${usuarioId}`);
  const handleAddUsuario = () => navigate('/employee/ABM/Usuarios/newRegister');

  const getRoleClassName = (role: SystemRole | string) => {
    switch(role) {
        case SystemRole.ADMINISTRADOR: return 'bg-red-500/80 text-white';
        case SystemRole.CAJERO: return 'bg-blue-500/80 text-white';
        case SystemRole.COCINERO: return 'bg-indigo-500/80 text-white';
        case SystemRole.CLIENTE: return 'bg-green-500/80 text-white';
        default: return 'bg-gray-500/80 text-white';
    }
  }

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
        <Button 
          type="button"
          content={<><FontAwesomeIcon icon={faRedo} className="mr-2"/>Reintentar</>} 
          callback={() => fetchUsuarios(currentPage)} 
        />
      </div>
    );
  }

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 md:mb-8">
          <Button
            content="Volver al Dashboard"
            type="button"
            callback={() => navigate('/employee')}
            className="mb-4 sm:mb-0 bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
          <Button 
            type="button"
            content={<><FontAwesomeIcon icon={faPlus} className="mr-2"/>Nuevo Usuario</>} 
            callback={handleAddUsuario} 
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center gap-2 text-sm"
          />
        </div>

        <div className="flex items-center gap-3 mb-6 md:mb-8">
          <FontAwesomeIcon icon={faUsers} className="text-4xl lg:text-5xl text-accent-cyan drop-shadow-lg" />
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
            Gestión de Usuarios CyberChic
          </h1>
        </div>

        {/* Search Bar y Filtro de Rol */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <FontAwesomeIcon icon={faSearch} className="text-text-dark-secondary" />
              </div>
              <input
                type="text"
                placeholder="Buscar por username..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-dark-surface border border-border-dark-subtle rounded-lg text-text-dark-primary placeholder-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent transition-colors"
              />
            </div>
            <div className="flex-shrink-0">
              <select
                value={selectedRole}
                onChange={(e) => handleRoleFilter(e.target.value)}
                className="px-4 py-2 bg-dark-surface border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent transition-colors"
              >
                <option value="">Todos los Roles</option>
                {Object.values(SystemRole).map(role => (
                  <option key={role} value={role}>{role.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </div>
          {(searchTerm || selectedRole) && (
            <p className="text-sm text-text-dark-secondary">
              Mostrando {filteredUsuarios.length} de {usuarios.length} usuarios en esta página
            </p>
          )}
        </div>

        {isLoading && <div className="flex justify-center my-4"><MoonLoader size={30} color="#00E0FF" /><p className="ml-2 text-text-dark-secondary">Actualizando...</p></div>}

        {!isLoading && filteredUsuarios.length === 0 && !error && (
          <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
            {(searchTerm || selectedRole) ? (
              <>
                <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron usuarios</h3>
                <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                  No hay usuarios que coincidan con los filtros aplicados. Intenta con otros términos de búsqueda.
                </p>
                <Button
                  type="button"
                  content="Limpiar filtros"
                  callback={() => {
                    setSearchTerm('');
                    setSelectedRole('');
                    setFilteredUsuarios(usuarios);
                  }}
                  className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold"
                />
              </>
            ) : (
              <>
                <h3 className="text-xl font-display text-text-dark-primary mb-2">No hay usuarios registrados</h3>
                <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                  No hay usuarios registrados en el sistema.
                </p>
              </>
            )}
          </div>
        )}

        {filteredUsuarios.length > 0 && (
          <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3 text-center">Rol</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {filteredUsuarios.map((usuario) => (
                    <tr key={usuario.id} className={`hover:bg-dark-primary/30 transition-colors ${usuario.deletedAt ? 'opacity-60 bg-gray-800/30' : 'even:bg-dark-primary/10'}`}>
                      <td className="px-4 py-3 font-medium text-text-dark-primary whitespace-nowrap">{usuario.username}</td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${getRoleClassName(usuario.role)}`}>
                            {usuario.role.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full flex items-center justify-center gap-1.5 ${!usuario.deletedAt ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                           <FontAwesomeIcon icon={!usuario.deletedAt ? faUserCheck : faUserSlash} size="sm"/> {!usuario.deletedAt ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Button 
                            type="button" 
                            content={<FontAwesomeIcon icon={faEdit} />} 
                            callback={() => handleEditUsuario(usuario.id)} 
                            className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors" 
                            title="Editar Usuario"
                          />
                          <Button 
                            type="button" 
                            callback={() => handleToggleActivo(usuario)} 
                            content={<FontAwesomeIcon icon={!usuario.deletedAt ? faToggleOff : faToggleOn} />} 
                            className={`${!usuario.deletedAt ? 'text-accent-magenta hover:text-accent-magenta-hover' : 'text-green-500 hover:text-green-400'} p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors`} 
                            title={!usuario.deletedAt ? 'Desactivar Usuario' : 'Activar Usuario'}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 0 && !searchTerm && !selectedRole && (
              <PaginationControls 
                currentPage={currentPage} 
                totalPages={totalPages} 
                onPageChange={handlePageChange} 
                itemsPerPage={ITEMS_PER_PAGE_USUARIOS} 
                totalItems={totalItems} 
              />
            )}
          </div>
        )}
      </div>
      <ToastAlert />
    </div>
  );
}; 