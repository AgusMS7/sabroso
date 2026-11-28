/**
 * Inicializa la configuración del modo desarrollo
 * Asegura que el modo dev esté desactivado por defecto
 */
export const initializeDevMode = () => {
  // Solo en entorno de desarrollo
  if (!import.meta.env.DEV) {
    return;
  }

  // Verificar si ya existe una configuración válida
  const existingConfig = localStorage.getItem('sabroso_dev_mode_active');
  
  // Si no existe configuración o es inválida, establecer como desactivado
  if (!existingConfig || (existingConfig !== 'true' && existingConfig !== 'false')) {
    localStorage.setItem('sabroso_dev_mode_active', 'false');
  }

  // Limpiar configuraciones antiguas/inconsistentes
  const oldConfig = localStorage.getItem('sabroso_dev_mode');
  if (oldConfig) {
    localStorage.removeItem('sabroso_dev_mode');
  }
};
