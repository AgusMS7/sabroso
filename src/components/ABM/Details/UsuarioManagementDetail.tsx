import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useAuth0Enhanced } from '../../Auth0/Auth0ProviderWithNavigate';
import {
  faArrowLeft,
  faEdit,
  faUser,
  faIdCard,
  faUserTag,
  faToggleOn,
  faToggleOff,
  faEnvelope,
  faPhone,
  faBirthdayCake,
  faTruck,
  faCalendar,
  faInfoCircle,
  faCrown,
  faUserCheck,
  faUserSlash,
  faRedo
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { notify } from '../../Toast/ToastAlert';
import UsuarioManagementService from '../../../API/Services/UsuarioManagementService';
import {
  UsuarioCompletoDto,
  SystemRole
} from '../../../Interfaces/ABM/Usuario';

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

const estadoDeliveryColors = {
  DISPONIBLE: 'text-green-400 bg-green-500/20',
  OCUPADO: 'text-yellow-400 bg-yellow-500/20',
  INACTIVO: 'text-red-400 bg-red-500/20'
};

export const UsuarioManagementDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0Enhanced();

  const [usuario, setUsuario] = useState<UsuarioCompletoDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isToggling, setIsToggling] = useState(false);

  useEffect(() => {
    if (id) {
      fetchUsuario(id);
    }
  }, [id]);

  const fetchUsuario = async (userId: string) => {
    setIsLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const data = await UsuarioManagementService.getUsuarioCompleto(userId, token);
      setUsuario(data);
    } catch (error) {
      console.error('❌ Error al cargar usuario:', error);
      notify('Error al cargar los datos del usuario', 'error');
      navigate('/employee/ABM/Usuarios');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!usuario) return;

    const isActive = !usuario.deletedAt;
    const action = isActive ? 'desactivar' : 'activar';

    if (!confirm(`¿Está seguro que desea ${action} a ${usuario.username}?`)) {
      return;
    }

    setIsToggling(true);
    try {
      const token = await getAccessTokenSilently();
      await UsuarioManagementService.toggleUsuarioStatus(usuario.id, !isActive, token);
      notify(`Usuario ${isActive ? 'desactivado' : 'activado'} exitosamente`, 'success');
      fetchUsuario(usuario.id); // Recargar datos
    } catch (error) {
      console.error(`❌ Error al ${action} usuario:`, error);
      notify(`Error al ${action} el usuario`, 'error');
    } finally {
      setIsToggling(false);
    }
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/Usuarios');
  };

  const handleEdit = () => {
    navigate(`/employee/ABM/Usuarios/edit/${id}`);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-dark-primary">
        <MoonLoader color="#00d4ff" size={60} />
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-dark-primary text-text-dark-primary">
        <h2 className="mb-4 text-2xl font-bold">Usuario no encontrado</h2>
        <Button
          type="button"
          content={
            <>
              <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
              Volver
            </>
          }
          callback={handleGoBack}
          className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  const roleInfo = roleIcons[usuario.role];
  const isActive = !usuario.deletedAt;

  return (
    <div className="min-h-screen bg-dark-primary p-6">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              type="button"
              content={<FontAwesomeIcon icon={faArrowLeft} />}
              callback={handleGoBack}
              className="hover:bg-dark-hover bg-dark-surface p-3 text-text-dark-secondary"
            />
            <div>
              <h1 className="flex items-center text-3xl font-bold text-text-dark-primary">
                <FontAwesomeIcon icon={faUser} className="mr-3 text-accent-cyan" />
                {usuario.username}
              </h1>
              <div className="mt-2 flex items-center space-x-4">
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${roleInfo.bg} ${roleInfo.color}`}>
                  <FontAwesomeIcon icon={roleInfo.icon} className="mr-2" />
                  {roleDisplayNames[usuario.role]}
                </span>
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${
                  isActive 
                    ? 'bg-green-500/20 text-green-400' 
                    : 'bg-red-500/20 text-red-400'
                }`}>
                  <FontAwesomeIcon
                    icon={isActive ? faUserCheck : faUserSlash}
                    className="mr-1"
                  />
                  {isActive ? 'Activo' : 'Inactivo'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              content={
                isToggling ? (
                  <MoonLoader size={16} color="white" className="mr-2" />
                ) : (
                  <>
                    <FontAwesomeIcon icon={isActive ? faToggleOff : faToggleOn} className="mr-2" />
                    {isActive ? 'Desactivar' : 'Activar'}
                  </>
                )
              }
              callback={handleToggleStatus}
              disabled={isToggling}
              className={`${isActive 
                ? 'bg-red-600 hover:bg-red-700' 
                : 'bg-green-600 hover:bg-green-700'
              } text-white disabled:opacity-50`}
            />
            
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faEdit} className="mr-2" />
                  Editar
                </>
              }
              callback={handleEdit}
              className="bg-blue-600 text-white hover:bg-blue-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Información básica del usuario */}
          <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
            <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
              <FontAwesomeIcon icon={faUser} className="mr-2 text-accent-cyan" />
              Información del Usuario
            </h2>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                  Username
                </label>
                <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                  <FontAwesomeIcon icon={faUser} className="mr-2 text-accent-cyan" />
                  <span className="text-text-dark-primary">@{usuario.username}</span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                  Auth0 ID
                </label>
                <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                  <FontAwesomeIcon icon={faIdCard} className="mr-2 text-accent-cyan" />
                  <span className="font-mono text-sm text-text-dark-primary">{usuario.auth0Id}</span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                  Rol
                </label>
                <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                  <FontAwesomeIcon icon={roleInfo.icon} className={`mr-2 ${roleInfo.color}`} />
                  <span className="text-text-dark-primary">{roleDisplayNames[usuario.role]}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Información específica por rol */}
          {usuario.role === SystemRole.CLIENTE && usuario.clienteInfo && (
            <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faUser} className="mr-2 text-green-400" />
                Información del Cliente
              </h2>

              <div className="space-y-4">
                {usuario.clienteInfo.nombre && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Nombre Completo
                    </label>
                    <div className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                      {usuario.clienteInfo.nombre} {usuario.clienteInfo.apellido}
                    </div>
                  </div>
                )}

                {usuario.clienteInfo.email && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Email
                    </label>
                    <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                      <FontAwesomeIcon icon={faEnvelope} className="mr-2 text-accent-cyan" />
                      <span className="text-text-dark-primary">{usuario.clienteInfo.email}</span>
                    </div>
                  </div>
                )}

                {usuario.clienteInfo.telefono && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Teléfono
                    </label>
                    <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                      <FontAwesomeIcon icon={faPhone} className="mr-2 text-accent-cyan" />
                      <span className="text-text-dark-primary">{usuario.clienteInfo.telefono}</span>
                    </div>
                  </div>
                )}

                {usuario.clienteInfo.fechaNacimiento && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Fecha de Nacimiento
                    </label>
                    <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                      <FontAwesomeIcon icon={faBirthdayCake} className="mr-2 text-accent-cyan" />
                      <span className="text-text-dark-primary">
                        {new Date(usuario.clienteInfo.fechaNacimiento).toLocaleDateString('es-AR')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {usuario.role === SystemRole.DELIVERY && usuario.deliveryInfo && (
            <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faTruck} className="mr-2 text-yellow-400" />
                Información del Delivery
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Nombre Completo
                  </label>
                  <div className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    {usuario.deliveryInfo.nombre} {usuario.deliveryInfo.apellido}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      DNI
                    </label>
                    <div className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                      {usuario.deliveryInfo.dni}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Estado
                    </label>
                    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${
                      estadoDeliveryColors[usuario.deliveryInfo.estado]
                    }`}>
                      {usuario.deliveryInfo.estado}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Email
                  </label>
                  <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                    <FontAwesomeIcon icon={faEnvelope} className="mr-2 text-accent-cyan" />
                    <span className="text-text-dark-primary">{usuario.deliveryInfo.email}</span>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Teléfono
                  </label>
                  <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                    <FontAwesomeIcon icon={faPhone} className="mr-2 text-accent-cyan" />
                    <span className="text-text-dark-primary">{usuario.deliveryInfo.telefono}</span>
                  </div>
                </div>

                {usuario.deliveryInfo.vehiculo && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Vehículo
                    </label>
                    <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                      <FontAwesomeIcon icon={faTruck} className="mr-2 text-accent-cyan" />
                      <span className="text-text-dark-primary">
                        {usuario.deliveryInfo.vehiculo}
                        {usuario.deliveryInfo.patente && ` - ${usuario.deliveryInfo.patente}`}
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Fecha de Inicio
                  </label>
                  <div className="flex items-center rounded border border-border-dark-subtle bg-dark-primary px-3 py-2">
                    <FontAwesomeIcon icon={faCalendar} className="mr-2 text-accent-cyan" />
                    <span className="text-text-dark-primary">
                      {new Date(usuario.deliveryInfo.fechaInicio).toLocaleDateString('es-AR')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(usuario.role === SystemRole.ADMINISTRADOR || usuario.role === SystemRole.CAJERO || usuario.role === SystemRole.COCINERO) && (
            <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-cyan" />
                Información del {roleDisplayNames[usuario.role]}
              </h2>
              
              <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-4">
                <p className="flex items-center text-blue-400">
                  <FontAwesomeIcon icon={faInfoCircle} className="mr-2" />
                  Los usuarios con rol {roleDisplayNames[usuario.role]} no requieren información adicional 
                  más allá de los datos básicos del usuario.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Metadatos */}
        <div className="mt-6 rounded-lg bg-dark-surface p-6 shadow-card-dark">
          <h2 className="mb-4 text-xl font-semibold text-text-dark-primary">
            Información del Sistema
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                Fecha de Creación
              </label>
              <p className="text-sm text-text-dark-primary">
                {usuario.createdAt 
                  ? new Date(usuario.createdAt).toLocaleString('es-AR') 
                  : 'No disponible'
                }
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                Última Actualización
              </label>
              <p className="text-sm text-text-dark-primary">
                {usuario.updatedAt 
                  ? new Date(usuario.updatedAt).toLocaleString('es-AR') 
                  : 'No disponible'
                }
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                Estado del Usuario
              </label>
              <p className={`text-sm ${isActive ? 'text-green-400' : 'text-red-400'}`}>
                {isActive ? 'Usuario activo en el sistema' : 'Usuario desactivado'}
                {usuario.deletedAt && (
                  <span className="block text-xs text-text-dark-secondary">
                    Desactivado: {new Date(usuario.deletedAt).toLocaleString('es-AR')}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UsuarioManagementDetail;
