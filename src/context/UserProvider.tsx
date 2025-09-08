import React, { createContext, PropsWithChildren, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useAuth0Enhanced, useDevelopmentContext } from '../components/Auth0/Auth0ProviderWithNavigate';
// axios y backend_url removidos: no se usan directamente aquí tras refactor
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
  deliveryId?: string | null; // nuevo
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
  limpiarError: () => {},
  deliveryId: null
});

export const useUser = () => useContext(UserContext);

interface UserProviderProps extends PropsWithChildren {}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const { user, isAuthenticated, getAccessTokenSilently } = useAuth0Enhanced();
  const devContext = useDevelopmentContext();
  const normalizeRole = (rol: string | null | undefined): string => {
    if (!rol) return 'cliente';
    const r = rol.toLowerCase();
    if (r === 'empleado') return 'cajero';
    return r;
  };
  const [userRole, setUserRole] = useState<string>('cliente');
  const [userId, setUserId] = useState<string | null>(null);
  const [clienteId, setClienteId] = useState<string | null>(null);
  const [deliveryId, setDeliveryId] = useState<string | null>(null); // nuevo estado
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [tieneClienteAsociado, setTieneClienteAsociado] = useState<boolean>(false);

  // Referencia para almacenar token obtenido para evitar solicitarlo múltiples veces
  const tokenRef = useRef<string | null>(null);
  // Flag para evitar procesar al usuario múltiples veces
  const processingUserRef = useRef<boolean>(false);
  // Referencia para tracking el usuario actual para detectar cambios
  const currentUserRef = useRef<string | null>(null);

  // Obtener token de forma optimizada con caché y reintentos
  const getToken = useCallback(async (): Promise<string | null> => {
    // Si ya tenemos un token almacenado, usarlo
    if (tokenRef.current) {
      return tokenRef.current;
    }

    try {
      const audience = import.meta.env.VITE_AUTH0_AUDIENCE;
      // Secuencia de intentos con distintos parámetros
      const intentos: any[] = [
        { cacheMode: 'cache-first', ignoreCache: false, authorizationParams: { audience, scope: 'openid profile email' } },
        { cacheMode: 'off', authorizationParams: { audience, scope: 'openid profile email' } },
        // Intento sin audience (por si el login original no la incluyó) y luego con barra final
        { cacheMode: 'off', authorizationParams: { scope: 'openid profile email' } },
        { cacheMode: 'off', authorizationParams: { audience: audience ? `${audience.replace(/\/$/, '')}/` : undefined, scope: 'openid profile email' } }
      ];

      let token: string | null = null;
      for (let i = 0; i < intentos.length; i++) {
        try {
          const rawToken: any = await getAccessTokenSilently(intentos[i]);
          // Algunas versiones pueden devolver objeto verbose; extraer access_token
          if (rawToken && typeof rawToken === 'object' && 'access_token' in rawToken) {
            token = (rawToken as any).access_token as string;
          } else {
            token = rawToken as string;
          }
          if (token) {
            console.log(`🔐 [Auth0] Access token obtenido en el intento ${i + 1}`);
            break;
          }
        } catch (e: any) {
            console.warn(`⚠️ [Auth0] Falló intento ${i + 1} de getAccessTokenSilently:`, e.error || e.message || e);
            if (e.error === 'login_required' || e.error === 'consent_required') {
              break; // No seguir si requiere nueva interacción
            }
        }
      }

      if (token) {
        if (typeof token === 'string' && token.split('.').length === 3) {
          tokenRef.current = token;
          return token;
        } else {
          console.warn('⚠️ [Auth0] Token recibido pero no parece un JWT válido.');
          return null;
        }
      } else {
        console.warn('⚠️ [Auth0] No se obtuvo token tras múltiples intentos.');
        return null;
      }
    } catch (err) {
      console.error('❌ [Auth0] Error inesperado al obtener token:', err);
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
      tokenRef.current = null;
      processingUserRef.current = false;
      currentUserRef.current = currentUserKey;

      setUserRole('cliente');
      setUserId(null);
      setClienteId(null);
      setTieneClienteAsociado(false);
      setError(null);
      setDeliveryId(null); // reset delivery

      if (devContext?.isDevelopmentMode && devContext.mockUser) {
        setUserRole(normalizeRole(devContext.mockUser.role));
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
          let token = await getToken();
          let tokenRetries = 0;
          const maxTokenRetries = 1;

          while (!token && tokenRetries < maxTokenRetries) {
            token = await getToken();
            tokenRetries++;
          }

          if (!token) {
            try {
              const usuarioBackend = await consultarUsuarioPorAuth0Id(user.sub as string, '');

              if (usuarioBackend && usuarioBackend.role) {
                setUserRole(normalizeRole(usuarioBackend.role));
                if (usuarioBackend.id) {
                  setUserId(usuarioBackend.id);
                }
                return usuarioBackend;
              }
            } catch (error) {
              // Silent fallback
            }

            setUserRole('cliente');
            setError(null);
            return null;
          }

          try {
            // Validar que el token existe y no está vacío antes de decodificar
            if (!token || typeof token !== 'string' || token.trim() === '') {
              setUserRole('cliente');
              return null;
            }

            // Verificar que el token tiene el formato JWT básico (3 partes separadas por puntos)
            const tokenParts = token.split('.');
            if (tokenParts.length !== 3) {
              setUserRole('cliente');
              return null;
            }

            // Intentar decodificar el token para obtener el rol
            const decodedToken: { [key: string]: any } = jwtDecode(token);

            // Intentar diferentes rutas para encontrar el rol
            let rol = null;

            if (devContext?.isDevelopmentMode && devContext.mockUser) {
              rol = normalizeRole(devContext.mockUser.role);
            } else {
              if (decodedToken['https://api-test/roles'] && Array.isArray(decodedToken['https://api-test/roles']) && decodedToken['https://api-test/roles'].length > 0) {
                rol = normalizeRole(decodedToken['https://api-test/roles'][0]);
              }
              else if (decodedToken['https://sabroso.com/roles'] && Array.isArray(decodedToken['https://sabroso.com/roles']) && decodedToken['https://sabroso.com/roles'].length > 0) {
                rol = normalizeRole(decodedToken['https://sabroso.com/roles'][0]);
              }
              else if (decodedToken.roles && Array.isArray(decodedToken.roles) && decodedToken.roles.length > 0) {
                rol = normalizeRole(decodedToken.roles[0]);
              }
              else if (decodedToken.role) {
                rol = normalizeRole(decodedToken.role);
              }
              else if (decodedToken.app_metadata && decodedToken.app_metadata.roles && Array.isArray(decodedToken.app_metadata.roles)) {
                rol = normalizeRole(decodedToken.app_metadata.roles[0]);
              }
              else if (decodedToken.user_metadata && decodedToken.user_metadata.role) {
                rol = normalizeRole(decodedToken.user_metadata.role);
              }
            }

            try {
              const usuarioBackend = await consultarUsuarioPorAuth0Id(user.sub as string, token);

              if (usuarioBackend && usuarioBackend.role) {
                setUserRole(normalizeRole(usuarioBackend.role));
                if (usuarioBackend.id) {
                  setUserId(usuarioBackend.id);
                }
              } else if (rol) {
                setUserRole(normalizeRole(rol));
              } else {
                const resultado = await verificarOCrearUsuario(
                  user.sub as string,
                  user.email as string,
                  user.nickname || user.name || (user.email?.split('@')[0] as string),
                  token
                );

                if (resultado && resultado.usuario && resultado.usuario.role) {
                  setUserRole(normalizeRole(resultado.usuario.role));
                  if (resultado.usuario.id) {
                    setUserId(resultado.usuario.id);
                  }
                } else {
                  setUserRole('cliente');
                }
              }
            } catch (backendError) {
              if (rol) {
                setUserRole(normalizeRole(rol));
              } else {
                setUserRole('cliente');
              }
            }
            
            // Ya no auto-creamos delivery; sólo limpiamos si no es rol delivery
            const finalRole = rol ? normalizeRole(rol) : userRole;
            if (finalRole !== 'delivery') {
              setDeliveryId(null);
            }
            
            let resultado = null;
            let intentos = 0;
            const maxIntentos = 1;
            
            while (intentos < maxIntentos && !resultado) {
              try {
                resultado = await verificarOCrearUsuario(
                  user.sub as string,
                  user.email as string,
                  user.nickname || user.name || (user.email?.split('@')[0] as string),
                  token
                );
                break;
              } catch (err) {
                intentos++;
                if (intentos >= maxIntentos) {
                  throw err;
                }
              }
            }
            
            if (!resultado) {
              throw new Error('No se pudo verificar o crear el usuario');
            }
            
            // Actualizar estados con la información recibida
            setUserId(resultado.usuario.id || null);
            setTieneClienteAsociado(resultado.tieneCliente);
            
            if (resultado.tieneCliente && resultado.cliente) {
              setClienteId(resultado.cliente.id || null);
            }
            
            return resultado;
          } catch (err) {
            setUserRole('cliente');
            return null;
          }
        } catch (err) {
          setUserRole('cliente');
          setError(null);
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
      setUserRole('cliente');
      setUserId(null);
      setClienteId(null);
      setTieneClienteAsociado(false);
      setError(null);
      tokenRef.current = null;
      processingUserRef.current = false;
      setDeliveryId(null);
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
      
      const resultado = await verificarOCrearUsuario(
        user.sub as string,
        user.email as string,
        user.nickname || user.name || (user.email?.split('@')[0] as string),
        token
      );
      
      // Actualizar estados locales
      setTieneClienteAsociado(resultado.tieneCliente);
      
      if (resultado.tieneCliente && resultado.cliente) {
        setClienteId(resultado.cliente.id || null);
      }
      
      if (resultado.usuario && resultado.usuario.id) {
        setUserId(resultado.usuario.id);
      }
      
      return resultado.tieneCliente;
    } catch (err) {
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
          // Continuamos sin ID de usuario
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
      limpiarError,
      deliveryId
    }}>
      {children}
    </UserContext.Provider>
  );
};
