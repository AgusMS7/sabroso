import axios from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { Domicilio } from '../../../Interfaces/ClientSide/Domicilio';

export const postDomicilio = async (domicilio: Domicilio) => {
  // Usar el endpoint de creación con auth0Id para la compatibilidad
  if (domicilio.auth0Id) {
    const response = await axios.post(
      `${backend_url}/domicilios/cliente/auth?auth0Id=${domicilio.auth0Id}`, 
      domicilio
    );
    return response;
  } else if (domicilio.clienteId) {
    // Si tiene clienteId, usar el endpoint correspondiente
    const response = await axios.post(
      `${backend_url}/domicilios/cliente?clienteId=${domicilio.clienteId}`, 
      domicilio
    );
    return response;
  } else {
    // Caso por defecto, usar el endpoint estándar
    const response = await axios.post(`${backend_url}/domicilios`, domicilio);
    return response;
  }
};

export const getDomicilios = async (auth0Id: string) => {
  // Usando el endpoint de la API actualizada para obtener domicilios por Auth0Id
  const response = await axios.get(`${backend_url}/domicilios/cliente/auth?auth0Id=${auth0Id}`);
  return response;
};

// Extraer ID de cualquier respuesta del servidor
export const extractId = (responseData: any): string | null => {
  if (!responseData) return null;
  
  // Caso 1: ID directo en data.id
  if (responseData.id) return responseData.id;
  
  // Caso 2: ID en formato MongoDB como _id
  if (responseData._id) return responseData._id;
  
  // Caso 3: Buscar cualquier propiedad que contenga "id"
  if (typeof responseData === 'object') {
    for (const key in responseData) {
      if (key.toLowerCase().includes('id') && responseData[key]) {
        return responseData[key];
      }
    }
  }
  
  return null;
};

// Crear un cliente temporal y obtener su ID
export const crearClienteYObtenerID = async () => {
  try {
    // Crear un usuario temporal primero
    const timestamp = Date.now();
    const usuarioResponse = await axios.post(`${backend_url}/v1/usuarios`, {
      username: `temp_user_${timestamp}`,
      role: 'cliente',
      email: `temp_${timestamp}@ejemplo.com`
    });
    
    console.log('Respuesta completa de creación de usuario:', usuarioResponse);
    
    let usuarioId = extractId(usuarioResponse.data);
    console.log('ID de usuario extraído:', usuarioId);
    
    if (!usuarioId) {
      console.error('No se pudo extraer el ID del usuario de la respuesta:', usuarioResponse.data);
      // Intentar obtener usuarios existentes como alternativa
      return obtenerPrimerClienteId();
    }
    
    // Crear un cliente con ese usuarioId
    const clienteResponse = await axios.post(
      `${backend_url}/clientes?usuarioId=${usuarioId}`,
      {
        nombre: "Cliente",
        apellido: `Temporal_${timestamp}`,
        telefono: "123456789",
        email: `cliente_${timestamp}@ejemplo.com`,
      }
    );
    
    console.log('Respuesta completa de creación de cliente:', clienteResponse);
    
    let clienteId = extractId(clienteResponse.data);
    console.log('ID de cliente extraído:', clienteId);
    
    if (!clienteId) {
      console.error('No se pudo extraer el ID del cliente de la respuesta:', clienteResponse.data);
      return obtenerPrimerClienteId();
    }
    
    return clienteId;
  } catch (error) {
    console.error('Error al crear cliente:', error);
    // Intentamos obtener un cliente existente como fallback
    return obtenerPrimerClienteId();
  }
};

// Función para obtener el primer cliente disponible como fallback
export const obtenerPrimerClienteId = async () => {
  try {
    const clientes = await axios.get(`${backend_url}/clientes`);
    console.log('Respuesta de obtener clientes:', clientes);
    
    if (clientes.data && Array.isArray(clientes.data) && clientes.data.length > 0) {
      const primerCliente = clientes.data[0];
      const clienteId = extractId(primerCliente);
      
      if (clienteId) {
        console.log('Usando primer cliente con ID:', clienteId);
        return clienteId;
      }
    }
    
    throw new Error('No hay clientes disponibles');
  } catch (error) {
    console.error('Error al obtener cliente existente:', error);
    
    // Último recurso: crear un cliente directo sin vincular a usuario
    try {
      const timestamp = Date.now();
      const clienteDirecto = await axios.post(`${backend_url}/clientes`, {
        nombre: "Cliente",
        apellido: `Emergencia_${timestamp}`,
        telefono: "000000000",
        email: `emergencia_${timestamp}@ejemplo.com`
      });
      
      console.log('Respuesta de creación de cliente directo:', clienteDirecto);
      const idClienteDirecto = extractId(clienteDirecto.data);
      
      if (idClienteDirecto) {
        console.log('Cliente de emergencia creado con ID:', idClienteDirecto);
        return idClienteDirecto;
      }
    } catch (err) {
      console.error('Error en creación de cliente de emergencia:', err);
    }
    
    throw new Error('No se pudo obtener un ID de cliente válido');
  }
};

// Función para extraer mensajes de error más legibles de diferentes errores de axios
export const extractErrorMessage = (error: any): string => {
  if (!error) return 'Error desconocido';
  
  // Error de axios con respuesta del servidor
  if (error.response) {
    const { status, data } = error.response;
    
    // Si el servidor devolvió un mensaje
    if (data && typeof data === 'object') {
      if (data.message) {
        return Array.isArray(data.message) 
          ? data.message.join(', ') 
          : data.message;
      }
      if (data.error) return data.error;
    }
    
    // Mensaje basado en el código de estado
    return `Error ${status}: ${data ? JSON.stringify(data) : 'Sin datos adicionales'}`;
  }
  
  // Error de red
  if (error.request) {
    return 'Error de red: No se recibió respuesta del servidor';
  }
  
  // Error regular con mensaje
  if (error.message) {
    return error.message;
  }
  
  // Fallback
  return 'Error desconocido';
};

// Función simplificada para crear un domicilio con clienteId
export const postDomicilioWithClienteId = async (domicilio: {
  calle: string | null;
  numero: number;
  codigoPostal: string | null;
  localidad: string | null;
  numeroDpto?: number;
  pisoDpto?: number;
  clienteId: string;
}) => {
  console.log('Intentando crear domicilio con datos:', domicilio);
  
  if (!domicilio.clienteId) {
    throw new Error('Se requiere el ID del cliente para crear un domicilio');
  }
  
  // Crear los datos con el formato correcto según la API
  const domicilioData = {
    calle: domicilio.calle,
    numero: domicilio.numero,
    codigoPostal: domicilio.codigoPostal,
    localidad: domicilio.localidad,
    numeroDpto: domicilio.numeroDpto,
    pisoDpto: domicilio.pisoDpto
  };
  
  try {
    // Intento 1: con clienteId como query param
    console.log(`Intento 1: POST a ${backend_url}/domicilios/cliente?clienteId=${domicilio.clienteId}`);
    const response = await axios.post(
      `${backend_url}/domicilios/cliente?clienteId=${domicilio.clienteId}`,
      domicilioData
    );
    console.log('Respuesta de creación de domicilio (1):', response);
    return response;
  } catch (error) {
    console.error('Error en intento 1:', error);
    console.log('Mensaje de error 1:', extractErrorMessage(error));
    
    try {
      // Intento 2: con clienteId en el body
      console.log(`Intento 2: POST a ${backend_url}/domicilios/cliente con clienteId en el body`);
      const response = await axios.post(
        `${backend_url}/domicilios/cliente`,
        domicilio
      );
      console.log('Respuesta de creación de domicilio (2):', response);
      return response;
    } catch (err) {
      console.error('Error en intento 2:', err);
      console.log('Mensaje de error 2:', extractErrorMessage(err));
      
      try {
        // Intento 3: endpoint básico de domicilios
        console.log(`Intento 3: POST a ${backend_url}/domicilios`);
        const response = await axios.post(
          `${backend_url}/domicilios`,
          domicilio
        );
        console.log('Respuesta de creación de domicilio (3):', response);
        return response;
      } catch (err2) {
        console.error('Error en intento 3:', err2);
        console.log('Mensaje de error 3:', extractErrorMessage(err2));
        
        // Crear un error combinado con información de todos los intentos
        const errorMessage = `No se pudo crear el domicilio después de 3 intentos. Errores: 1) ${extractErrorMessage(error)}, 2) ${extractErrorMessage(err)}, 3) ${extractErrorMessage(err2)}`;
        throw new Error(errorMessage);
      }
    }
  }
};

// Función alternativa sin autenticación
export const getClienteId = async () => {
  try {
    return await crearClienteYObtenerID();
  } catch (error) {
    console.error('Error al obtener clienteId:', error);
    throw new Error('No se pudo obtener un ID de cliente válido');
  }
};

// Nueva función para crear el flujo completo: usuario -> domicilio -> cliente
export const crearUsuarioDomicilioCliente = async (datos: {
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  auth0Id?: string;
  fechaNacimiento?: string;
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
}) => {
  console.log('Iniciando creación completa de usuario+cliente+domicilio');
  
  try {
    // 1. Crear usuario
    let userId = null;
    
    if (datos.auth0Id) {
      // Si viene con auth0Id, es un usuario autenticado
      console.log('Creando usuario autenticado con auth0Id');
      const userResponse = await axios.post(
        `${backend_url}/v1/usuarios`,
        {
          auth0Id: datos.auth0Id,
          username: datos.email.split('@')[0],
          role: 'cliente'
        }
      );
      
      if (userResponse.data) {
        userId = userResponse.data.id || userResponse.data._id;
      }
    } else {
      // Si no tiene auth0Id, creamos un usuario local
      console.log('Creando usuario local sin auth0Id');
      const userResponse = await axios.post(
        `${backend_url}/v1/usuarios/local`,
        {
          email: datos.email,
          username: datos.email.split('@')[0],
          role: 'cliente'
        }
      );
      
      if (userResponse.data) {
        userId = userResponse.data.id || userResponse.data._id;
      }
    }
    
    if (!userId) {
      throw new Error('No se pudo crear el usuario. ID no recibido.');
    }
    
    console.log('Usuario creado con ID:', userId);
    
    // 2. Crear cliente
    const clienteData = {
      nombre: datos.nombre,
      apellido: datos.apellido,
      telefono: datos.telefono,
      email: datos.email,
      fechaNacimiento: datos.fechaNacimiento,
      usuarioId: userId
    };
    
    console.log('Creando cliente con datos:', clienteData);
    const clienteResponse = await axios.post(
      `${backend_url}/clientes?usuarioId=${userId}`,
      clienteData
    );
    
    if (!clienteResponse.data) {
      throw new Error('No se recibió respuesta al crear el cliente');
    }
    
    const clienteId = clienteResponse.data.id || clienteResponse.data._id;
    if (!clienteId) {
      throw new Error('No se pudo obtener el ID del cliente creado');
    }
    
    console.log('Cliente creado con ID:', clienteId);
    
    // 3. Crear domicilio
    const domicilioData = {
      calle: datos.calle,
      numero: datos.numero,
      codigoPostal: datos.codigoPostal,
      localidad: datos.localidad,
      numeroDpto: datos.numeroDpto,
      pisoDpto: datos.pisoDpto
    };
    
    console.log('Creando domicilio con datos:', domicilioData);
    const domicilioResponse = await axios.post(
      `${backend_url}/domicilios/cliente?clienteId=${clienteId}`,
      domicilioData
    );
    
    if (!domicilioResponse.data) {
      throw new Error('No se recibió respuesta al crear el domicilio');
    }
    
    const domicilioId = domicilioResponse.data.id || domicilioResponse.data._id;
    console.log('Domicilio creado con ID:', domicilioId);
    
    return {
      userId,
      clienteId,
      domicilioId,
      clienteResponse: clienteResponse.data,
      domicilioResponse: domicilioResponse.data
    };
  } catch (error: any) {
    console.error('Error en crearUsuarioDomicilioCliente:', error);
    if (error.response) {
      console.error('Datos de respuesta error:', error.response.data);
    }
    
    throw new Error(`Error al registrar usuario: ${error.message || 'Error desconocido'}`);
  }
};

// Función para verificar si un usuario tiene un cliente asociado
export const verificarClienteUsuario = async (auth0Id: string, token?: string) => {
  try {
    // Configurar headers si hay token
    const headers: any = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    // 1. Buscar usuario por auth0Id
    const usuarioResponse = await axios.get(`${backend_url}/v1/usuarios/auth0/${auth0Id}`, { headers });
    
    if (!usuarioResponse.data) {
      console.log('Usuario no encontrado por auth0Id');
      return { tieneCliente: false };
    }
    
    const usuario = usuarioResponse.data;
    const usuarioId = usuario.id || usuario._id;
    
    // 2. Buscar cliente asociado a este usuario
    const clienteResponse = await axios.get(`${backend_url}/clientes/usuario/${usuarioId}`, { headers });
    
    if (clienteResponse.data) {
      const cliente = clienteResponse.data;
      const clienteId = cliente.id || cliente._id;
      return { 
        tieneCliente: true,
        usuario,
        cliente,
        usuarioId,
        clienteId
      };
    }
    
    return { tieneCliente: false, usuario, usuarioId };
  } catch (error) {
    console.error('Error al verificar cliente de usuario:', error);
    return { tieneCliente: false, error };
  }
};

// Obtener los domicilios de un cliente
export const obtenerDomiciliosCliente = async (clienteId: string, token?: string) => {
  try {
    // Configurar headers si hay token
    const headers: any = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await axios.get(`${backend_url}/domicilios/cliente?clienteId=${clienteId}`, { headers });
    return response.data;
  } catch (error) {
    console.error('Error al obtener domicilios:', error);
    throw error;
  }
};

// Nueva función para crear un cliente con domicilioId y usuarioId como parámetros requeridos
export const crearClienteConDomicilio = async (clienteData: {
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  fechaNacimiento?: string;
  domicilioId: string;
  usuarioId: string;
}) => {
  try {
    console.log('Creando cliente con domicilioId y usuarioId:', clienteData);
    
    if (!clienteData.domicilioId) {
      throw new Error('El domicilioId es obligatorio para crear un cliente');
    }
    
    if (!clienteData.usuarioId) {
      throw new Error('El usuarioId es obligatorio para crear un cliente');
    }
    
    // Realizar la petición al endpoint de clientes incluyendo domicilioId y usuarioId
    const response = await axios.post(
      `${backend_url}/clientes`,
      clienteData
    );
    
    console.log('Cliente creado exitosamente:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('Error al crear cliente con domicilioId:', error);
    if (error.response) {
      console.error('Datos de respuesta error:', error.response.data);
    }
    
    throw new Error(`Error al crear cliente: ${error.message || 'Error desconocido'}`);
  }
};

/**
 * Función refactorizada para el registro completo de usuario, cliente y domicilio.
 * Sigue un flujo secuencial simple y directo.
 */
export const registroCompletoRefactorizado = async (datos: {
  // Datos de usuario
  email: string;
  username?: string;
  auth0Id?: string;
  
  // Datos de cliente
  nombre: string;
  apellido: string;
  telefono: string;
  fechaNacimiento?: string | Date;
  
  // Datos de domicilio
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
}) => {
  try {
    console.log('Iniciando proceso de registro refactorizado');
    
    // PASO 1: Crear usuario
    console.log('PASO 1: Crear usuario');
    const datosUsuario = {
      auth0Id: datos.auth0Id,
      username: datos.username || datos.email.split('@')[0],
      role: 'cliente',
      email: datos.email
    };
    
    const usuarioResponse = await axios.post(`${backend_url}/v1/usuarios`, datosUsuario);
    console.log('Respuesta creación usuario:', usuarioResponse.data);
    
    if (!usuarioResponse.data) {
      throw new Error('No se pudo crear el usuario: respuesta vacía');
    }
    
    const usuarioId = usuarioResponse.data.id || usuarioResponse.data._id;
    if (!usuarioId) {
      throw new Error('No se recibió ID del usuario creado');
    }
    console.log('Usuario creado con ID:', usuarioId);
    
    // PASO 2: Crear cliente
    console.log('PASO 2: Crear cliente');
    const datosCliente = {
      nombre: datos.nombre,
      apellido: datos.apellido,
      telefono: datos.telefono,
      email: datos.email,
      fechaNacimiento: datos.fechaNacimiento,
      usuarioId: usuarioId // Asignar el ID del usuario al cliente
    };
    
    const clienteResponse = await axios.post(`${backend_url}/clientes`, datosCliente);
    console.log('Respuesta creación cliente:', clienteResponse.data);
    
    if (!clienteResponse.data) {
      throw new Error('No se pudo crear el cliente: respuesta vacía');
    }
    
    const clienteId = clienteResponse.data.id || clienteResponse.data._id;
    if (!clienteId) {
      throw new Error('No se recibió ID del cliente creado');
    }
    console.log('Cliente creado con ID:', clienteId);
    
    // PASO 3: Crear domicilio
    console.log('PASO 3: Crear domicilio');
    const datosDomicilio = {
      calle: datos.calle,
      numero: datos.numero,
      codigoPostal: datos.codigoPostal,
      localidad: datos.localidad,
      numeroDpto: datos.numeroDpto,
      pisoDpto: datos.pisoDpto
    };
    
    const domicilioResponse = await axios.post(
      `${backend_url}/domicilios/cliente?clienteId=${clienteId}`,
      datosDomicilio
    );
    console.log('Respuesta creación domicilio:', domicilioResponse.data);
    
    if (!domicilioResponse.data) {
      throw new Error('No se pudo crear el domicilio: respuesta vacía');
    }
    
    const domicilioId = domicilioResponse.data.id || domicilioResponse.data._id;
    if (!domicilioId) {
      throw new Error('No se recibió ID del domicilio creado');
    }
    console.log('Domicilio creado con ID:', domicilioId);
    
    return {
      usuario: usuarioResponse.data,
      cliente: clienteResponse.data,
      domicilio: domicilioResponse.data,
      ids: {
        usuarioId,
        clienteId,
        domicilioId
      }
    };
  } catch (error: any) {
    console.error('Error en proceso de registro:', error);
    if (error.response) {
      console.error('Detalles del error:', {
        status: error.response.status,
        data: error.response.data
      });
    }
    throw new Error(`Error en registro: ${error.message || 'Error desconocido'}`);
  }
};
