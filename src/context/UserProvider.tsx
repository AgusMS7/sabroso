import React, { createContext, PropsWithChildren, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useAuth0Enhanced, useDevelopmentContext } from '../components/Auth0/Auth0ProviderWithNavigate';
import axios from 'axios';
import { backend_url } from '../Utils/ConstUtils';
import jwtDecode from 'jwt-decode';
import {
  verificarOCrearUsuario,
  registrarUsuarioCompleto,
  consultarUsuarioPorAuth0Id
} from '../API/Requests/RegistroRequests/RegistroRequests';
import { RegistroFormData } from '../Interfaces/ClientSide/RegistroUnificado';

interface UserContextProps {
  userRole: string;
  userId: string | null;
  clienteId: string | null;
  isLoading: boolean;
  error: string | null;
  tieneClienteAsociado: boolean;
  verificarClienteAsociado: () => Promise<boolean>;
  registrarUsuario: (datos: RegistroFormData) => Promise<any>;
  limpiarError: () => void;
}

const UserContext = createContext<UserContextProps>({
  userRole: 'cliente',
  userId: null,
  clienteId: null,
  isLoading: false,
  error: null,
  tieneClienteAsociado: false,
  verificarClienteAsociado: async () => false,
  registrarUsuario: async () => ({}),
  limpiarError: () => {}
});

export const useUser = () => useContext(UserContext);

interface UserProviderProps extends PropsWithChildren {}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const { user, isAuthenticated, getAccessTokenSilently } = useAuth0Enhanced();
  const devContext = useDevelopmentContext();
  const [userRole, setUserRole] = useState<string>('cliente');
  const [userId, setUserId] = useState<string | null>(null);
  const [clienteId, setClienteId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [tieneClienteAsociado, setTieneClienteAsociado] = useState<boolean>(false);

  // Referencia para almacenar token obtenido para evitar solicitarlo múltiples veces
  const tokenRef = useRef<string | null>(null);
  // Flag para evitar procesar al usuario múltiples veces
  const processingUserRef = useRef<boolean>(false);
  // Referencia para tracking el usuario actual para detectar cambios
  const currentUserRef = useRef<string | null>(null);

  // Obtener token de forma optimizada con caché
  const getToken = useCallback(async (): Promise<string | null> => {
    // Si ya tenemos un token almacenado, usarlo
    if (tokenRef.current) {
      return tokenRef.current;
    }

    try {
      const token = await getAccessTokenSilently({
      authorizationParams: {
        // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente para evitar errores de autorización
      },
      cacheMode: 'cache-first', // Priorizar cache para sesiones persistentes
      ignoreCache: false,
      }).catch(err => {
        // Suprimir error en desarrollo si no hay usuario autenticado
        if (process.env.NODE_ENV === 'development' && err.message?.includes('Missing Refresh Token')) {
          console.debug('Info: Usuario no autenticado, usando modo público');
        } else {
          console.error('Error al obtener token:', err);
        }
        return null;
      });

      if (token) {
        // Guardar token para uso futuro
        tokenRef.current = token;
      }

      return token;
    } catch (err) {
      console.error('Error al obtener token:', err);
      return null;
    }
  }, [getAccessTokenSilently]);
  
  // Función para limpiar errores
  const limpiarError = useCallback(() => {
    setError(null);
  }, []);

  // Limpiar caché y estados cuando cambia el usuario
  useEffect(() => {
    const currentUserKey = devContext?.isDevelopmentMode
      ? devContext.mockUser?.sub
      : (user?.sub || user?.email);

    if (currentUserKey && currentUserKey !== currentUserRef.current) {
      console.log('🔧 [UserProvider] Usuario cambió de', currentUserRef.current, 'a', currentUserKey);

      // Limpiar todos los estados y caché
      tokenRef.current = null;
      processingUserRef.current = false;
      currentUserRef.current = currentUserKey;

      // Resetear estados inmediatamente
      setUserRole('cliente');
      setUserId(null);
      setClienteId(null);
      setTieneClienteAsociado(false);
      setError(null);

      // Si estamos en modo desarrollo, también detectar cambios del mock user
      if (devContext?.isDevelopmentMode && devContext.mockUser) {
        console.log('🔧 [UserProvider] Detectado cambio de usuario mock a:', devContext.mockUser.name, `(${devContext.mockUser.role})`);
        // Forzar actualización inmediata del rol en desarrollo
        setUserRole(devContext.mockUser.role);
      }
    }
  }, [user?.sub, user?.email, devContext?.mockUser?.sub, devContext?.isDevelopmentMode]);

  // Obtener el rol del usuario desde el token de Auth0 y verificar su estado
  useEffect(() => {
    if (isAuthenticated && user) {
      // Si ya estamos procesando a un usuario diferente, reiniciar el proceso
      if (processingUserRef.current) {
        processingUserRef.current = false;
      }

      // Marcar que estamos procesando al usuario para evitar operaciones simultáneas
      processingUserRef.current = true;
      setIsLoading(true);
      
      const processUser = async () => {
        try {
          // Obtener token de Auth0 (usando caché)
          const token = await getToken();
          
          if (!token) {
            throw new Error('No se pudo obtener el token de autenticación');
          }
          
          try {
            // Intentar decodificar el token para obtener el rol
            const decodedToken: { [key: string]: any } = jwtDecode(token);

            // Debug: mostrar información clave
            console.log('🔍 [UserProvider] Auth0 ID del usuario:', user?.sub);
            console.log('🔍 [UserProvider] Token decodificado completo:', decodedToken);

            // Intentar diferentes rutas para encontrar el rol
            let rol = null;

            // En modo desarrollo, priorizar el rol del usuario mock
            if (devContext?.isDevelopmentMode && devContext.mockUser) {
              rol = devContext.mockUser.role;
              console.log('🔧 [DESARROLLO] Usando rol del usuario mock:', rol, 'para', devContext.mockUser.name);
            } else {
              // Intentar extraer el rol de varias fuentes del token en modo producción
              console.log('🔍 [UserProvider] Buscando rol en token real...');

              // Prioridad 1: Custom namespace para API
              if (decodedToken['https://api-test/roles'] && Array.isArray(decodedToken['https://api-test/roles']) && decodedToken['https://api-test/roles'].length > 0) {
                rol = decodedToken['https://api-test/roles'][0];
                console.log('🔍 [UserProvider] Rol encontrado en https://api-test/roles:', rol);
              }
              // Prioridad 2: Custom namespace alternativo
              else if (decodedToken['https://sabroso.com/roles'] && Array.isArray(decodedToken['https://sabroso.com/roles']) && decodedToken['https://sabroso.com/roles'].length > 0) {
                rol = decodedToken['https://sabroso.com/roles'][0];
                console.log('🔍 [UserProvider] Rol encontrado en https://sabroso.com/roles:', rol);
              }
              // Prioridad 3: Roles estándar
              else if (decodedToken.roles && Array.isArray(decodedToken.roles) && decodedToken.roles.length > 0) {
                rol = decodedToken.roles[0];
                console.log('🔍 [UserProvider] Rol encontrado en .roles:', rol);
              }
              // Prioridad 4: Rol singular
              else if (decodedToken.role) {
                rol = decodedToken.role;
                console.log('🔍 [UserProvider] Rol encontrado en .role:', rol);
              }
              // Prioridad 5: Buscar en app_metadata si existe
              else if (decodedToken.app_metadata && decodedToken.app_metadata.roles && Array.isArray(decodedToken.app_metadata.roles)) {
                rol = decodedToken.app_metadata.roles[0];
                console.log('🔍 [UserProvider] Rol encontrado en app_metadata.roles:', rol);
              }
              // Prioridad 6: Buscar en user_metadata si existe
              else if (decodedToken.user_metadata && decodedToken.user_metadata.role) {
                rol = decodedToken.user_metadata.role;
                console.log('🔍 [UserProvider] Rol encontrado en user_metadata.role:', rol);
              }

              if (!rol) {
                console.log('🔍 [UserProvider] No se encontró rol en ninguna ubicación estándar del token');
              }
            }
            
            if (rol) {
              console.log('🔧 [UserProvider] Rol detectado en token:', rol, 'para usuario:', user?.name);
            } else {
              console.log('🔧 [UserProvider] No se encontró rol en token');
            }

            // SIEMPRE verificar el rol en la base de datos (fuente de verdad)
            console.log('🔧 [UserProvider] Verificando rol en base de datos (fuente de verdad)...');

            try {
              // Consultar el usuario en la base de datos
              const usuarioBackend = await consultarUsuarioPorAuth0Id(user.sub as string, token);

              if (usuarioBackend && usuarioBackend.role) {
                console.log('🔧 [UserProvider] Rol de la BD (fuente de verdad):', usuarioBackend.role);

                // Si el rol de la BD es diferente al del token, usar el de la BD
                if (rol && rol !== usuarioBackend.role) {
                  console.log('🔧 [UserProvider] ⚠️ Conflicto: Token tiene rol', rol, 'pero BD tiene', usuarioBackend.role);
                  console.log('🔧 [UserProvider] ✅ Usando rol de la BD como fuente de verdad:', usuarioBackend.role);
                }

                setUserRole(usuarioBackend.role);
              } else if (rol) {
                // Si no hay usuario en BD pero sí rol en token, usar el del token
                console.log('🔧 [UserProvider] Usuario no encontrado en BD, usando rol del token:', rol);
                setUserRole(rol);
              } else {
                // No hay rol en ningún lado, intentar crear usuario
                console.log('🔧 [UserProvider] Sin rol en token ni BD, creando usuario...');
                const resultado = await verificarOCrearUsuario(
                  user.sub as string,
                  user.email as string,
                  user.nickname || user.name || (user.email?.split('@')[0] as string),
                  token
                );

                if (resultado && resultado.usuario && resultado.usuario.role) {
                  console.log('🔧 [UserProvider] Rol obtenido tras crear usuario:', resultado.usuario.role);
                  setUserRole(resultado.usuario.role);
                } else {
                  console.log('🔧 [UserProvider] Backend no devolvió rol, usando cliente por defecto');
                  setUserRole('cliente');
                }
              }
            } catch (backendError) {
              console.error('🔧 [UserProvider] Error al consultar rol en backend:', backendError);

              // En caso de error, usar el rol del token si existe, sino cliente
              if (rol) {
                console.log('🔧 [UserProvider] Error en BD, usando rol del token:', rol);
                setUserRole(rol);
              } else {
                console.log('🔧 [UserProvider] Error en BD y sin rol en token, usando cliente por defecto');
                setUserRole('cliente');
              }
            }
            
            // Verificar o crear usuario con reintentos
            let resultado = null;
            let intentos = 0;
            const maxIntentos = 3;
            
            while (intentos < maxIntentos && !resultado) {
              try {
                // Usamos la función optimizada que ahora incluye caché
                resultado = await verificarOCrearUsuario(
                  user.sub as string,
                  user.email as string,
                  user.nickname || user.name || (user.email?.split('@')[0] as string),
                  token
                );
                break; // Si tiene éxito, salir del bucle
              } catch (err) {
                intentos++;
                console.error(`Error al verificar/crear usuario (intento ${intentos}/${maxIntentos}):`, err);
                if (intentos >= maxIntentos) {
                  throw err; // Propagar el error después del último intento
                }
                // Esperar antes de reintentar (espera exponencial)
                await new Promise(resolve => setTimeout(resolve, 1000 * intentos));
              }
            }
            
            if (!resultado) {
              throw new Error('No se pudo verificar o crear el usuario después de varios intentos');
            }
            
            // Actualizar estados con la información recibida
            setUserId(resultado.usuario.id || null);
            setTieneClienteAsociado(resultado.tieneCliente);
            
            if (resultado.tieneCliente && resultado.cliente) {
              setClienteId(resultado.cliente.id || null);
            }
            
            return resultado;
          } catch (err) {
            console.error('Error al procesar token o verificar usuario:', err);
            // Aún con error, intentemos seguir con rol por defecto
            setUserRole('cliente');
            return null;
          }
        } catch (err) {
          console.error('Error al obtener token:', err);
          setError('Error de autenticación. Intenta nuevamente.');
          return null;
        } finally {
          setIsLoading(false);
          // Desbloquear el proceso para permitir intentos futuros si es necesario
          processingUserRef.current = false;
        }
      };
      
      // Ejecutar el proceso de forma asíncrona
      processUser();
    } else if (!isAuthenticated) {
      console.log('🔧 [UserProvider] Usuario no autenticado, limpiando estados');
      // Si no está autenticado, reiniciar estados
      setUserRole('cliente');
      setUserId(null);
      setClienteId(null);
      setTieneClienteAsociado(false);
      setError(null);

      // Limpiar token en caché al cerrar sesión
      tokenRef.current = null;
      processingUserRef.current = false;
    }
  }, [isAuthenticated, user, user?.sub, getToken, devContext?.mockUser]);

  // Función para verificar explícitamente si el usuario tiene un cliente asociado
  const verificarClienteAsociado = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated || !user) {
      return false;
    }
    
    try {
      setIsLoading(true);
      
      // Usar el token almacenado en caché si está disponible
      const token = await getToken();
      
      if (!token) {
        throw new Error('No se pudo obtener el token de autenticación');
      }
      
      // Usamos la función optimizada que ahora incluye caché
      const resultado = await verificarOCrearUsuario(
        user.sub as string,
        user.email as string,
        user.nickname || user.name || (user.email?.split('@')[0] as string),
        token
      );
      
      // Actualizar estados locales
      
      // Primero actualizar el estado de cliente asociado
      setTieneClienteAsociado(resultado.tieneCliente);
      
      if (resultado.tieneCliente && resultado.cliente) {
        setClienteId(resultado.cliente.id || null);
      }
      
      if (resultado.usuario && resultado.usuario.id) {
        setUserId(resultado.usuario.id);
      }
      
      return resultado.tieneCliente;
    } catch (err) {
      console.error('Error al verificar cliente asociado:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user, getToken]);

  // Función para registrar un nuevo usuario con sus datos de cliente y domicilio
  const registrarUsuario = useCallback(async (datos: RegistroFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      // Si el usuario está autenticado, usar su auth0Id
      if (isAuthenticated && user) {
        // Usar el token almacenado en caché si está disponible
        const token = await getToken();

        if (!token) {
          throw new Error('No se pudo obtener el token de autenticación');
        }

        // 1. Verificar si el usuario ya existe (no necesitamos crearlo)
        let usuarioId = '';
        let resultadoUsuario;
        
        try {
          resultadoUsuario = await verificarOCrearUsuario(
            user.sub as string,
            user.email as string,
            user.nickname || user.name || (user.email?.split('@')[0] as string),
            token
          );
          
          // Obtener ID si existe
          if (resultadoUsuario.usuario) {
            usuarioId = resultadoUsuario.usuario.id || resultadoUsuario.usuario._id || '';
          }
        } catch (err) {
          console.warn('Error al verificar usuario, continuando sin ID de usuario:', err);
          // Continuamos sin ID de usuario, el backend creará la relación después si es posible
        }
        
        // Si ya tiene cliente, no necesitamos continuar
        if (resultadoUsuario?.tieneCliente) {
          setTieneClienteAsociado(true);
          
          if (resultadoUsuario.cliente) {
            setClienteId(resultadoUsuario.cliente.id || null);
          }
          
          return {
            userId: usuarioId,
            clienteId: resultadoUsuario.cliente?.id,
            yaExistia: true
          };
        }

        // 2. Registrar cliente y domicilio (pasando ID de usuario si existe)
        try {
          const resultado = await registrarUsuarioCompleto(
            datos,
            usuarioId, // Puede ser vacío, el backend lo manejará
            user.sub,
            token
          );
          
          // Depuración específica para el domicilioId
          if (!resultado.domicilioId && 
              !(resultado.domicilio && (resultado.domicilio.id || resultado.domicilio._id)) && 
              !(resultado.cliente && resultado.cliente.domicilioId)) {
            console.warn('No se encontró domicilioId en ningún lugar de la respuesta');
          }
          
          // Actualizar estados
          if (resultado.usuario && resultado.usuario.id) {
            setUserId(resultado.usuario.id);
          } else if (resultado.userId) {
            // Usar el ID explícito si está disponible
            setUserId(resultado.userId);
          }
          
          if (resultado.cliente && resultado.cliente.id) {
            setClienteId(resultado.cliente.id);
            setTieneClienteAsociado(true);
          } else if (resultado.clienteId) {
            // Usar el ID explícito si está disponible
            setClienteId(resultado.clienteId);
            setTieneClienteAsociado(true);
          }
          
          // Extraer domicilioId de cualquier fuente disponible
          const domicilioId = resultado.domicilioId || 
                             (resultado.domicilio && (resultado.domicilio.id || resultado.domicilio._id)) ||
                             (resultado.cliente && resultado.cliente.domicilioId);
          
          return {
            // Priorizar los IDs explícitos si están disponibles
            userId: resultado.userId || resultado.usuario?.id,
            clienteId: resultado.clienteId || resultado.cliente?.id,
            domicilioId: domicilioId,
            clienteResponse: resultado.cliente,
            domicilioResponse: resultado.domicilio,
            error: resultado.error
          };
        } catch (err: any) {
          console.error('Error al crear cliente/domicilio:', err);
          throw new Error(`Error al crear tu perfil: ${err.message}`);
        }
      } else {
        // Si no está autenticado, usar la importación manual
        const { crearUsuarioDomicilioCliente } = await import('../API/Requests/DomicilioRequests/DomicilioRequests');
        
        const resultado = await crearUsuarioDomicilioCliente({
          ...datos,
          auth0Id: undefined // Sin auth0Id porque no está autenticado
        });

        return resultado;
      }
    } catch (err: any) {
      console.error('Error en registro de usuario:', err);
      const mensajeError = err.message || 'Error desconocido al registrar el usuario';
      setError(mensajeError);
      throw new Error(mensajeError);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user, getToken]);













  return (
    <UserContext.Provider value={{ 
      userRole, 
      userId, 
      clienteId, 
      isLoading, 
      error,
      tieneClienteAsociado,
      verificarClienteAsociado,
      registrarUsuario,
      limpiarError
    }}>
      {children}
    </UserContext.Provider>
  );
};
