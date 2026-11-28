/**
 * Utilidades para el manejo y formateo de fechas en la aplicación
 */

/**
 * Formatea una fecha como una cadena legible
 * @param fecha - Fecha en formato string o null
 * @param opciones - Opciones de formato (por defecto incluye fecha y hora)
 * @returns Fecha formateada o '-' si no hay fecha
 */
export const formatearFecha = (
  fecha: string | null,
  opciones: Intl.DateTimeFormatOptions | null = null
): string => {
  if (!fecha) return '-';

  // Si la fecha es un string vacío o tiene formato inválido
  if (fecha === '' || fecha === 'null' || fecha === 'undefined') {
    return '-';
  }

  try {
    // Opciones por defecto para mostrar fecha y hora
    const opcionesDefault: Intl.DateTimeFormatOptions = opciones || {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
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
  if (fecha === '' || fecha === 'null' || fecha === 'undefined') {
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
      minute: '2-digit',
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
  if (fecha === '' || fecha === 'null' || fecha === 'undefined') {
    return '-';
  }

  try {
    // Si ya está en formato YYYY-MM-DD, parsearlo directamente
    const yyyymmddPattern = /^\d{4}-\d{2}-\d{2}$/;
    if (yyyymmddPattern.test(fecha)) {
      const [year, month, day] = fecha.split('-').map(Number);
      const dateObj = new Date(year, month - 1, day);
      if (!isNaN(dateObj.getTime())) {
        return dateObj.toLocaleDateString('es-AR', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        });
      }
    }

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
      return fecha;
    }

    return dateObj.toLocaleDateString('es-AR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch (error) {
    console.error('Error al formatear solo fecha:', error, fecha);
    return '-';
  }
};

/**
 * Formatea un objeto Date o un string de fecha al formato YYYY-MM-DD para inputs HTML de tipo date.
 * @param fecha - La fecha a formatear (Date, string, o null/undefined).
 * @returns String de fecha en formato YYYY-MM-DD o string vacío si la fecha es inválida o nula.
 */
export const formatDateToInputTypeDate = (fecha: Date | string | null | undefined): string => {
  if (!fecha) return '';

  // Si ya está en formato YYYY-MM-DD (formato del backend), devolverlo directamente
  if (typeof fecha === 'string') {
    const yyyymmddPattern = /^\d{4}-\d{2}-\d{2}$/;
    if (yyyymmddPattern.test(fecha)) {
      return fecha;
    }

    // Si está en formato ISO (YYYY-MM-DDTHH:mm:ss.sssZ), extraer solo la fecha
    const isoPattern = /^(\d{4}-\d{2}-\d{2})T/;
    const isoMatch = fecha.match(isoPattern);
    if (isoMatch) {
      return isoMatch[1];
    }

    // Si está en formato con timestamp (YYYY-MM-DD HH:mm:ss), extraer solo la fecha
    const timestampPattern = /^(\d{4}-\d{2}-\d{2})\s/;
    const timestampMatch = fecha.match(timestampPattern);
    if (timestampMatch) {
      return timestampMatch[1];
    }
  }

  let dateObj: Date;
  if (typeof fecha === 'string') {
    // Intentar normalizar formatos comunes antes de crear el objeto Date
    let normalizedDateStr = fecha;

    // Ejemplo: convertir DD/MM/YYYY a YYYY-MM-DD para el constructor de Date
    const ddmmyyyyMatch = fecha.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (ddmmyyyyMatch) {
      normalizedDateStr = `${ddmmyyyyMatch[3]}-${ddmmyyyyMatch[2].padStart(
        2,
        '0'
      )}-${ddmmyyyyMatch[1].padStart(2, '0')}`;
    }

    // Para formato SQL (YYYY-MM-DD HH:MM:SS) - añadir 'T' para hacer válido ISO
    if (fecha.includes(' ') && fecha.includes('-') && fecha.includes(':')) {
      normalizedDateStr = fecha.replace(' ', 'T');
    }

    dateObj = new Date(normalizedDateStr);
  } else {
    dateObj = fecha; // Asumimos que es un objeto Date
  }

  // Verificar si la fecha es válida después de la conversión
  if (isNaN(dateObj.getTime())) {
    console.warn(
      'Advertencia: Fecha inválida proporcionada a formatDateToInputTypeDate después de la normalización:',
      fecha
    );
    // Si la fecha original era un string y falló la normalización/parsing, intentar un último parseo directo
    if (typeof fecha === 'string') {
      const directParseDate = new Date(fecha);
      if (!isNaN(directParseDate.getTime())) {
        dateObj = directParseDate;
      } else {
        return ''; // Retornar string vacío para input inválido
      }
    } else {
      return ''; // Si no es string y es inválida, retornar vacío.
    }
  }

  const year = dateObj.getFullYear();
  const month = ('0' + (dateObj.getMonth() + 1)).slice(-2); // Meses son 0-indexados
  const day = ('0' + dateObj.getDate()).slice(-2);

  return `${year}-${month}-${day}`;
};

/**
 * Convierte una fecha del input HTML (YYYY-MM-DD) al formato que espera el backend
 * Asegura que la fecha se envíe en el timezone correcto
 * @param fechaInput - Fecha en formato YYYY-MM-DD del input HTML
 * @returns Fecha en formato ISO para el backend
 */
export const formatDateForBackend = (fechaInput: string): string => {
  if (!fechaInput) return '';

  // Si ya está en formato YYYY-MM-DD, validar y devolver directamente
  const yyyymmddPattern = /^\d{4}-\d{2}-\d{2}$/;
  if (yyyymmddPattern.test(fechaInput)) {
    return fechaInput;
  }

  try {
    // Validar que la entrada es del formato esperado
    if (!fechaInput.includes('-') || fechaInput.split('-').length !== 3) {
      return fechaInput; // Devolver tal como está si no es el formato esperado
    }

    // Crear la fecha usando el timezone local para evitar problemas de offset
    const [year, month, day] = fechaInput.split('-').map(Number);

    // Validar los valores
    if (
      isNaN(year) ||
      isNaN(month) ||
      isNaN(day) ||
      year < 1000 ||
      year > 9999 ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > 31
    ) {
      return fechaInput;
    }

    const date = new Date(year, month - 1, day, 12, 0, 0); // Usar mediodía para evitar problemas de timezone

    // Verificar que la fecha es válida
    if (isNaN(date.getTime())) {
      return fechaInput;
    }

    // Convertir a formato ISO para el backend (YYYY-MM-DD)
    const isoString = date.toISOString();
    const result = isoString.split('T')[0]; // Solo la fecha, sin hora

    return result;
  } catch (error) {
    console.error('❌ formatDateForBackend - Error:', error, fechaInput);
    return fechaInput; // Retornar el valor original si hay error
  }
};

/**
 * Formatea una hora simple (HH:MM:SS o HH:MM) a formato legible
 * @param hora - Hora en formato string (ej: "10:30:00" o "10:30")
 * @returns Hora formateada o la hora original si ya está en formato correcto
 */
export const formatearHoraSimple = (hora: string | null): string => {
  if (!hora) return '-';

  // Si la hora es un string vacío o tiene formato inválido
  if (hora === '' || hora === 'null' || hora === 'undefined') {
    return '-';
  }

  try {
    // Si ya es una hora simple (HH:MM o HH:MM:SS), formatearlo
    const horaRegex = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
    const match = hora.match(horaRegex);

    if (match) {
      const [, horas, minutos] = match;
      const horasNum = parseInt(horas);
      const minutosNum = parseInt(minutos);

      // Validar que las horas y minutos sean válidos
      if (horasNum >= 0 && horasNum <= 23 && minutosNum >= 0 && minutosNum <= 59) {
        const horasFormatted = horasNum.toString().padStart(2, '0');
        const minutosFormatted = minutosNum.toString().padStart(2, '0');
        return `${horasFormatted}:${minutosFormatted}`;
      }
    }

    // Si no es una hora simple, usar la función formatearHora existente
    return formatearHora(hora);
  } catch (error) {
    console.error('Error al formatear hora simple:', error, hora);
    return hora; // Devolver el valor original si hay error
  }
};
