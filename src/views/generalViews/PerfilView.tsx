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
    <div className="min-h-screen bg-gradient-to-b from-neutral-100 to-neutral-200 dark:from-neutral-900 dark:to-neutral-800 flex flex-col items-center py-10">
      <div className="w-full max-w-3xl bg-white dark:bg-neutral-800 rounded-2xl shadow-xl overflow-hidden border border-neutral-200 dark:border-neutral-700">
        {/* Cabecera del perfil */}
        <div className="flex flex-col md:flex-row items-center gap-6 px-8 py-8 border-b border-neutral-200 dark:border-neutral-700 bg-gradient-to-r from-amber-50 to-white dark:from-neutral-900 dark:to-neutral-800">
          <div className="flex-shrink-0">
            {user?.picture ? (
              <img
                src={user.picture}
                alt="Foto de perfil"
                className="h-24 w-24 rounded-full object-cover border-4 border-amber-400 shadow-md"
              />
            ) : (
              <div className="h-24 w-24 rounded-full bg-amber-400 flex items-center justify-center text-white text-3xl font-bold shadow-md">
                {clienteInfo?.nombre?.charAt(0) || user?.name?.charAt(0) || '?'}
              </div>
            )}
          </div>
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white mb-1">
              {clienteInfo?.nombre && clienteInfo?.apellido
                ? `${clienteInfo.nombre} ${clienteInfo.apellido}`
                : user?.name || 'Usuario'}
            </h1>
            <p className="text-neutral-500 dark:text-neutral-300 text-base">{user?.email}</p>
            {userRole && (
              <span className="mt-2 inline-block bg-amber-100 text-amber-800 dark:bg-amber-800 dark:text-amber-100 px-3 py-1 rounded-full text-xs font-semibold shadow">
                {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
              </span>
            )}
          </div>
          <div className="ml-0 md:ml-auto mt-4 md:mt-0">
            <Link
              to={clienteInfo ? '/perfil/actualizar' : '/registro'}
              className="bg-amber-400 hover:bg-amber-500 text-white font-bold py-2 px-6 rounded-lg shadow transition-all duration-150"
            >
              {clienteInfo ? 'Actualizar Perfil' : 'Completar Registro'}
            </Link>
          </div>
        </div>
        {/* Contenido del perfil */}
        <div className="p-8 bg-white dark:bg-neutral-800">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6 text-center">
              {error}
            </div>
          )}
          {!clienteInfo && !error && (
            <div className="bg-amber-100 border border-amber-400 text-amber-700 px-4 py-3 rounded mb-6 text-center">
              No has completado tu información de cliente. Por favor, completa tu perfil.
            </div>
          )}
          {clienteInfo && (
            <>
              {/* Información Personal */}
              <div className="mb-10">
                <h2 className="text-lg font-bold mb-4 border-b pb-2 text-neutral-800 dark:text-neutral-100">Información Personal</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mb-1">Nombre completo</p>
                    <p className="font-semibold text-lg text-neutral-900 dark:text-white">
                      {clienteInfo.nombre} {clienteInfo.apellido}
                    </p>
                  </div>
                  <div>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mb-1">Email</p>
                    <p className="font-semibold text-lg text-neutral-900 dark:text-white">{clienteInfo.email || user?.email}</p>
                  </div>
                  <div>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mb-1">Teléfono</p>
                    <p className="font-semibold text-lg text-neutral-900 dark:text-white">{clienteInfo.telefono || 'No especificado'}</p>
                  </div>
                  <div>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mb-1">Fecha de nacimiento</p>
                    <p className="font-semibold text-lg text-neutral-900 dark:text-white">
                      {clienteInfo.fechaNacimiento
                        ? (() => {
                            // Formatear correctamente la fecha para evitar problemas de zona horaria
                            const fechaIso = clienteInfo.fechaNacimiento.split('T')[0]; // Extrae YYYY-MM-DD
                            const [year, month, day] = fechaIso.split('-');
                            return `${day}/${month}/${year}`;
                          })()
                        : 'No especificada'}
                    </p>
                  </div>
                </div>
              </div>
              {/* Domicilios */}
              <div className="mb-10">
                <h2 className="text-lg font-bold mb-4 border-b pb-2 text-neutral-800 dark:text-neutral-100">Domicilios</h2>
                {domicilios.length === 0 ? (
                  <div className="text-center py-6 bg-gray-50 dark:bg-neutral-700 rounded-lg text-neutral-500 dark:text-neutral-300">
                    <p>No tienes domicilios registrados</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {domicilios.map((domicilio, index) => (
                      <div
                        key={domicilio.id || index}
                        className="border border-neutral-200 dark:border-neutral-600 rounded-xl p-5 bg-neutral-50 dark:bg-neutral-900 shadow-sm"
                      >
                        <h3 className="font-bold mb-2 text-amber-600 dark:text-amber-400">Domicilio {index + 1}</h3>
                        <p className="text-neutral-900 dark:text-white">
                          {domicilio.calle} {domicilio.numero}
                          {domicilio.numeroDpto && `, Dpto ${domicilio.numeroDpto}`}
                          {domicilio.pisoDpto && `, Piso ${domicilio.pisoDpto}`}
                        </p>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                          {domicilio.codigoPostal}, {domicilio.localidad}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* Historial de Pedidos */}
              <div className="mb-2">
                <h2 className="text-lg font-bold mb-4 border-b pb-2 text-neutral-800 dark:text-neutral-100">Historial de Pedidos</h2>
                <Link
                  to="/TuPedido"
                  className="text-amber-500 hover:text-amber-600 font-semibold inline-block mb-2 transition-colors"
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
