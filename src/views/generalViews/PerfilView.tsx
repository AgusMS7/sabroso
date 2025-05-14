import React, { useEffect, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useUser } from '../../context/UserProvider';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { backend_url } from '../../Utils/ConstUtils';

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
  const { isAuthenticated, user, loginWithRedirect } = useAuth0();
  const { userRole, clienteId, isLoading: userContextLoading } = useUser();
  const navigate = useNavigate();
  
  const [clienteInfo, setClienteInfo] = useState<ClienteInfo | null>(null);
  const [domicilios, setDomicilios] = useState<DomicilioInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Redirigir al login si no está autenticado
  useEffect(() => {
    if (!isAuthenticated && !userContextLoading) {
      loginWithRedirect({
        appState: {
          returnTo: '/perfil',
        },
      });
    }
  }, [isAuthenticated, userContextLoading, loginWithRedirect]);
  
  // Cargar información del cliente cuando tenemos clienteId
  useEffect(() => {
    const fetchClienteInfo = async () => {
      if (!clienteId) {
        setIsLoading(false);
        return;
      }
      
      setIsLoading(true);
      setError(null);
      
      try {
        // Obtener información del cliente
        const clienteResponse = await axios.get(`${backend_url}/clientes/${clienteId}`);
        
        if (!clienteResponse.data || 
            clienteResponse.data.error || 
            (typeof clienteResponse.data === 'string' && clienteResponse.data.includes('Error'))) {
          console.error('Error en respuesta de cliente:', clienteResponse.data);
          throw new Error('No se pudo obtener la información del cliente');
        }
        
        setClienteInfo(clienteResponse.data);
        
        // Obtener domicilios del cliente
        try {
          const domiciliosResponse = await axios.get(`${backend_url}/domicilios/cliente?clienteId=${clienteId}`);
          
          if (Array.isArray(domiciliosResponse.data)) {
            setDomicilios(domiciliosResponse.data);
          } else if (domiciliosResponse.data && typeof domiciliosResponse.data === 'object') {
            // Si es un objeto único, lo convertimos a array
            console.log('Respuesta de domicilio no es array, intentando convertir:', domiciliosResponse.data);
            if (domiciliosResponse.data.id || domiciliosResponse.data._id) {
              setDomicilios([domiciliosResponse.data]);
            } else {
              console.warn('La respuesta de domicilios no es un array ni un objeto válido:', domiciliosResponse.data);
              setDomicilios([]);
            }
          } else {
            console.warn('La respuesta de domicilios no tiene formato esperado:', domiciliosResponse.data);
            setDomicilios([]);
          }
        } catch (domErr) {
          console.error('Error al cargar domicilios:', domErr);
          // No mostramos este error al usuario, simplemente mostramos que no hay domicilios
          setDomicilios([]);
        }
      } catch (err) {
        console.error('Error al cargar información del perfil:', err);
        
        // Intentar determinar un mensaje de error más específico
        if (axios.isAxiosError(err)) {
          if (err.response?.status === 404) {
            setError('No se encontró la información de tu perfil. Por favor, completa tu registro.');
          } else if (err.response?.status === 401 || err.response?.status === 403) {
            setError('No tienes permiso para ver esta información. Por favor, inicia sesión nuevamente.');
          } else if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
            setError('Tiempo de espera agotado. Por favor, verifica tu conexión e intenta nuevamente.');
          } else if (!navigator.onLine) {
            setError('No hay conexión a internet. Por favor, verifica tu conexión e intenta nuevamente.');
          } else {
            setError(`Error del servidor: ${err.response?.statusText || 'Problema desconocido'}`);
          }
        } else {
          setError('No se pudo cargar la información de tu perfil. Intenta nuevamente más tarde.');
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchClienteInfo();
  }, [clienteId]);
  
  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-neutral-100 dark:bg-neutral-800 rounded-lg shadow p-6 text-center">
          <h2 className="text-xl font-bold mb-4">Acceso Requerido</h2>
          <p className="mb-4">Debes iniciar sesión para ver tu perfil.</p>
          <button
            onClick={() => loginWithRedirect()}
            className="bg-sabroso-primary hover:bg-sabroso-primary-dark text-white font-bold py-2 px-4 rounded"
          >
            Iniciar Sesión
          </button>
        </div>
      </div>
    );
  }
  
  if (isLoading || userContextLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-neutral-100 dark:bg-neutral-800 rounded-lg shadow p-6 text-center">
          <div className="animate-pulse flex flex-col items-center">
            <div className="rounded-full bg-slate-300 h-24 w-24 mb-4"></div>
            <div className="h-4 bg-slate-300 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-slate-300 rounded w-1/2 mb-2"></div>
            <div className="h-4 bg-slate-300 rounded w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white dark:bg-neutral-800 rounded-lg shadow overflow-hidden">
        {/* Cabecera del perfil */}
        <div className="px-6 py-8 border-b border-gray-200 dark:border-gray-700 flex flex-col md:flex-row items-center gap-6">
          <div className="flex-shrink-0">
            {user?.picture ? (
              <img
                src={user.picture}
                alt="Foto de perfil"
                className="h-24 w-24 rounded-full object-cover border-4 border-amber-400"
              />
            ) : (
              <div className="h-24 w-24 rounded-full bg-amber-400 flex items-center justify-center text-white text-3xl font-bold">
                {clienteInfo?.nombre?.charAt(0) || user?.name?.charAt(0) || '?'}
              </div>
            )}
          </div>
          
          <div className="text-center md:text-left">
            <h1 className="text-2xl font-bold">
              {clienteInfo?.nombre && clienteInfo?.apellido
                ? `${clienteInfo.nombre} ${clienteInfo.apellido}`
                : user?.name || 'Usuario'}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">{user?.email}</p>
            {userRole && (
              <p className="mt-1 text-sm bg-amber-100 text-amber-800 dark:bg-amber-800 dark:text-amber-100 px-2 py-1 rounded inline-block">
                {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
              </p>
            )}
          </div>
          
          <div className="ml-auto">
            <Link
              to="/registro"
              className="bg-amber-400 hover:bg-amber-500 text-white py-2 px-4 rounded"
            >
              {clienteInfo ? 'Actualizar Perfil' : 'Completar Registro'}
            </Link>
          </div>
        </div>
        
        {/* Contenido del perfil */}
        <div className="p-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}
          
          {!clienteInfo && !error && (
            <div className="bg-amber-100 border border-amber-400 text-amber-700 px-4 py-3 rounded mb-4">
              No has completado tu información de cliente. Por favor, completa tu perfil.
            </div>
          )}
          
          {clienteInfo && (
            <>
              <div className="mb-8">
                <h2 className="text-xl font-semibold mb-4 border-b pb-2">Información Personal</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Nombre completo</p>
                    <p className="font-medium">
                      {clienteInfo.nombre} {clienteInfo.apellido}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Email</p>
                    <p className="font-medium">{clienteInfo.email || user?.email}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Teléfono</p>
                    <p className="font-medium">{clienteInfo.telefono || 'No especificado'}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Fecha de nacimiento</p>
                    <p className="font-medium">
                      {clienteInfo.fechaNacimiento
                        ? new Date(clienteInfo.fechaNacimiento).toLocaleDateString()
                        : 'No especificada'}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="mb-8">
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                  <h2 className="text-xl font-semibold">Domicilios</h2>
                  <Link
                    to="/NuevoDomicilio"
                    className="bg-amber-400 hover:bg-amber-500 text-white py-1 px-3 rounded text-sm"
                  >
                    Agregar Domicilio
                  </Link>
                </div>
                
                {domicilios.length === 0 ? (
                  <div className="text-center py-4 bg-gray-50 dark:bg-neutral-700 rounded">
                    <p>No tienes domicilios registrados</p>
                    <Link
                      to="/NuevoDomicilio"
                      className="text-amber-500 hover:text-amber-600 mt-2 inline-block"
                    >
                      Agrega tu primer domicilio
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {domicilios.map((domicilio, index) => (
                      <div
                        key={domicilio.id || index}
                        className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                      >
                        <h3 className="font-semibold mb-2">Domicilio {index + 1}</h3>
                        <p>
                          {domicilio.calle} {domicilio.numero}
                          {domicilio.numeroDpto && `, Dpto ${domicilio.numeroDpto}`}
                          {domicilio.pisoDpto && `, Piso ${domicilio.pisoDpto}`}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {domicilio.codigoPostal}, {domicilio.localidad}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <div>
                <h2 className="text-xl font-semibold mb-4 border-b pb-2">Historial de Pedidos</h2>
                <Link
                  to="/TuPedido"
                  className="text-amber-500 hover:text-amber-600 inline-block mb-4"
                >
                  Ver historial de pedidos
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
