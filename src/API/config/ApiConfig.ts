/**
 * Configuración centralizada de la API
 * Todas las URLs y configuraciones de la API deben usar esta configuración
 */

// Configuración base de la API
export const API_CONFIG = {
  // URL base de la API desde variables de entorno
  BASE_URL: import.meta.env.VITE_API_SERVER_URL || 'http://localhost:3001/api',

  // Timeout por defecto para requests
  DEFAULT_TIMEOUT: 30000,

  // Headers por defecto
  DEFAULT_HEADERS: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },

  // URLs del frontend y backend
  FRONTEND_URL: import.meta.env.VITE_FRONTEND_URL || 'http://localhost:5173',

  // Configuración de Auth0
  AUTH0: {
    DOMAIN: import.meta.env.VITE_AUTH0_DOMAIN,
    CLIENT_ID: import.meta.env.VITE_AUTH0_CLIENT_ID,
    CALLBACK_URL: import.meta.env.VITE_AUTH0_CALLBACK_URL,
    AUDIENCE: import.meta.env.VITE_AUTH0_AUDIENCE,
  },

  // Configuración de MercadoPago
  MERCADOPAGO: {
    PUBLIC_KEY: import.meta.env.VITE_MP_PUBLIC_KEY || import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY,
  },
} as const;

/**
 * Construir URL completa para un endpoint de la API
 * @param endpoint - El endpoint sin la URL base (ej: 'pedidos', 'clientes/123')
 * @returns URL completa (ej: 'http://localhost:3000/api/pedidos')
 */
export const buildApiUrl = (endpoint: string): string => {
  // Limpiar el endpoint de barras iniciales y finales
  const cleanEndpoint = endpoint.replace(/^\/+|\/+$/g, '');

  // Asegurar que la URL base termine correctamente
  const baseUrl = API_CONFIG.BASE_URL.replace(/\/+$/, '');

  return `${baseUrl}/${cleanEndpoint}`;
};

/**
 * Validar que todas las variables de entorno necesarias estén configuradas
 * @returns Array de errores de configuración
 */
export const validateApiConfig = (): string[] => {
  const errors: string[] = [];

  if (!API_CONFIG.BASE_URL) {
    errors.push('VITE_API_SERVER_URL no está configurado');
  }

  if (!API_CONFIG.AUTH0.DOMAIN) {
    errors.push('VITE_AUTH0_DOMAIN no está configurado');
  }

  if (!API_CONFIG.AUTH0.CLIENT_ID) {
    errors.push('VITE_AUTH0_CLIENT_ID no está configurado');
  }

  if (!API_CONFIG.AUTH0.AUDIENCE) {
    errors.push('VITE_AUTH0_AUDIENCE no está configurado');
  }

  return errors;
};

/**
 * Health check de la configuración
 * Muestra warnings en la consola si hay problemas de configuración
 */
export const checkApiConfig = (): void => {
  const errors = validateApiConfig();

  if (errors.length > 0) {
    console.warn('[API Config] Errores de configuración encontrados:', errors);
  } else {
    console.log('[API Config] Configuración validada correctamente');
  }

  console.log('[API Config] Configuración actual:', {
    baseUrl: API_CONFIG.BASE_URL,
    frontendUrl: API_CONFIG.FRONTEND_URL,
    auth0Domain: API_CONFIG.AUTH0.DOMAIN,
    hasMercadoPagoKey: !!API_CONFIG.MERCADOPAGO.PUBLIC_KEY,
  });
};

// Exportar configuraciones específicas para compatibilidad con código existente
export const backend_url = API_CONFIG.BASE_URL;
export const frontend_url = API_CONFIG.FRONTEND_URL;

// Ejecutar check de configuración en desarrollo
if (import.meta.env.DEV) {
  checkApiConfig();
}
