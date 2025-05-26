import React, { createContext, PropsWithChildren, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import axios from 'axios';
import { backend_url } from '../Utils/ConstUtils';
import jwtDecode from 'jwt-decode';
import { 
  verificarOCrearUsuario, 
  registrarUsuarioCompleto 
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
  const { user, isAuthenticated, getAccessTokenSilently } = useAuth0();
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
      }).catch(err => {
        console.error('Error al obtener token:', err);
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

  // Obtener el rol del usuario desde el token de Auth0 y verificar su estado
  useEffect(() => {
    if (isAuthenticated && user && !processingUserRef.current) {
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
            
            // Intentar diferentes rutas para encontrar el rol
            let rol = null;
            // const audienceKey = `${import.meta.env.VITE_AUTH0_AUDIENCE}/roles`; // Comentado temporalmente
            
            // if (decodedToken[audienceKey] && Array.isArray(decodedToken[audienceKey]) && decodedToken[audienceKey].length > 0) {
            //   rol = decodedToken[audienceKey][0];
            // } else 
            if (decodedToken.roles && Array.isArray(decodedToken.roles) && decodedToken.roles.length > 0) {
              rol = decodedToken.roles[0];
            } else if (decodedToken.role) {
              rol = decodedToken.role;
            }
            
            console.log('Rol extraído del token:', rol);
            if (rol) {
              setUserRole(rol);
            } else {
              // Si no se encuentra rol, usar 'cliente' por defecto
              console.log('No se encontró rol en el token, usando "cliente" por defecto');
              setUserRole('cliente');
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
            setError('Error al procesar tu información de usuario.');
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
  }, [isAuthenticated, user, getToken]);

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
      console.log('Resultado de verificación cliente:', resultado.tieneCliente ? 'Tiene cliente' : 'No tiene cliente');
      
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
          
          console.log('Resultado de verificación de usuario:', resultadoUsuario);
          
          // Obtener ID si existe
          if (resultadoUsuario.usuario) {
            usuarioId = resultadoUsuario.usuario.id || resultadoUsuario.usuario._id || '';
            console.log('ID de usuario encontrado:', usuarioId || 'Ninguno');
          }
        } catch (err) {
          console.warn('Error al verificar usuario, continuando sin ID de usuario:', err);
          // Continuamos sin ID de usuario, el backend creará la relación después si es posible
        }
        
        // Si ya tiene cliente, no necesitamos continuar
        if (resultadoUsuario?.tieneCliente) {
          console.log('El usuario ya tiene un cliente asociado:', resultadoUsuario.cliente);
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
          console.log(`Iniciando registro de cliente y domicilio${usuarioId ? ` para usuario ${usuarioId}` : ' sin usuario relacionado'}`);
          
          const resultado = await registrarUsuarioCompleto(
            datos,
            usuarioId, // Puede ser vacío, el backend lo manejará
            user.sub,
            token
          );
          
          console.log('Resultado de registro completo:', resultado);
          
          // Depuración específica para el domicilioId
          if (resultado.domicilioId) {
            console.log('domicilioId explícito encontrado:', resultado.domicilioId);
          } else if (resultado.domicilio && resultado.domicilio.id) {
            console.log('domicilioId encontrado en objeto domicilio:', resultado.domicilio.id);
          } else if (resultado.domicilio && resultado.domicilio._id) {
            console.log('domicilioId (como _id) encontrado en objeto domicilio:', resultado.domicilio._id);
          } else if (resultado.cliente && resultado.cliente.domicilioId) {
            console.log('domicilioId encontrado en objeto cliente:', resultado.cliente.domicilioId);
          } else {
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
        
        console.log('Usando función crearUsuarioDomicilioCliente para usuario no autenticado');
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
