import React, { useEffect, useState, useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useUser } from '../../context/UserProvider';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserCircle, faEdit, faMapMarkerAlt, faPlusCircle, faSpinner, faExclamationTriangle, faSignInAlt, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';
import { notify } from '../../components/Toast/ToastAlert';
import { getPerfilDelivery, createDelivery } from '../../API/Requests/DeliveryRequests/DeliveryRequests';

interface ClienteInfo {
  id?: string;
  nombre?: string;
  apellido?: string;
  telefono?: string;
  email?: string;
  fechaNacimiento?: string;
  domicilios?: DomicilioInfo[];
}

interface DomicilioInfo {
  id?: string;
  calle?: string;
  numero?: number;
  codigoPostal?: string;
  localidad?: string;
  numeroDpto?: number;
  pisoDpto?: number;
}

export const PerfilView: React.FC = () => {
  const { isAuthenticated, user, loginWithRedirect, getAccessTokenSilently } = useAuth0();
  const { userRole, clienteId, isLoading: userContextLoading, deliveryId, userId } = useUser();
  
  const [clienteInfo, setClienteInfo] = useState<ClienteInfo | null>(null);
  const [domicilios, setDomicilios] = useState<DomicilioInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditDelivery, setShowEditDelivery] = useState(false);
  const [deliveryForm, setDeliveryForm] = useState({ nombre: '', apellido: '', telefono: '', dni: '', email: '', vehiculo: '', patente: '', fechaInicio: '' });
  const [savingDelivery, setSavingDelivery] = useState(false);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [deliverySuccess, setDeliverySuccess] = useState<string | null>(null);
  const [resolvedDeliveryId, setResolvedDeliveryId] = useState<string | null>(null); // fallback local
  const [deliveryStatus, setDeliveryStatus] = useState<'idle' | 'loading' | 'ready' | 'error' | 'not_found'>('idle');
  
  useEffect(() => {
    if (!isAuthenticated && !userContextLoading) {
      loginWithRedirect({ appState: { returnTo: '/perfil' } });
    }
  }, [isAuthenticated, userContextLoading, loginWithRedirect]);
  
  useEffect(() => {
    const fetchClienteInfo = async () => {
      if (!clienteId || !isAuthenticated) {
        setIsLoading(false);
        if (isAuthenticated && !clienteId) {
            // Puede que el cliente aún no esté en la BD o falte el registro completo
        }
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const token = await getAccessTokenSilently({
          authorizationParams: {},
          timeoutInSeconds: 10,
        });
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const clienteResponse = await axios.get(`${backend_url}/clientes/${clienteId}`, config);
        if (clienteResponse.data && clienteResponse.data.id) {
            setClienteInfo(clienteResponse.data);
        } else {
            setClienteInfo(null); 
        }
        try {
          const domiciliosResponse = await axios.get(`${backend_url}/domicilios/cliente/auth?auth0Id=${user?.sub}`, config);
          if (Array.isArray(domiciliosResponse.data)) setDomicilios(domiciliosResponse.data); else setDomicilios([]);
        } catch (domErr) {
          console.error('Error al cargar domicilios:', domErr);
          setDomicilios([]);
        }
      } catch (error: any) {
        if (error.message === 'Timeout') notify('La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.', 'error'); else notify('Error al obtener el token de autenticación.', 'error');
        console.error('Error en getAccessTokenSilently:', error);
        if (axios.isAxiosError(error)) {
          if (error.response?.status === 404) setClienteInfo(null); else setError('No se pudo cargar la información de tu perfil.');
        } else setError('Ocurrió un error inesperado.');
      } finally { setIsLoading(false); }
    };
    if(isAuthenticated) fetchClienteInfo();
  }, [clienteId, isAuthenticated, getAccessTokenSilently, user?.sub]);

  // Intentar sólo obtener perfil delivery (NO crear automáticamente)
  const setupDeliveryProfile = useCallback(async () => {
    if (!(isAuthenticated && userRole === 'delivery' && user?.sub)) return;
    setDeliveryStatus('loading');
    setDeliveryError(null);
    try {
      const token = await getAccessTokenSilently();
      const perfilResp = await getPerfilDelivery(token as string);
      if (perfilResp.data?.id) {
        setResolvedDeliveryId(perfilResp.data.id);
        setDeliveryStatus('ready');
      } else {
        setDeliveryStatus('error');
        setDeliveryError('Perfil delivery inválido');
      }
    } catch (e: any) {
      if (axios.isAxiosError(e) && e.response?.status === 404) {
        setDeliveryStatus('not_found');
      } else {
        console.warn('Error obteniendo perfil delivery:', e);
        setDeliveryStatus('error');
        setDeliveryError(e.response?.data?.message || e.message || 'Error al obtener perfil delivery');
      }
    }
  }, [isAuthenticated, userRole, user?.sub, getAccessTokenSilently]);

  // Efecto para intentar cargar perfil si rol es delivery (sin crear)
  useEffect(() => {
    if (isAuthenticated && userRole === 'delivery' && deliveryStatus === 'idle') {
      setupDeliveryProfile();
    }
  }, [isAuthenticated, userRole, setupDeliveryProfile, deliveryStatus]);

  // Cargar datos delivery cuando abra formulario
  const cargarPerfilDelivery = useCallback(async () => {
    if (!(isAuthenticated && userRole === 'delivery')) return;
    try {
      setDeliveryError(null);
      const token: any = await getAccessTokenSilently();
      const headers = { Authorization: `Bearer ${token}` };
      const resp = await axios.get(`${backend_url}/delivery/perfil`, { headers });
      const d = resp.data || {};
      setDeliveryForm({
        nombre: d.nombre || '',
        apellido: d.apellido || '',
        telefono: d.telefono || '',
        dni: d.dni || '',
        email: d.email || user?.email || '',
        vehiculo: d.vehiculo || '',
        patente: d.patente || '',
        fechaInicio: d.fechaInicio ? (d.fechaInicio.split('T')[0]) : ''
      });
    } catch (e: any) {
      setDeliveryError('No se pudo cargar el perfil delivery');
      console.error(e);
    }
  }, [isAuthenticated, userRole, getAccessTokenSilently, user?.email]);

  const abrirEditarDelivery = () => {
    setShowEditDelivery(v => !v);
    if (!showEditDelivery) cargarPerfilDelivery();
  };

  const handleDeliveryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setDeliveryForm(prev => ({ ...prev, [name]: value }));
  };

  const submitDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDelivery(true);
    setDeliveryError(null);
    setDeliverySuccess(null);
    try {
      const token: any = await getAccessTokenSilently();
      const headers = { Authorization: `Bearer ${token}` };
      const payload: any = { ...deliveryForm };
      // Limpiar vacíos
      Object.keys(payload).forEach(k => { if (payload[k] === '') delete payload[k]; });
      if (!effectiveDeliveryId) {
        // Crear
        if (!payload.dni || !payload.email || !userId) throw new Error('DNI, Email e idUsuario son obligatorios');
        payload.idUsuario = userId;
        if (!payload.fechaInicio) {
          // default hoy
            const hoy = new Date();
            payload.fechaInicio = hoy.toISOString().split('T')[0];
        }
        const createResp = await createDelivery(payload);
        if (createResp.data?.id) {
          setResolvedDeliveryId(createResp.data.id);
          setDeliveryStatus('ready');
          setDeliverySuccess('Perfil delivery creado');
          notify('Perfil delivery creado', 'success');
          setShowEditDelivery(false);
        } else {
          throw new Error('Respuesta inválida al crear delivery');
        }
      } else {
        // Actualizar
        await axios.patch(`${backend_url}/delivery/${effectiveDeliveryId}`, payload, { headers });
        setDeliverySuccess('Perfil delivery actualizado');
        notify('Perfil delivery guardado', 'success');
        setShowEditDelivery(false);
      }
    } catch (err: any) {
      console.error(err);
      setDeliveryError(err.response?.data?.message || err.message || 'Error al guardar');
      notify('Error al guardar perfil delivery', 'error');
    } finally {
      setSavingDelivery(false);
    }
  };

  // --- A partir de aquí ya podemos hacer returns condicionales ---
  if (isLoading || userContextLoading) {
    return (
      <div className="bg-dark-primary min-h-screen flex items-center justify-center p-4">
        <Loader texto="Cargando tu Nido Cybernético..." />
      </div>
    );
  }
  if (!isAuthenticated) {
    return (
      <div className="bg-dark-primary min-h-screen flex flex-col items-center justify-center text-center p-8">
        <FontAwesomeIcon icon={faSignInAlt} className="text-accent-cyan text-6xl mb-6" />
        <h2 className="text-3xl font-display text-text-dark-primary mb-3">Acceso Denegado</h2>
        <p className="text-text-dark-secondary mb-8 max-w-md">Necesitas iniciar sesión en tu cuenta CyberChic para ver esta sección.</p>
        <Button type="button" callback={() => loginWithRedirect({ appState: { returnTo: '/perfil' } })} content="Iniciar Sesión Digital" className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all text-lg" />
      </div>
    );
  }
  if (error && !clienteInfo) {
    return (
      <div className="bg-dark-primary min-h-screen flex flex-col items-center justify-center text-center p-8">
        <FontAwesomeIcon icon={faExclamationTriangle} className="text-accent-magenta text-6xl mb-6" />
        <h2 className="text-3xl font-display text-text-dark-primary mb-3">Error en la Matrix</h2>
        <p className="text-text-dark-secondary mb-2">{error}</p>
        <p className="text-text-dark-tertiary mb-8 max-w-md">Intenta recargar la página o contacta a soporte si el problema persiste.</p>
        <Button type="button" callback={() => window.location.reload()} content="Recargar Interfaz" className="bg-accent-magenta hover:bg-accent-magenta-hover text-white font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all text-lg" />
      </div>
    );
  }

  const nombreUsuario = clienteInfo?.nombre && clienteInfo?.apellido ? `${clienteInfo.nombre} ${clienteInfo.apellido}` : user?.name || 'Usuario CyberChic';
  const emailUsuario = clienteInfo?.email || user?.email || 'No disponible';
  const effectiveDeliveryId = deliveryId || resolvedDeliveryId;
  
  return (
    <div className="min-h-screen bg-dark-primary py-10 px-4 md:px-6 lg:px-8 text-text-dark-primary font-body">
      <div className="container mx-auto max-w-3xl">
        {/* Cabecera del perfil */} 
        <header className="bg-dark-surface rounded-xl shadow-card-dark p-6 md:p-8 mb-10">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="relative flex-shrink-0">
              {user?.picture ? (
                <img
                  src={user.picture}
                  alt="Avatar Cyberpunk"
                  className="h-28 w-28 rounded-full object-cover border-4 border-accent-cyan shadow-lg"
                />
              ) : (
                <div className="h-28 w-28 rounded-full bg-gradient-to-br from-accent-cyan to-accent-magenta flex items-center justify-center text-dark-primary text-5xl font-bold shadow-lg">
                  <FontAwesomeIcon icon={faUserCircle} /> 
                </div>
              )}
               {/* Badge de rol */} 
              {userRole && (
                <span className="absolute -bottom-2 -right-2 bg-dark-primary px-2.5 py-1 rounded-full text-xs font-semibold border-2 border-accent-magenta shadow-md text-accent-magenta">
                  {userRole.charAt(0).toUpperCase() + userRole.slice(1).toLowerCase().replace('_', ' ')}
                </span>
              )}
            </div>
            <div className="flex-1 text-center md:text-left mt-4 md:mt-0">
              <h1 className="text-3xl lg:text-4xl font-display text-accent-cyan mb-1">
                {nombreUsuario}
              </h1>
              <p className="text-text-dark-secondary text-base mb-3">{emailUsuario}</p>
              <Link 
                to={clienteInfo ? '/perfil/actualizar' : '/registro'}
                className="inline-flex items-center bg-accent-magenta hover:bg-accent-magenta-hover text-white font-semibold py-2 px-5 rounded-lg shadow-md hover:shadow-lg transition-all text-sm duration-300 ease-in-out transform hover:scale-105"
              >
                <FontAwesomeIcon icon={clienteInfo ? faEdit : faPlusCircle} className="mr-2" />
                {clienteInfo ? 'Actualizar Perfil' : 'Completar Registro'}
              </Link>
            </div>
          </div>
        </header>

        {/* Contenido del perfil */}
        {error && clienteInfo && ( // Mostrar error como alerta si ya tenemos algo de info de cliente
            <div className="mb-8 p-4 bg-accent-magenta/10 border border-accent-magenta/30 rounded-lg text-accent-magenta text-sm flex items-center">
                <FontAwesomeIcon icon={faExclamationTriangle} className="mr-3 text-lg"/> 
                {error}
            </div>
        )}

        {(!clienteInfo && !error && isAuthenticated) && (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-8 text-center mb-10">
            <FontAwesomeIcon icon={faInfoCircle} className="text-5xl text-accent-cyan mb-5" />
            <h2 className="text-2xl font-display text-text-dark-primary mb-3">Perfil Incompleto</h2>
            <p className="text-text-dark-secondary mb-6 max-w-md mx-auto">
              Parece que tu holo-perfil aún necesita algunos datos. ¡Complétalo para una experiencia CyberChic total!
            </p>
            <Link 
              to='/registro'
              className="inline-flex items-center bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-6 rounded-lg shadow-md hover:shadow-lg transition-all text-sm"
            >
              <FontAwesomeIcon icon={faPlusCircle} className="mr-2" />
              Completar Registro Ahora
            </Link>
          </div>
        )}

        {clienteInfo && (
          <div className="space-y-10">
            {/* Información Personal */}
            <section className="bg-dark-surface rounded-xl shadow-card-dark p-6 md:p-8">
              <h2 className="text-xl font-display text-accent-magenta border-b-2 border-accent-magenta/30 pb-3 mb-6 flex items-center">
                <FontAwesomeIcon icon={faUserCircle} className="mr-3" /> Información Personal Cybernética
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                <div>
                  <label className="block text-xs font-medium text-text-dark-terciary mb-1">Nombre de Usuario</label>
                  <p className="text-lg text-text-dark-primary">{nombreUsuario}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-dark-terciary mb-1">Identificador Electrónico (Email)</label>
                  <p className="text-lg text-text-dark-primary">{emailUsuario}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-dark-terciary mb-1">Comunicador (Teléfono)</label>
                  <p className="text-lg text-text-dark-primary">{clienteInfo.telefono || 'No conectado'}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-dark-terciary mb-1">Fecha de Ensamblaje (Nacimiento)</label>
                  <p className="text-lg text-text-dark-primary">
                    {clienteInfo.fechaNacimiento
                      ? new Date(clienteInfo.fechaNacimiento + 'T00:00:00').toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })
                      : 'No registrada'}
                  </p>
                </div>
              </div>
            </section>

            {/* Domicilios */}
            <section className="bg-dark-surface rounded-xl shadow-card-dark p-6 md:p-8">
              <div className="flex justify-between items-center border-b-2 border-accent-magenta/30 pb-3 mb-6">
                <h2 className="text-xl font-display text-accent-magenta flex items-center">
                  <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-3" /> Puntos de Entrega (Domicilios)
                </h2>
                <Link 
                  to="/perfil/domicilios/nuevo" // Ruta para agregar nuevo domicilio
                  className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-1.5 px-4 rounded-md shadow-sm hover:shadow-md transition-all text-xs flex items-center"
                >
                  <FontAwesomeIcon icon={faPlusCircle} className="mr-1.5" /> Agregar Punto
                </Link>
              </div>
              {domicilios.length === 0 ? (
                <div className="text-center py-8">
                  <FontAwesomeIcon icon={faMapMarkerAlt} className="text-4xl text-text-dark-terciary mb-4 opacity-50" />
                  <p className="text-text-dark-secondary">Aún no tienes puntos de entrega guardados en la red.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {domicilios.map((dom, index) => (
                    <div key={dom.id || index} className="bg-dark-input p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow flex justify-between items-center">
                      <div>
                        <p className="font-semibold text-text-dark-primary">{`${dom.calle} ${dom.numero}`}</p>
                        <p className="text-sm text-text-dark-secondary">
                          {`${dom.localidad}, CP ${dom.codigoPostal}`}
                          {dom.pisoDpto && `, Piso ${dom.pisoDpto}`}
                          {dom.numeroDpto && `, Dpto ${dom.numeroDpto}`}
                        </p>
                      </div>
                      <Link 
                        to={`/perfil/domicilios/editar/${dom.id}`} // Ruta para editar domicilio
                        className="text-accent-cyan hover:text-accent-cyan-hover text-sm p-2 rounded-md hover:bg-dark-hover"
                        title="Editar Punto de Entrega"
                      >
                        <FontAwesomeIcon icon={faEdit} />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
            {/* Información Delivery si aplica */}
            {userRole === 'delivery' && (
              <section className="bg-dark-surface rounded-xl shadow-card-dark p-6 md:p-8 border border-accent-cyan/30">
                <h2 className="text-xl font-display text-accent-cyan border-b-2 border-accent-cyan/30 pb-3 mb-6 flex items-center">
                  <FontAwesomeIcon icon={faUserCircle} className="mr-3" /> Perfil Delivery
                </h2>
                <p className="text-text-dark-secondary mb-4 text-sm">
                  Este perfil permite gestionar tus repartos.{' '} 
                  {deliveryStatus === 'loading' && 'Cargando perfil...'}
                  {deliveryStatus === 'error' && ' Ocurrió un problema al obtener tu perfil.'}
                  {deliveryStatus === 'ready' && ' Perfil activo.'}
                  {deliveryStatus === 'not_found' && ' Aún no tienes perfil delivery. Puedes crearlo ahora.'}
                </p>
                {(effectiveDeliveryId || deliveryStatus === 'not_found') && (
                  <button onClick={abrirEditarDelivery} className="mb-4 px-4 py-2 rounded-md bg-accent-cyan text-dark-primary text-sm hover:bg-accent-cyan-hover transition">
                    {showEditDelivery ? 'Cerrar' : (effectiveDeliveryId ? 'Editar Perfil Delivery' : 'Crear Perfil Delivery')}
                  </button>
                )}
                {deliveryError && (
                  <div className="text-accent-magenta text-sm mb-3 flex items-center gap-3">
                    <span>{deliveryError}</span>
                    {deliveryStatus !== 'ready' && (
                      <button onClick={setupDeliveryProfile} className="underline text-accent-cyan hover:text-accent-cyan-hover">Reintentar</button>
                    )}
                  </div>
                )}
                {deliverySuccess && <div className="text-accent-cyan text-sm mb-3">{deliverySuccess}</div>}
                {effectiveDeliveryId ? (
                  <div className="text-sm text-text-dark-primary mb-4">
                    <p><span className="text-text-dark-terciary">ID Delivery:</span> {effectiveDeliveryId}</p>
                  </div>
                ) : deliveryStatus === 'loading' ? (
                  <div className="flex items-center text-text-dark-terciary text-sm mb-4">
                    <FontAwesomeIcon icon={faSpinner} className="animate-spin mr-2" />
                    Procesando perfil delivery...
                  </div>
                ) : deliveryStatus === 'not_found' && !showEditDelivery ? (
                  <div className="text-text-dark-terciary text-sm mb-4">No existe perfil delivery todavía.</div>
                ) : null}
                {showEditDelivery && (effectiveDeliveryId || deliveryStatus === 'not_found') && (
                  <form onSubmit={submitDelivery} className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Campos del formulario delivery */}
                    <div>
                      <label className="block text-xs text-text-dark-terciary mb-1">Nombre</label>
                      <input name="nombre" value={deliveryForm.nombre} onChange={handleDeliveryChange} className="w-full bg-dark-input rounded px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-text-dark-terciary mb-1">Apellido</label>
                      <input name="apellido" value={deliveryForm.apellido} onChange={handleDeliveryChange} className="w-full bg-dark-input rounded px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-text-dark-terciary mb-1">Teléfono</label>
                      <input name="telefono" value={deliveryForm.telefono} onChange={handleDeliveryChange} className="w-full bg-dark-input rounded px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-text-dark-terciary mb-1">DNI</label>
                      <input name="dni" value={deliveryForm.dni} onChange={handleDeliveryChange} className="w-full bg-dark-input rounded px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-text-dark-terciary mb-1">Email</label>
                      <input name="email" type="email" value={deliveryForm.email} onChange={handleDeliveryChange} className="w-full bg-dark-input rounded px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-text-dark-terciary mb-1">Vehículo</label>
                      <input name="vehiculo" value={deliveryForm.vehiculo} onChange={handleDeliveryChange} className="w-full bg-dark-input rounded px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-text-dark-terciary mb-1">Patente</label>
                      <input name="patente" value={deliveryForm.patente} onChange={handleDeliveryChange} className="w-full bg-dark-input rounded px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-text-dark-terciary mb-1">Fecha Inicio</label>
                      <input name="fechaInicio" type="date" value={deliveryForm.fechaInicio} onChange={handleDeliveryChange} className="w-full bg-dark-input rounded px-3 py-2 text-sm" />
                    </div>
                    <div className="md:col-span-2 flex gap-3 mt-2">
                      <button type="submit" disabled={savingDelivery} className="bg-accent-magenta hover:bg-accent-magenta-hover disabled:opacity-50 px-5 py-2 rounded text-white text-sm">
                        {savingDelivery ? (effectiveDeliveryId ? 'Guardando...' : 'Creando...') : (effectiveDeliveryId ? 'Guardar' : 'Crear')}
                      </button>
                      <button type="button" onClick={() => setShowEditDelivery(false)} className="bg-dark-input px-5 py-2 rounded text-text-dark-secondary text-sm hover:bg-dark-hover">Cancelar</button>
                    </div>
                  </form>
                )}
              </section>
            )}
             {/* Botón para ir a Mis Pedidos (si es relevante) */}
            <section className="text-center mt-12">
                <Link 
                    to="/MisPedidos"
                    className="bg-dark-input hover:bg-dark-hover border border-border-dark-subtle text-accent-cyan font-semibold py-3 px-8 rounded-lg shadow hover:shadow-md transition-all text-base"
                >
                    Ver Mis Pedidos Cybernéticos
                </Link>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
