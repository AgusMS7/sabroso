import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useAuth0Enhanced } from '../../Auth0/Auth0ProviderWithNavigate';
import {
  faUsers,
  faEye,
  faEdit,
  faToggleOn,
  faToggleOff,
  faPlus,
  faFilter,
  faRedo,
  faSearch,
  faUserCheck,
  faUserSlash,
  faUserTag,
  faIdCard,
  faCrown,
  faTruck,
  faUser
, faSortUp, faSortDown } from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { notify } from '../../Toast/ToastAlert';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { ABMPageHeader } from '../Common/ABMPageHeader';
import UsuarioManagementService from '../../../API/Services/UsuarioManagementService';
import {
  UsuarioCompletoDto,
  SystemRole,
  GetUsuariosQueryDto
} from '../../../Interfaces/ABM/Usuario';

const ITEMS_PER_PAGE = 10;

const roleIcons = {
  [SystemRole.ADMINISTRADOR]: { icon: faCrown, color: 'text-red-400', bg: 'bg-red-500/20' },
  [SystemRole.CAJERO]: { icon: faUserTag, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  [SystemRole.COCINERO]: { icon: faUserTag, color: 'text-indigo-400', bg: 'bg-indigo-500/20' },
  [SystemRole.DELIVERY]: { icon: faTruck, color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
  [SystemRole.CLIENTE]: { icon: faUser, color: 'text-green-400', bg: 'bg-green-500/20' }
};

const roleDisplayNames = {
  [SystemRole.ADMINISTRADOR]: 'Administrador',
  [SystemRole.CAJERO]: 'Cajero',
  [SystemRole.COCINERO]: 'Cocinero',
  [SystemRole.DELIVERY]: 'Delivery',
  [SystemRole.CLIENTE]: 'Cliente'
};

export const UsuarioManagementTable = () => {
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0Enhanced();

  // Estados principales
  const [usuarios, setUsuarios] = useState<UsuarioCompletoDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  // Estados de filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('');

  // Estados de carga individual
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});

  // Ordenamiento
  const [sortField, setSortField] = useState<'usuario' | 'rol' | 'estado'>('usuario');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const fetchUsuarios = useCallback(async (page: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const token = await getAccessTokenSilently();
      const params: GetUsuariosQueryDto = {
        page,
        limit: ITEMS_PER_PAGE,
        ...(searchTerm && { username: searchTerm }),
        ...(selectedRole && { role: selectedRole as SystemRole })
      };

      const response = await UsuarioManagementService.getUsuarios(params, token);
      
      // Obtener información completa para cada usuario
      const usuariosCompletos = await Promise.all(
        response.users.map(async (usuario) => {
          try {
            return await UsuarioManagementService.getUsuarioCompleto(usuario.id, token);
          } catch (error) {
            console.warn('Error al obtener información completa para usuario:', usuario.id);
            return usuario as UsuarioCompletoDto;
          }
        })
      );

      setUsuarios(usuariosCompletos);
      setTotalItems(response.total);
      setTotalPages(Math.ceil(response.total / ITEMS_PER_PAGE));
      setCurrentPage(page);
    } catch (error) {
      console.error('❌ Error al cargar usuarios:', error);
      setError('Error al cargar la lista de usuarios');
      notify('Error al cargar los usuarios', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, selectedRole, getAccessTokenSilently]);

  useEffect(() => {
    fetchUsuarios(1);
  }, [fetchUsuarios]);

  const toggleSort = (field: 'usuario' | 'rol' | 'estado') => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('asc'); }
  };
  const compareStrings = (a?: string, b?: string) => (a || '').localeCompare(b || '', 'es', { sensitivity: 'base' });





  const handleToggleStatus = async (usuario: UsuarioCompletoDto) => {
    const isActive = !usuario.deletedAt;
    const action = isActive ? 'desactivar' : 'activar';

    if (!confirm(`¿Está seguro que desea ${action} a ${usuario.username}?`)) {
      return;
    }

    setLoadingStates(prev => ({ ...prev, [usuario.id]: true }));

    try {
      const token = await getAccessTokenSilently();
      await UsuarioManagementService.toggleUsuarioStatus(usuario.id, !isActive, token);
      notify(`Usuario ${isActive ? 'desactivado' : 'activado'} exitosamente`, 'success');
      fetchUsuarios(currentPage);
    } catch (error) {
      console.error(`❌ Error al ${action} usuario:`, error);
      notify(`Error al ${action} el usuario`, 'error');
    } finally {
      setLoadingStates(prev => ({ ...prev, [usuario.id]: false }));
    }
  };

  const handlePageChange = (page: number) => {
    fetchUsuarios(page);
  };

  const getUsuarioDisplayInfo = (usuario: UsuarioCompletoDto) => {
    const baseInfo = {
      nombre: usuario.username,
      email: '',
      info: 'Sin información adicional'
    };

    if (usuario.role === SystemRole.CLIENTE && usuario.clienteInfo) {
      return {
        nombre: usuario.clienteInfo.nombre 
          ? `${usuario.clienteInfo.nombre} ${usuario.clienteInfo.apellido || ''}`.trim()
          : usuario.username,
        email: usuario.clienteInfo.email || '',
        info: usuario.clienteInfo.telefono ? `Tel: ${usuario.clienteInfo.telefono}` : 'Cliente registrado'
      };
    }

    if (usuario.role === SystemRole.DELIVERY && usuario.deliveryInfo) {
      return {
        nombre: `${usuario.deliveryInfo.nombre} ${usuario.deliveryInfo.apellido}`,
        email: usuario.deliveryInfo.email,
        info: `${usuario.deliveryInfo.vehiculo || 'Vehículo no especificado'} - ${usuario.deliveryInfo.estado}`
      };
    }

    return baseInfo;
  };

  if (isLoading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8 shadow-card-dark">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando usuarios...</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <ABMPageHeader
          title="Gestión de Usuarios"
          subtitle="Administra usuarios del sistema y sus roles"
          icon={faUsers}
          backPath="/employee"
          addLink="/employee/ABM/Usuarios/newRegister"
          addTitle="Nuevo Usuario"
          totalLabel={`Mostrando ${usuarios.length} de ${totalItems}`}
          searchValue={searchTerm}
          onSearchChange={(v) => setSearchTerm(v)}
          filtersContent={(
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
              <div className="sm:col-span-1">
                <label className="block text-xs mb-1 text-text-dark-secondary">Rol</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                >
                  <option value="">Todos</option>
                  {Object.entries(roleDisplayNames).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        />

        {/* Tabla */}
        <div className="rounded-xl bg-dark-surface shadow-card-dark overflow-hidden">
          {error ? (
            <div className="p-8 text-center">
              <p className="text-red-400 mb-4">{error}</p>
              <Button
                type="button"
                content="Reintentar"
                callback={() => fetchUsuarios(currentPage)}
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
              />
            </div>
          ) : usuarios.length === 0 ? (
            <div className="p-8 text-center">
              <FontAwesomeIcon icon={faUsers} className="mx-auto mb-4 text-4xl text-text-dark-secondary" />
              <p className="text-text-dark-secondary mb-4">No se encontraron usuarios</p>
              <Button
                type="button"
                content="Crear primer usuario"
                callback={() => navigate('/employee/ABM/Usuarios/newRegister')}
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-dark-hover uppercase font-semibold">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm text-text-dark-primary">
                        <button onClick={() => toggleSort('usuario')} className="flex items-center gap-2">
                          <span className={`${sortField === 'usuario' ? 'text-accent-cyan' : ''}`}>Usuario</span>
                          <span className="inline-flex flex-col items-center leading-none -my-1">
                            <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'usuario' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                            <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'usuario' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                          </span>
                        </button>
                      </th>
                      <th className="px-6 py-4 text-left text-sm text-text-dark-primary">
                        <button onClick={() => toggleSort('rol')} className="flex items-center gap-2">
                          <span className={`${sortField === 'rol' ? 'text-accent-cyan' : ''}`}>Rol</span>
                          <span className="inline-flex flex-col items-center leading-none -my-1">
                            <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'rol' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                            <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'rol' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                          </span>
                        </button>
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-text-dark-primary">
                        Auth0 ID
                      </th>
                      <th className="px-6 py-4 text-left text-sm text-text-dark-primary">
                        <button onClick={() => toggleSort('estado')} className="flex items-center gap-2">
                          <span className={`${sortField === 'estado' ? 'text-accent-cyan' : ''}`}>Estado</span>
                          <span className="inline-flex flex-col items-center leading-none -my-1">
                            <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'estado' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                            <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'estado' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                          </span>
                        </button>
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-text-dark-primary">
                        Información Adicional
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-text-dark-primary">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-dark-subtle">
                    {usuarios.slice().sort((a,b) => {
                      const dir = sortDir === 'asc' ? 1 : -1;
                      if (sortField === 'rol') return compareStrings(a.role, b.role) * dir;
                      if (sortField === 'estado') return compareStrings(a.deletedAt ? 'inactivo' : 'activo', b.deletedAt ? 'inactivo' : 'activo') * dir;
                      const aNombre = (a.clienteInfo?.nombre && a.role === SystemRole.CLIENTE)
                        ? `${a.clienteInfo.nombre} ${a.clienteInfo.apellido || ''}`.trim()
                        : a.username;
                      const bNombre = (b.clienteInfo?.nombre && b.role === SystemRole.CLIENTE)
                        ? `${b.clienteInfo.nombre} ${b.clienteInfo.apellido || ''}`.trim()
                        : b.username;
                      return compareStrings(aNombre, bNombre) * dir;
                    }).map((usuario) => {
                      const displayInfo = getUsuarioDisplayInfo(usuario);
                      const roleInfo = roleIcons[usuario.role];
                      const isActive = !usuario.deletedAt;
                      const isLoadingUser = loadingStates[usuario.id];

                      return (
                        <tr 
                          key={usuario.id} 
                          className={`transition-all hover:bg-dark-hover ${!isActive ? 'opacity-60' : ''}`}
                        >
                          <td className="px-6 py-4">
                            <div>
                              <div className="font-medium text-text-dark-primary">
                                {displayInfo.nombre}
                              </div>
                              <div className="text-sm text-text-dark-secondary">
                                @{usuario.username}
                              </div>
                              {displayInfo.email && (
                                <div className="text-xs text-text-dark-secondary">
                                  {displayInfo.email}
                                </div>
                              )}
                            </div>
                          </td>
                          
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${roleInfo.bg} ${roleInfo.color}`}>
                              <FontAwesomeIcon icon={roleInfo.icon} className="mr-2" />
                              {roleDisplayNames[usuario.role]}
                            </span>
                          </td>
                          
                          <td className="px-6 py-4">
                            <div className="flex items-center">
                              <FontAwesomeIcon icon={faIdCard} className="mr-2 text-text-dark-secondary" />
                              <span className="font-mono text-sm text-text-dark-secondary">
                                {usuario.auth0Id}
                              </span>
                            </div>
                          </td>
                          
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${
                              isActive 
                                ? 'bg-green-500/20 text-green-400' 
                                : 'bg-red-500/20 text-red-400'
                            }`}>
                              <FontAwesomeIcon 
                                icon={isActive ? faUserCheck : faUserSlash} 
                                className="mr-2" 
                              />
                              {isActive ? 'Activo' : 'Inactivo'}
                            </span>
                          </td>
                          
                          <td className="px-6 py-4">
                            <div className="text-sm text-text-dark-secondary">
                              {displayInfo.info}
                            </div>
                          </td>
                          
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                type="button"
                                content={<FontAwesomeIcon icon={faEye} />}
                                callback={() => navigate(`/employee/ABM/Usuarios/detail/${usuario.id}`)}
                                className="bg-blue-600 text-white hover:bg-blue-700 p-2"
                                title="Ver detalles"
                              />
                              
                              <Button
                                type="button"
                                content={<FontAwesomeIcon icon={faEdit} />}
                                callback={() => navigate(`/employee/ABM/Usuarios/edit/${usuario.id}`)}
                                className="bg-yellow-600 text-white hover:bg-yellow-700 p-2"
                                title="Editar usuario"
                              />
                              
                              <Button
                                type="button"
                                content={
                                  isLoadingUser ? (
                                    <MoonLoader size={16} color="white" />
                                  ) : (
                                    <FontAwesomeIcon icon={isActive ? faToggleOff : faToggleOn} />
                                  )
                                }
                                callback={() => handleToggleStatus(usuario)}
                                disabled={isLoadingUser}
                                className={`p-2 ${isActive 
                                  ? 'bg-red-600 hover:bg-red-700' 
                                  : 'bg-green-600 hover:bg-green-700'
                                } text-white disabled:opacity-50`}
                                title={isActive ? 'Desactivar usuario' : 'Activar usuario'}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="border-t border-border-dark-subtle bg-dark-hover px-6 py-4">
                  <PaginationControls
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                    totalItems={totalItems}
                    itemsPerPage={ITEMS_PER_PAGE}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UsuarioManagementTable;
