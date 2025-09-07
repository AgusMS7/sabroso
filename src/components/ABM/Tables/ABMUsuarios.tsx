import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import UsuarioService from '../../../API/Requests/UsuarioRequests/UsuarioService';
import { UsuarioDto, GetUsuariosQueryDto, SystemRole } from '../../../Interfaces/ABM/Usuario';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUsers,
  faEdit,
  faToggleOn,
  faToggleOff,
  faRedo,
  faTimesCircle,
  faUserCheck,
  faUserSlash,
  faSortUp,
  faSortDown,
} from '@fortawesome/free-solid-svg-icons';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { ABMPageHeader } from '../Common/ABMPageHeader';

const ITEMS_PER_PAGE_USUARIOS = 10;

export const ABMUsuarios = () => {
  const navigate = useNavigate();
  const [usuarios, setUsuarios] = useState<UsuarioDto[]>([]);
  const [filteredUsuarios, setFilteredUsuarios] = useState<UsuarioDto[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortField, setSortField] = useState<'username' | 'role' | 'estado'>('username');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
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

  const applyFilters = useCallback((term: string) => {
    let filtered = usuarios;
    if (term.trim() !== '') {
      filtered = filtered.filter(usuario =>
        usuario.username?.toLowerCase().includes(term.toLowerCase())
      );
    }
    setFilteredUsuarios(filtered);
  }, [usuarios]);

  useEffect(() => {
    applyFilters(searchTerm);
  }, [usuarios, searchTerm, applyFilters]);

  const handleSearch = (term: string) => {
    setSearchTerm(term);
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
    <div className="p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <ABMPageHeader
          title="Gestión de Usuarios"
          icon={faUsers}
          addLink={'/employee/ABM/Usuarios/newRegister'}
          addTitle={'Nuevo Usuario'}
          totalLabel={`Mostrando ${filteredUsuarios.length} de ${totalItems}`}
          searchValue={searchTerm}
          onSearchChange={handleSearch}
          backPath={'/employee'}
        />

        {isLoading && <div className="flex justify-center my-4"><MoonLoader size={30} color="#00E0FF" /><p className="ml-2 text-text-dark-secondary">Actualizando...</p></div>}

        {!isLoading && filteredUsuarios.length === 0 && !error && (
          <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
            {searchTerm ? (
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
                    <th className="px-4 py-3">
                      <button onClick={() => { setSortDir(prev => (sortField==='username' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('username'); }} className="flex items-center gap-2">
                        <span className={`${sortField === 'username' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Username</span>
                        <span className="inline-flex flex-col items-center leading-none -my-1">
                          <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'username' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                          <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'username' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                        </span>
                      </button>
                    </th>
                    <th className="px-4 py-3 text-center">
                      <button onClick={() => { setSortDir(prev => (sortField==='role' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('role'); }} className="flex items-center gap-2 justify-center">
                        <span className={`${sortField === 'role' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Rol</span>
                        <span className="inline-flex flex-col items-center leading-none -my-1">
                          <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'role' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                          <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'role' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                        </span>
                      </button>
                    </th>
                    <th className="px-4 py-3 text-center">
                      <button onClick={() => { setSortDir(prev => (sortField==='estado' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('estado'); }} className="flex items-center gap-2 justify-center">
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
                  {filteredUsuarios.slice().sort((a,b) => {
                    const dir = sortDir === 'asc' ? 1 : -1;
                    if (sortField === 'username') {
                      const au = (a.username || '').toLowerCase();
                      const bu = (b.username || '').toLowerCase();
                      return au.localeCompare(bu, 'es', { sensitivity: 'base' }) * dir;
                    } else if (sortField === 'role') {
                      const ar = (a.role || '').toString().toLowerCase();
                      const br = (b.role || '').toString().toLowerCase();
                      return ar.localeCompare(br, 'es', { sensitivity: 'base' }) * dir;
                    } else {
                      const ae = a.deletedAt ? 'inactivo' : 'activo';
                      const be = b.deletedAt ? 'inactivo' : 'activo';
                      return ae.localeCompare(be, 'es', { sensitivity: 'base' }) * dir;
                    }
                  }).map((usuario) => (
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
            {totalPages > 0 && !searchTerm && (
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
