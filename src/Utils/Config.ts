// Configuración de la API y otras variables globales

// Obtener URL base de la API desde variables de entorno o usar el valor predeterminado
export const API_URL = import.meta.env.VITE_API_SERVER_URL || 'http://localhost:3000/api';

// Otras configuraciones que podrías necesitar
export const DEFAULT_TIMEOUT = 30000; // 30 segundos
export const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
};
