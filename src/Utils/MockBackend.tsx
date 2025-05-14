import { v4 as uuidv4 } from 'uuid';

// Almacenamiento en memoria para simular una base de datos
const db = {
  usuarios: [] as any[],
  clientes: [] as any[],
  domicilios: [] as any[]
};

// Función para simular endpoint de creación de usuario
export const mockCreateUsuario = (userData: any) => {
  const id = uuidv4();
  const nuevoUsuario = {
    id,
    ...userData,
    createdAt: new Date().toISOString()
  };
  
  db.usuarios.push(nuevoUsuario);
  console.log('[Mock Backend] Usuario creado:', nuevoUsuario);
  
  return Promise.resolve({ data: nuevoUsuario });
};

// Función para simular endpoint de creación de cliente
export const mockCreateCliente = (clienteData: any, usuarioId?: string) => {
  const id = uuidv4();
  const nuevoCliente = {
    id,
    ...clienteData,
    usuarioId,
    createdAt: new Date().toISOString()
  };
  
  db.clientes.push(nuevoCliente);
  console.log('[Mock Backend] Cliente creado:', nuevoCliente);
  
  return Promise.resolve({ data: nuevoCliente });
};

// Función para simular endpoint de creación de domicilio
export const mockCreateDomicilio = (domicilioData: any) => {
  const id = uuidv4();
  const nuevoDomicilio = {
    id,
    ...domicilioData,
    createdAt: new Date().toISOString()
  };
  
  db.domicilios.push(nuevoDomicilio);
  console.log('[Mock Backend] Domicilio creado:', nuevoDomicilio);
  
  return Promise.resolve({ data: nuevoDomicilio });
};

// Función para obtener clientes
export const mockGetClientes = () => {
  console.log('[Mock Backend] Obteniendo clientes:', db.clientes);
  return Promise.resolve({ data: db.clientes });
};

// Función para obtener domicilios por cliente
export const mockGetDomiciliosByCliente = (clienteId: string) => {
  const domiciliosCliente = db.domicilios.filter(d => d.clienteId === clienteId);
  console.log(`[Mock Backend] Domicilios del cliente ${clienteId}:`, domiciliosCliente);
  return Promise.resolve({ data: domiciliosCliente });
};

// Función para inicializar el mock backend con datos iniciales
export const initMockBackend = () => {
  // Usuario inicial
  const usuarioId = uuidv4();
  const usuario = {
    id: usuarioId,
    username: 'usuario_test',
    role: 'cliente',
    email: 'test@ejemplo.com',
    createdAt: new Date().toISOString()
  };
  db.usuarios.push(usuario);
  
  // Cliente inicial
  const clienteId = uuidv4();
  const cliente = {
    id: clienteId,
    nombre: 'Cliente',
    apellido: 'Test',
    telefono: '123456789',
    email: 'cliente@ejemplo.com',
    usuarioId,
    createdAt: new Date().toISOString()
  };
  db.clientes.push(cliente);
  
  console.log('[Mock Backend] Inicializado con datos:', { db });
  
  return {
    usuarioId,
    clienteId
  };
};

// Configurar backends alternativos
export const configureMockAPI = (axios: any) => {
  const originalPost = axios.post;
  const originalGet = axios.get;
  
  // Interceptar solicitudes POST
  axios.post = async (url: string, data: any, config?: any) => {
    console.log(`[Mock API] POST a ${url}`, data, config);
    
    // Manejar diferentes endpoints
    if (url.includes('/v1/usuarios')) {
      return mockCreateUsuario(data);
    }
    
    if (url.includes('/clientes')) {
      // Extraer usuarioId del query param si existe
      let usuarioId;
      if (url.includes('?usuarioId=')) {
        usuarioId = url.split('?usuarioId=')[1];
      }
      return mockCreateCliente(data, usuarioId);
    }
    
    if (url.includes('/domicilios/cliente')) {
      // Extraer clienteId del query param si existe
      let clienteId;
      if (url.includes('?clienteId=')) {
        clienteId = url.split('?clienteId=')[1];
        
        // Asegurarse de que no hay otros parámetros después
        if (clienteId.includes('&')) {
          clienteId = clienteId.split('&')[0];
        }
        
        console.log(`[Mock API] Creando domicilio para cliente: ${clienteId}`);
        
        // Crear el domicilio con el clienteId del query param
        return mockCreateDomicilio({
          ...data,
          clienteId
        });
      }
      
      // Si no hay clienteId en el query param, usar el del body
      return mockCreateDomicilio(data);
    }
    
    if (url.includes('/domicilios')) {
      return mockCreateDomicilio(data);
    }
    
    // Pasar a la implementación original para otros endpoints
    return originalPost(url, data, config);
  };
  
  // Interceptar solicitudes GET
  axios.get = async (url: string, config?: any) => {
    console.log(`[Mock API] GET a ${url}`, config);
    
    if (url.includes('/clientes')) {
      return mockGetClientes();
    }
    
    if (url.includes('/domicilios/cliente')) {
      // Extraer clienteId del query param
      let clienteId;
      if (url.includes('?clienteId=')) {
        clienteId = url.split('?clienteId=')[1];
        
        // Asegurarse de que no hay otros parámetros después
        if (clienteId.includes('&')) {
          clienteId = clienteId.split('&')[0];
        }
      }
      
      if (clienteId) {
        return mockGetDomiciliosByCliente(clienteId);
      }
    }
    
    // Pasar a la implementación original para otros endpoints
    return originalGet(url, config);
  };
  
  return { db };
}; 