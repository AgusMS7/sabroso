import axios from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import {
  RegistroFormData,
  VerificarUsuarioResponse,
  RegistroCompletoResponse
} from '../../../Interfaces/ClientSide/RegistroUnificado';

/**
 * Consulta un usuario por su Auth0 ID
 * @param auth0Id ID de Auth0 del usuario
 * @param token Token de autenticación
 * @returns Información del usuario incluyendo su rol
 */
export const consultarUsuarioPorAuth0Id = async (
  auth0Id: string,
  token: string
): Promise<any> => {
  try {
    const response = await axios.get(
      `${backend_url}/usuarios/auth0/${auth0Id}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('🔍 [API] Usuario consultado por Auth0 ID:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('🔍 [API] Error al consultar usuario por Auth0 ID:', error);
    if (error.response?.status === 404) {
      // Usuario no existe en backend
      return null;
    }
    throw error;
  }
};

// Implementar un caché simple para evitar solicitudes redundantes
// durante la misma sesión
const cacheUsuarios = new Map<string, any>();
const cacheClientes = new Map<string, any>();


/**
 * Verifica si existe un usuario y devuelve información sobre su cliente asociado
 * @param auth0Id ID de Auth0 del usuario
 * @param email Email del usuario
 * @param username Nombre de usuario
 * @param token Token de autenticación
 * @returns Información del usuario y su cliente asociado (si existe)
 */
export const verificarOCrearUsuario = async (
  auth0Id: string,
  email: string,
  username: string,
  token?: string
): Promise<VerificarUsuarioResponse> => {
  try {
    // Verificar si ya tenemos el usuario en caché
    const cacheKey = `${auth0Id}_${email}`;
    if (cacheUsuarios.has(cacheKey)) {
      console.log('Usuario recuperado de caché local');
      const cachedUser = cacheUsuarios.get(cacheKey);
      
      // Si también tenemos el cliente en caché, devolverlo junto con el usuario
      if (cachedUser.id && cacheClientes.has(cachedUser.id)) {
        const cachedCliente = cacheClientes.get(cachedUser.id);
        console.log('Cliente recuperado de caché local');
        return {
          usuario: cachedUser,
          tieneCliente: true,
          cliente: cachedCliente,
          domicilios: [] // No cacheamos domicilios por ahora
        };
      }
      
      // Si solo tenemos el usuario, continuar con la b��squeda de cliente
      return {
        usuario: cachedUser,
        tieneCliente: false
      };
    }
    
    // Configurar headers si hay token
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Variables para almacenar estado
    let usuarioEncontrado = false;
    let usuario = null;
    let usuarioId = null;
    
    // Estrategia optimizada: Buscar usuario por auth0Id y en paralelo obtener lista de usuarios
    // para reducir tiempo de espera si el primer endpoint falla
    const [busquedaDirecta, busquedaLista] = await Promise.allSettled([
      // 1. Búsqueda directa por auth0Id
      axios.get(
        `${backend_url}/usuarios/auth0/${auth0Id}`,
        { headers, timeout: 8000 }
      ).catch(error => {
        console.log(`Usuario no encontrado por auth0Id: ${error.response?.status || error.message}`);
        return null;
      }),

      // 2. Obtener lista de usuarios (como fallback)
      axios.get(
        `${backend_url}/usuarios`,
        { headers, timeout: 8000 }
      ).catch(error => {
        console.error('Error al obtener lista de usuarios:', error);
        return null;
      })
    ]);
    
    // Procesar resultado de búsqueda directa
    if (busquedaDirecta.status === 'fulfilled' && busquedaDirecta.value?.data) {
      console.log('Usuario encontrado por auth0Id:', busquedaDirecta.value.data);
      usuario = busquedaDirecta.value.data;
      usuarioId = usuario.id || usuario._id;
      usuarioEncontrado = true;
    } 
    // Si no encontramos por búsqueda directa, buscar en la lista
    else if (busquedaLista.status === 'fulfilled' && busquedaLista.value?.data) {
      const listData = busquedaLista.value.data;
      const users = Array.isArray(listData) ? listData : (listData.users || []);
      
      // Buscar por auth0Id
      let existingUser = users.find((u: any) => u.auth0Id === auth0Id);
      console.log('Búsqueda por auth0Id en lista:', existingUser ? 'encontrado' : 'no encontrado');
      
      // Si no encontramos por auth0Id, buscar por email
      if (!existingUser && email) {
        existingUser = users.find((u: any) => u.email === email);
        console.log('Búsqueda por email en lista:', existingUser ? 'encontrado' : 'no encontrado');
      }
      
      // Si encontramos el usuario, actualizar estado
      if (existingUser) {
        usuario = existingUser;
        usuarioId = existingUser.id || existingUser._id;
        usuarioEncontrado = true;
      }
    }
    
    // Si encontramos el usuario, guardarlo en caché
    if (usuarioEncontrado && usuario) {
      cacheUsuarios.set(cacheKey, usuario);
    }
    
    // 3. Si encontramos el usuario, buscar su cliente
    if (usuarioEncontrado && usuarioId) {
      console.log(`Usuario encontrado con ID: ${usuarioId}, buscando cliente asociado`);
      
      // Verificar si el cliente ya está en caché
      if (cacheClientes.has(usuarioId)) {
        const cachedCliente = cacheClientes.get(usuarioId);
        console.log('Cliente recuperado de caché:', cachedCliente);
        
        // Asegurarnos que el cliente en caché es válido
        if (cachedCliente && (cachedCliente.id || cachedCliente._id)) {
          return {
            usuario,
            tieneCliente: true,
            cliente: cachedCliente,
            domicilios: []
          };
        } else {
          // Si el cliente en caché no es válido, eliminarlo del caché
          console.log('Cliente en caché no válido, eliminando del caché');
          cacheClientes.delete(usuarioId);
        }
      }
      
      try {
        // Buscar cliente asociado (con reintentos)
        let clienteResponse = null;
        let intentos = 0;
        const maxIntentos = 2;
        
        while (intentos < maxIntentos && !clienteResponse) {
          try {
            clienteResponse = await axios.get(
              `${backend_url}/clientes/usuario/${usuarioId}`,
              { headers, timeout: 6000 }
            );
            break;
          } catch (error: any) {
            intentos++;
            console.log(`Cliente no encontrado (intento ${intentos}/${maxIntentos}): ${error.response?.status || error.message}`);
            
            // Si el error es 404, significa que no hay cliente asociado
            if (error.response?.status === 404) {
              console.log('El servidor confirmó que no hay cliente asociado (404)');
              return {
                usuario,
                tieneCliente: false
              };
            }
            
            if (intentos >= maxIntentos) {
              break;
            }
            
            // Esperar antes de reintentar
            await new Promise(resolve => setTimeout(resolve, 500));
          }
        }
        
        if (clienteResponse && clienteResponse.data) {
          const cliente = clienteResponse.data;
          console.log('Cliente encontrado:', cliente.id || cliente._id);
          
          // Validar que el cliente tiene un ID antes de considerarlo válido
          if (!cliente.id && !cliente._id) {
            console.log('Cliente encontrado pero sin ID válido, considerando que no tiene cliente');
            return {
              usuario,
              tieneCliente: false
            };
          }
          
          // Guardar cliente en caché
          cacheClientes.set(usuarioId, cliente);
          
          // Buscar domicilios con un timeout menor (menos crítico)
          const domiciliosResponse = await axios.get(
            `${backend_url}/domicilios/cliente?clienteId=${cliente.id || cliente._id}`,
            { headers, timeout: 5000 }
          ).catch(() => ({ data: [] }));
          
          // Enriquecer el objeto cliente con campos adicionales si no existen
          const clienteEnriquecido = {
            ...cliente,
            // Asegurar que tenga usuarioId
            usuarioId: cliente.usuarioId || usuarioId || undefined,
            // Extraer domicilioId del primer domicilio si existe
            domicilioId: cliente.domicilioId || 
              (domiciliosResponse.data && 
               Array.isArray(domiciliosResponse.data) && 
               domiciliosResponse.data.length > 0 ? 
               (domiciliosResponse.data[0].id || domiciliosResponse.data[0]._id) : 
               undefined),
            // Garantizar que tenga nombreCompleto
            nombreCompleto: cliente.nombreCompleto || 
              (cliente.nombre && cliente.apellido ? 
               `${cliente.nombre} ${cliente.apellido}` : 
               undefined)
          };
          
          console.log('Cliente enriquecido con datos adicionales:', clienteEnriquecido);
          
          return {
            usuario,
            tieneCliente: true,
            cliente: clienteEnriquecido,
            domicilios: domiciliosResponse.data || []
          };
        }
        
        // Si llegamos aquí, el usuario existe pero no tiene cliente
        console.log('Usuario existe pero no tiene cliente asociado (respuesta vacía o nula)');
        return {
          usuario,
          tieneCliente: false
        };
      } catch (error) {
        console.error('Error al buscar cliente:', error);
        // Usuario existe pero hubo error al buscar cliente
        return {
          usuario,
          tieneCliente: false
        };
      }
    }
    
    // 4. Si llegamos aquí, el usuario no existe, intentamos crearlo
    console.log('Usuario no existe, intentando crear uno nuevo');
    
    try {
      const createUserData = {
        auth0Id,
        username: username || email?.split('@')[0] || `user_${Date.now()}`,
        email,
        role: 'cliente'
      };
      
      console.log('Datos para crear usuario:', createUserData);
      
      // Crear el usuario
      const createResponse = await axios.post(
        `${backend_url}/usuarios`,
        createUserData,
        { headers, timeout: 10000 }
      );
      
      console.log('Respuesta completa de creación de usuario:', createResponse);
      
      // Verificar si la creación fue exitosa
      if (createResponse.data && (createResponse.data.id || createResponse.data._id)) {
        // Éxito al crear usuario - guardarlo en caché
        const nuevoUsuario = createResponse.data;
        cacheUsuarios.set(cacheKey, nuevoUsuario);
        
        return {
          usuario: nuevoUsuario,
          tieneCliente: false
        };
      } else if (createResponse.data?.message?.includes('Ya existe un usuario')) {
        // El usuario ya existe pero no lo encontramos antes, intentar una última búsqueda
        console.log('Mensaje de usuario existente, intentando última búsqueda');
        
        // Intentar buscar usuario una última vez
        const lastSearchResponse = await axios.get(`${backend_url}/usuarios`, { headers });
        const allUsers = Array.isArray(lastSearchResponse.data) 
          ? lastSearchResponse.data 
          : (lastSearchResponse.data.users || []);
        
        // Buscar por auth0Id y email
        const foundUser = allUsers.find((u: any) => 
          u.auth0Id === auth0Id || (email && u.email === email)
        );
        
        if (foundUser) {
          // Guardar en caché
          cacheUsuarios.set(cacheKey, foundUser);
          return {
            usuario: foundUser,
            tieneCliente: false
          };
        }
        
        // Si aún no lo encontramos pero el error dice que existe, creamos un objeto de respuesta
        // con los datos que enviamos para crear, para poder continuar el flujo
        console.log('Usuario no encontrado pero mensaje indica que existe, usando datos enviados');
        const tempUser = {
          id: `temp_${Date.now()}`, // ID temporal
          ...createUserData,
          role: 'cliente' as Role
        } as UsuarioDTO;
        
        // Guardar en caché con un prefijo especial para identificarlo como temporal
        cacheUsuarios.set(`temp_${cacheKey}`, tempUser);
        
        return {
          usuario: tempUser as UsuarioDTO,
          tieneCliente: false
        };
      }
      
      // Si llegamos aquí pero tenemos algún tipo de respuesta, intentemos usarla
      if (createResponse.data) {
        console.log('Respuesta inesperada pero con datos, intentando usarla:', createResponse.data);
        
        // Si la respuesta tiene propiedades que parecen un usuario, usémosla
        if (typeof createResponse.data === 'object' && (createResponse.data.auth0Id || createResponse.data.email)) {
          const usuarioRecuperado = {
            ...createResponse.data,
            // Si no tiene id, crear uno temporal
            id: createResponse.data.id || createResponse.data._id || `temp_${Date.now()}`
          };
          
          return {
            usuario: usuarioRecuperado,
            tieneCliente: false
          };
        }
        
        // Si es un mensaje de error, lanzarlo
        if (createResponse.data.message || createResponse.data.error) {
          throw new Error(createResponse.data.message || createResponse.data.error || 'Error al crear usuario');
        }
      }
      
      // Si llegamos aquí hubo algún error no esperado
      throw new Error('Respuesta inválida del servidor al crear usuario. Por favor, intenta nuevamente.');
    } catch (error: any) {
      // Verificar si la respuesta contiene información útil
      if (error.response?.data) {
        console.error("Respuesta de error del servidor:", error.response.data);
        const errorMessage = error.response.data.message || error.response.data.error || error.message;
        throw new Error(`Error al crear usuario: ${errorMessage}`);
      }
      
      // Si es un error 409 (conflicto), probablemente el usuario ya existe
      if (error.response?.status === 409) {
        console.log('Error 409 al crear usuario, probablemente ya existe');
        
        // Crear objeto temporal para continuar el flujo
        const tempUser = {
          id: `temp_${Date.now()}`,
          auth0Id,
          username: username || email?.split('@')[0] || `user_${Date.now()}`,
          email,
          role: 'cliente' as Role
        };
        
        // No guardamos este usuario temporal en caché porque podría ser incorrecto
        
        return {
          usuario: tempUser as UsuarioDTO,
          tieneCliente: false
        };
      }
      
      // Error de timeout
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        console.error("Timeout en solicitud:", error.message);
        throw new Error(`La solicitud tomó demasiado tiempo. Por favor, intenta nuevamente.`);
      }
      
      // Error no manejado
      console.error("Error al crear usuario:", error);
      if (error.message) {
        throw new Error(`Error al crear usuario: ${error.message}`);
      } else {
        throw new Error('Error al comunicarse con el servidor. Por favor, intenta nuevamente.');
      }
    }
  } catch (error: any) {
    console.error("Error en verificarOCrearUsuario:", error);
    
    // Manejar errores de conexión/red
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      throw new Error('La solicitud tomó demasiado tiempo. Por favor, intenta nuevamente.');
    } else if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
      throw new Error('Error de conexión con el servidor. Verifica tu conexión a internet.');
    }
    
    throw new Error(`Error al verificar usuario: ${error.message || 'Error desconocido'}`);
  }
};

/**
 * Registra un usuario completo con cliente y domicilio en una sola operación
 * @param formData Datos del formulario de registro
 * @param usuarioId ID del usuario (si ya existe)
 * @param auth0Id ID de Auth0 (para nuevos usuarios)
 * @param token Token de autenticación
 * @returns Respuesta completa con datos de usuario, cliente y domicilio
 */
// Asegúrate de tener axios y backend_url importados al inicio de tu archivo
// import axios from 'axios';
// import { backend_url } from '../../../Utils/ConstUtils';
// import {
//   RegistroFormData,
//   VerificarUsuarioResponse,
//   RegistroCompletoResponse
// } from '../../../Interfaces/ClientSide/RegistroUnificado';

// --- INICIO DE PLACEHOLDERS PARA LINTER ---
// ¡IMPORTANTE! Reemplaza estos placeholders con tus tipos y DTOs reales.
type UsuarioDTO = any;
type ClienteDTO = any;
type DomicilioDTO = any;
type Role = string; // O tu tipo/enum Role específico: 'cliente' | 'admin' | etc.

interface UsuarioParaRespuesta {
  id: string;
  auth0Id?: string;
  email?: string;
  role?: Role;
  // ...otros campos de usuario que esperas
}
// --- FIN DE PLACEHOLDERS PARA LINTER ---


export const registrarUsuarioCompleto = async (
  formData: RegistroFormData,
  usuarioId: string,
  auth0Id?: string,
  token?: string
): Promise<RegistroCompletoResponse> => {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let finalUsuarioId = usuarioId;

    if (!finalUsuarioId || finalUsuarioId === '' || finalUsuarioId.startsWith('temp_')) {
      console.log('ID de usuario no válido o temporal, creando usuario nuevo...');
      try {
        const createUserData = {
          auth0Id,
          username: formData.email.split('@')[0],
          email: formData.email,
          role: 'cliente' as Role // Asegúrate que 'cliente' sea un valor válido para tu tipo Role
        };
        const createResponse = await axios.post(
          `${backend_url}/usuarios`,
          createUserData,
          { headers, timeout: 15000 }
        );
        console.log('Usuario creado:', createResponse.data);
        if (createResponse.data && (createResponse.data.id || createResponse.data._id)) {
          finalUsuarioId = createResponse.data.id || createResponse.data._id;
        } else {
          // Fallback si el ID no está directamente
          const probableId = createResponse.data?.usuario?.id || createResponse.data?.data?.id;
          if (probableId) {
            finalUsuarioId = probableId;
          } else {
            console.warn('No se pudo obtener ID del usuario creado. Respuesta:', createResponse.data);
            throw new Error('No se pudo obtener ID del usuario creado tras el registro.');
          }
        }
         console.log(`ID de usuario obtenido/creado: ${finalUsuarioId}`);
      } catch (error: any) {
        console.error('Error detallado al crear usuario:', error.response?.data || error.message);
        if (error.response?.status === 409 || error.message?.includes('Ya existe')) {
          console.log('Usuario duplicado, intentando buscar existente...');
          const busquedaResponse = await axios.get(`${backend_url}/usuarios`, { headers });
          const usuarios = Array.isArray(busquedaResponse.data) ? busquedaResponse.data : (busquedaResponse.data.users || []);
          const usuarioExistente = usuarios.find((u: any) => (auth0Id && u.auth0Id === auth0Id) || (formData.email && u.email === formData.email));
          if (usuarioExistente) {
            finalUsuarioId = usuarioExistente.id || usuarioExistente._id;
            console.log(`Usuario existente encontrado con ID: ${finalUsuarioId}`);
          } else {
            throw new Error('Conflicto al crear usuario y no se encontró existente.');
          }
        } else {
          throw error; // Relanzar otros errores
        }
      }
    }

    // 1. Crear cliente
    console.log(`Creando cliente para usuario ID: ${finalUsuarioId}`);
    const clienteData = {
      nombre: formData.nombre,
      apellido: formData.apellido,
      telefono: formData.telefono,
      email: formData.email,
      fechaNacimiento: formData.fechaNacimiento,
      ...(finalUsuarioId && finalUsuarioId !== '' ? { usuarioId: finalUsuarioId } : {})
    };

    let clienteResponse;
    try {
      clienteResponse = await axios.post(
        `${backend_url}/clientes`,
        clienteData,
        { headers, timeout: 15000 }
      );
      console.log('Respuesta creación cliente:', clienteResponse.data);
      if (!clienteResponse.data || (!clienteResponse.data.id && !clienteResponse.data._id)) {
        const probableId = clienteResponse.data?.cliente?.id || clienteResponse.data?.cliente?._id || clienteResponse.data?.data?.id || clienteResponse.data?.data?._id;
        if (!probableId) {
            console.error('Respuesta de cliente sin ID válido:', clienteResponse.data);
            throw new Error('No se pudo crear el cliente: respuesta sin ID válido.');
        }
        // Asumimos que el ID está en una propiedad anidada y reestructuramos para que el resto del código funcione
        clienteResponse.data = { id: probableId, ...clienteResponse.data.cliente || clienteResponse.data.data || clienteResponse.data };
      }
    } catch (error: any) {
      console.error('Error detallado al crear cliente:', error.response?.data || error.message);
      const errorDetail = error.response?.data?.message || error.response?.data?.error || error.message || 'Error desconocido';
      return {
        usuario: finalUsuarioId ? { id: finalUsuarioId } as UsuarioDTO : null,
        cliente: null as ClienteDTO | null,
        domicilio: null as DomicilioDTO | null,
        error: `Error al crear cliente: ${errorDetail}`
      };
    }

    const clienteId = clienteResponse.data.id || clienteResponse.data._id;
    console.log(`Cliente creado con ID: ${clienteId}`);

    // 2. Crear domicilio para el cliente
    console.log(`Creando domicilio para cliente ID: ${clienteId}`);
    const domicilioData = {
      calle: formData.calle,
      numero: formData.numero,
      codigoPostal: formData.codigoPostal,
      localidad: formData.localidad,
      numeroDpto: formData.numeroDpto,
      pisoDpto: formData.pisoDpto
    };

    let domicilioResponse;
    try {
      // URL CORREGIDA para crear domicilio
      const domicilioUrl = `${backend_url}/domicilios/cliente?clienteId=${clienteId}`;
      console.log('Enviando datos de domicilio a:', domicilioUrl);
      console.log('Datos de domicilio:', domicilioData);

      domicilioResponse = await axios.post(
        domicilioUrl,
        domicilioData,
        { headers, timeout: 15000 }
      );
      console.log('Respuesta creación domicilio:', domicilioResponse.data);

      // Verificación específica del error "Se requiere el ID del cliente"
      if (domicilioResponse.data && (domicilioResponse.data.message === "Se requiere el ID del cliente" || domicilioResponse.data.statusCode === 400 && domicilioResponse.data.message?.includes("clienteId"))) {
        console.error('Error explícito del backend al crear domicilio:', domicilioResponse.data.message);
        throw new Error(`Error del backend al crear domicilio: ${domicilioResponse.data.message}`);
      }

      if (!domicilioResponse.data || (!domicilioResponse.data.id && !domicilioResponse.data._id)) {
         const probableId = domicilioResponse.data?.domicilio?.id || domicilioResponse.data?.domicilio?._id || domicilioResponse.data?.data?.id || domicilioResponse.data?.data?._id;
        if (!probableId) {
            console.warn('No se encontró ID en la respuesta del domicilio:', domicilioResponse.data);
            throw new Error('No se pudo crear el domicilio: respuesta sin ID válido.');
        }
         domicilioResponse.data = { id: probableId, ...domicilioResponse.data.domicilio || domicilioResponse.data.data || domicilioResponse.data };
      }
    } catch (error: any) {
      console.error('Error detallado al crear domicilio:', error.response?.data || error.message);
      // No devolver error aquí directamente, se maneja al final si no hay domicilioId
       return { // Devolver error si la creación del domicilio falla críticamente
        usuario: finalUsuarioId ? { id: finalUsuarioId } as UsuarioDTO : null,
        cliente: clienteResponse.data as ClienteDTO,
        domicilio: null as DomicilioDTO | null,
        error: `Error al crear domicilio: ${error.message || 'Error desconocido'}`
      };
    }
    
    const domicilioId = domicilioResponse?.data?.id || domicilioResponse?.data?._id;
    if(!domicilioId){
        console.warn("No se pudo obtener un ID de domicilio válido tras la creación.", domicilioResponse?.data)
        // Considera si este caso debe lanzar un error o no, dependiendo de la lógica de negocio.
        // Por ahora, se continuará, pero el objeto domicilio puede no ser completo.
    }
    console.log(`Domicilio creado con ID (si existe): ${domicilioId}`);


    // 3. Ensamblar y devolver respuesta
    let usuarioActualizado: UsuarioParaRespuesta | null = null;
    if (finalUsuarioId) {
        try {
            const userResp = await axios.get(`${backend_url}/usuarios/${finalUsuarioId}`, { headers });
            usuarioActualizado = userResp.data;
        } catch (e) {
            console.warn("No se pudo obtener el usuario actualizado, usando datos básicos", e);
            usuarioActualizado = { id: finalUsuarioId, auth0Id, email: formData.email, role: 'cliente' as Role };
        }
    }
    
    // Enriquecer cliente con IDs si es necesario (aunque ya deberían estar por la creación)
    const clienteFinal: ClienteDTO = {
        ...(clienteResponse.data || {}),
        id: clienteId,
        usuarioId: finalUsuarioId || clienteResponse.data?.usuarioId,
    };
    
    const domicilioFinal: DomicilioDTO | null = domicilioResponse?.data ? {
        ...(domicilioResponse.data),
        id: domicilioId || undefined, // Asegurar que el ID esté presente
        clienteId: clienteId, // Asegurar que el clienteId esté asociado
    } : null;


    return {
      usuario: usuarioActualizado as UsuarioDTO | null,
      cliente: clienteFinal,
      domicilio: domicilioFinal,
      userId: finalUsuarioId || undefined,
      clienteId: clienteId || undefined,
      domicilioId: domicilioId || undefined
    };

  } catch (error: any) {
    console.error("Error en registrarUsuarioCompleto:", error.response?.data || error.message || error);
    const message = error.response?.data?.message || error.message || 'Error desconocido al completar el registro.';
    // Evitar duplicar "Error: " si ya está en el mensaje
    throw new Error(message.startsWith("Error: ") ? message : `Error: ${message}`);
  }
};

/**
 * Obtiene todos los datos completos del cliente por su ID
 * @param clienteId ID del cliente
 * @param token Token de autenticación (opcional)
 * @returns ClienteDTO completo
 */
export const obtenerClienteCompleto = async (clienteId: string, token?: string): Promise<ClienteDTO> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const response = await axios.get(`${backend_url}/clientes/${clienteId}`, { headers });
  return response.data;
};
