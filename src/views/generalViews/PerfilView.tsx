import React, { useEffect, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useUser } from '../../context/UserProvider';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserCircle, faEdit, faMapMarkerAlt, faPlusCircle, faSpinner, faExclamationTriangle, faSignInAlt, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';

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
  const { userRole, clienteId, isLoading: userContextLoading } = useUser();
  const navigate = useNavigate();
  
  const [clienteInfo, setClienteInfo] = useState<ClienteInfo | null>(null);
  const [domicilios, setDomicilios] = useState<DomicilioInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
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
            // setError('Completa tu registro para ver tu perfil.'); 
            // Decidimos no mostrar error aquí, el botón de 'Completar Registro' guiará al usuario
        }
        return;
      }
      
      setIsLoading(true);
      setError(null);
      
      try {
        const token = await getAccessTokenSilently({
          authorizationParams: {
            // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
          },
          timeoutInSeconds: 10, // Agregar timeout
        });
        const config = { headers: { Authorization: `Bearer ${token}` } };

        const clienteResponse = await axios.get(`${backend_url}/clientes/${clienteId}`, config);
        
        if (clienteResponse.data && clienteResponse.data.id) {
            setClienteInfo(clienteResponse.data);
        } else {
            // Si no hay datos de cliente pero está autenticado, es probable que falte el registro.
            // No se considera un error bloqueante, el botón guiará.
            setClienteInfo(null); 
        }
        
        // Obtener domicilios del cliente
        try {
          const domiciliosResponse = await axios.get(`${backend_url}/domicilios/cliente/auth?auth0Id=${user?.sub}`, config); // Usar auth0Id
          if (Array.isArray(domiciliosResponse.data)) {
            setDomicilios(domiciliosResponse.data);
          } else {
            setDomicilios([]);
          }
        } catch (domErr) {
          console.error('Error al cargar domicilios:', domErr);
          setDomicilios([]);
        }
      } catch (error: any) {
        if (error.message === 'Timeout') {
          notify('La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.', 'error');
        } else {
          notify('Error al obtener el token de autenticación.', 'error');
        }
        console.error('Error en getAccessTokenSilently:', error);
        if (axios.isAxiosError(error)) {
          if (error.response?.status === 404) {
            // No se encontró el cliente, no es un error fatal, se mostrará 'Completar Registro'
            setClienteInfo(null);
          } else {
            setError('No se pudo cargar la información de tu perfil.');
          }
        } else {
          setError('Ocurrió un error inesperado.');
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    if(isAuthenticated) fetchClienteInfo(); // Solo llamar si está autenticado

  }, [clienteId, isAuthenticated, getAccessTokenSilently, user?.sub]); // Añadir user?.sub como dependencia
  
  // Estado de Carga General
  if (isLoading || userContextLoading) {
    return (
      <div className="bg-dark-primary min-h-screen flex items-center justify-center p-4">
        <Loader texto="Cargando tu Nido Cybernético..." />
      </div>
    );
  }
  
  // No Autenticado (aunque el useEffect ya redirige, es un fallback)
  if (!isAuthenticated) {
    return (
      <div className="bg-dark-primary min-h-screen flex flex-col items-center justify-center text-center p-8">
        <FontAwesomeIcon icon={faSignInAlt} className="text-accent-cyan text-6xl mb-6" />
        <h2 className="text-3xl font-display text-text-dark-primary mb-3">Acceso Denegado</h2>
        <p className="text-text-dark-secondary mb-8 max-w-md">
          Necesitas iniciar sesión en tu cuenta CyberChic para ver esta sección.
        </p>
        <Button
          type="button"
          callback={() => loginWithRedirect({ appState: { returnTo: '/perfil' } })}
          content="Iniciar Sesión Digital"
          className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all text-lg"
        />
      </div>
    );
  }
  
  // Si hay un error crítico al cargar
  if (error && !clienteInfo) { // Mostrar error solo si no hay nada de cliente info
    return (
      <div className="bg-dark-primary min-h-screen flex flex-col items-center justify-center text-center p-8">
        <FontAwesomeIcon icon={faExclamationTriangle} className="text-accent-magenta text-6xl mb-6" />
        <h2 className="text-3xl font-display text-text-dark-primary mb-3">Error en la Matrix</h2>
        <p className="text-text-dark-secondary mb-2">{error}</p>
        <p className="text-text-dark-tertiary mb-8 max-w-md">
          Intenta recargar la página o contacta a soporte si el problema persiste.
        </p>
        <Button
          type="button"
          callback={() => window.location.reload()}
          content="Recargar Interfaz"
          className="bg-accent-magenta hover:bg-accent-magenta-hover text-white font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all text-lg"
        />
      </div>
    );
  }

  const nombreUsuario = clienteInfo?.nombre && clienteInfo?.apellido
    ? `${clienteInfo.nombre} ${clienteInfo.apellido}`
    : user?.name || 'Usuario CyberChic';
  const emailUsuario = clienteInfo?.email || user?.email || 'No disponible';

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
                  <label className="block text-xs font-medium text-text-dark-tertiary mb-1">Nombre de Usuario</label>
                  <p className="text-lg text-text-dark-primary">{nombreUsuario}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-dark-tertiary mb-1">Identificador Electrónico (Email)</label>
                  <p className="text-lg text-text-dark-primary">{emailUsuario}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-dark-tertiary mb-1">Comunicador (Teléfono)</label>
                  <p className="text-lg text-text-dark-primary">{clienteInfo.telefono || 'No conectado'}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-dark-tertiary mb-1">Fecha de Ensamblaje (Nacimiento)</label>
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
                  <FontAwesomeIcon icon={faMapMarkerAlt} className="text-4xl text-text-dark-tertiary mb-4 opacity-50" />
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
