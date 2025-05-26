/**
 * Utilidades para el manejo y formateo de fechas en la aplicación
 */

/**
 * Formatea una fecha como una cadena legible
 * @param fecha - Fecha en formato string o null
 * @param opciones - Opciones de formato (por defecto incluye fecha y hora)
 * @returns Fecha formateada o '-' si no hay fecha
 */
export const formatearFecha = (fecha: string | null, opciones: Intl.DateTimeFormatOptions | null = null): string => {
  if (!fecha) return '-';
  
  // Si la fecha es un string vacío o tiene formato inválido
  if (fecha === "" || fecha === "null" || fecha === "undefined") {
    return '-';
  }
  
  try {
    // Opciones por defecto para mostrar fecha y hora
    const opcionesDefault: Intl.DateTimeFormatOptions = opciones || { 
      year: 'numeric',
      month: '2-digit', 
      day: '2-digit',
      hour: '2-digit', 
      minute: '2-digit'
    };
    
    // Normalizar la fecha para varios formatos posibles
    let fechaNormalizada = fecha;
    
    // Para formato SQL (YYYY-MM-DD HH:MM:SS)
    if (fecha.includes(' ') && fecha.includes('-') && fecha.includes(':')) {
      fechaNormalizada = fecha.replace(' ', 'T');
    }
    
    // Crear objeto Date (funciona con formato ISO y con nuestra fecha normalizada)
    const dateObj = new Date(fechaNormalizada);
    
    // Verificar si la fecha es válida
    if (isNaN(dateObj.getTime())) {
      console.warn('Advertencia: Fecha inválida después de conversión estándar:', fecha);
      
      // Intentar con formatos adicionales si la conversión normal falló
      if (!isNaN(Number(fecha))) {
        // Es un timestamp numérico
        const timestampDate = new Date(Number(fecha));
        if (!isNaN(timestampDate.getTime())) {
          return timestampDate.toLocaleString('es-AR', opcionesDefault);
        }
      }
      
      // Si todo falla, intentamos analizarlo como un formato personalizado
      const partes = fecha.split(/[- :T]/);
      if (partes.length >= 6) {
        // Asumimos formato YYYY-MM-DD HH:MM:SS
        const [year, month, day, hour, minute, second] = partes;
        const fechaManual = new Date(
          parseInt(year), 
          parseInt(month) - 1, // JS months are 0-based
          parseInt(day),
          parseInt(hour),
          parseInt(minute),
          parseInt(second)
        );
        
        if (!isNaN(fechaManual.getTime())) {
          return fechaManual.toLocaleString('es-AR', opcionesDefault);
        }
      }
      
      // Si ninguno funciona, devolvemos la fecha original
      return fecha;
    }
    
    // Formatear según las opciones si la fecha es válida
    return dateObj.toLocaleString('es-AR', opcionesDefault);
  } catch (error) {
    console.error('Error al formatear fecha:', error, fecha);
    return fecha; // Devolver el valor original si hay error
  }
};

/**
 * Formatea una fecha mostrando solo la hora
 * @param fecha - Fecha en formato string o null
 * @returns Hora formateada o '-' si no hay fecha
 */
export const formatearHora = (fecha: string | null): string => {
  if (!fecha) return '-';
  
  // Si la fecha es un string vacío o tiene formato inválido
  if (fecha === "" || fecha === "null" || fecha === "undefined") {
    return '-';
  }
  
  try {
    let fechaNormalizada = fecha;
    
    // Para formato SQL (YYYY-MM-DD HH:MM:SS)
    if (fecha.includes(' ') && fecha.includes('-') && fecha.includes(':')) {
      fechaNormalizada = fecha.replace(' ', 'T');
    }
    
    // Crear objeto Date
    const dateObj = new Date(fechaNormalizada);
    
    // Verificar si la fecha es válida
    if (isNaN(dateObj.getTime())) {
      console.warn('Advertencia: Fecha inválida al formatear hora:', fecha);
      return fecha;
    }
    
    return dateObj.toLocaleTimeString('es-AR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  } catch (error) {
    console.error('Error al formatear hora:', error, fecha);
    return '-';
  }
};

/**
 * Formatea una fecha mostrando solo la fecha (sin hora)
 * @param fecha - Fecha en formato string o null
 * @returns Fecha formateada o '-' si no hay fecha
 */
export const formatearSoloFecha = (fecha: string | null): string => {
  if (!fecha) return '-';
  
  // Si la fecha es un string vacío o tiene formato inválido
  if (fecha === "" || fecha === "null" || fecha === "undefined") {
    return '-';
  }
  
  try {
    let fechaNormalizada = fecha;
    
    // Para formato SQL (YYYY-MM-DD HH:MM:SS)
    if (fecha.includes(' ') && fecha.includes('-') && fecha.includes(':')) {
      fechaNormalizada = fecha.replace(' ', 'T');
    }
    
    // Crear objeto Date
    const dateObj = new Date(fechaNormalizada);
    
    // Verificar si la fecha es válida
    if (isNaN(dateObj.getTime())) {
      console.warn('Advertencia: Fecha inválida al formatear solo fecha:', fecha);
      
      // Intentar parsear manualmente si el formato es YYYY-MM-DD
      if (fecha.includes('-')) {
        const partes = fecha.split('-');
        if (partes.length >= 3) {
          const [year, month, day] = partes;
          const fechaManual = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
          if (!isNaN(fechaManual.getTime())) {
            return fechaManual.toLocaleDateString('es-AR', { 
              year: 'numeric',
              month: '2-digit', 
              day: '2-digit'
            });
          }
        }
      }
      
      return fecha;
    }
    
    return dateObj.toLocaleDateString('es-AR', { 
      year: 'numeric',
      month: '2-digit', 
      day: '2-digit'
    });
  } catch (error) {
    console.error('Error al formatear solo fecha:', error, fecha);
    return '-';
  }
};
