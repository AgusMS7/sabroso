/**
 * Utilidades para promociones
 */

export interface TiempoRestante {
  dias: number;
  horas: number;
  minutos: number;
  esUrgente: boolean; // Menos de 24 horas
  esMuyUrgente: boolean; // Menos de 2 horas
  haExpirado: boolean;
  textoCompleto: string;
  textoCorto: string;
}

/**
 * Calcula el tiempo restante de una promoción
 */
export const calcularTiempoRestante = (
  fechaHasta: string,
  horaHasta?: string
): TiempoRestante => {
  const ahora = new Date();
  
  // Construir fecha límite
  let fechaLimite: Date;
  if (horaHasta) {
    fechaLimite = new Date(`${fechaHasta}T${horaHasta}`);
  } else {
    fechaLimite = new Date(fechaHasta);
    fechaLimite.setHours(23, 59, 59, 999); // Final del día
  }

  const diferencia = fechaLimite.getTime() - ahora.getTime();
  const haExpirado = diferencia <= 0;

  if (haExpirado) {
    return {
      dias: 0,
      horas: 0,
      minutos: 0,
      esUrgente: false,
      esMuyUrgente: false,
      haExpirado: true,
      textoCompleto: 'Promoción expirada',
      textoCorto: 'Expirada'
    };
  }

  const totalMinutos = Math.floor(diferencia / (1000 * 60));
  const totalHoras = Math.floor(diferencia / (1000 * 60 * 60));
  const dias = Math.floor(diferencia / (1000 * 60 * 60 * 24));
  const horas = Math.floor((diferencia % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutos = Math.floor((diferencia % (1000 * 60 * 60)) / (1000 * 60));

  const esUrgente = totalHoras < 24;
  const esMuyUrgente = totalHoras < 2;

  // Generar texto
  let textoCompleto = '';
  let textoCorto = '';

  if (dias > 0) {
    textoCompleto = dias === 1 ? '1 día' : `${dias} días`;
    if (horas > 0) {
      textoCompleto += ` y ${horas}h`;
    }
    textoCorto = `${dias}d`;
  } else if (horas > 0) {
    textoCompleto = horas === 1 ? '1 hora' : `${horas} horas`;
    if (minutos > 0 && horas < 6) {
      textoCompleto += ` y ${minutos}min`;
    }
    textoCorto = `${horas}h`;
  } else {
    textoCompleto = minutos === 1 ? '1 minuto' : `${minutos} minutos`;
    textoCorto = `${minutos}min`;
  }

  return {
    dias,
    horas,
    minutos,
    esUrgente,
    esMuyUrgente,
    haExpirado,
    textoCompleto,
    textoCorto
  };
};

/**
 * Obtiene el color apropiado para el tiempo restante
 */
export const getColorTiempoRestante = (tiempoRestante: TiempoRestante): string => {
  if (tiempoRestante.haExpirado) {
    return 'text-red-400';
  }
  if (tiempoRestante.esMuyUrgente) {
    return 'text-red-400';
  }
  if (tiempoRestante.esUrgente) {
    return 'text-yellow-400';
  }
  return 'text-green-400';
};

/**
 * Obtiene el color de fondo para el badge de tiempo restante
 */
export const getBgColorTiempoRestante = (tiempoRestante: TiempoRestante): string => {
  if (tiempoRestante.haExpirado) {
    return 'bg-red-500/20 border-red-500/30';
  }
  if (tiempoRestante.esMuyUrgente) {
    return 'bg-red-500/20 border-red-500/30';
  }
  if (tiempoRestante.esUrgente) {
    return 'bg-yellow-500/20 border-yellow-500/30';
  }
  return 'bg-green-500/20 border-green-500/30';
};

/**
 * Verifica si una promoción está vigente en fecha y hora
 */
export const esPromocionVigente = (
  fechaDesde: string,
  fechaHasta: string,
  horaDesde?: string,
  horaHasta?: string
): boolean => {
  const ahora = new Date();

  // Construir fechas límite
  let fechaInicio: Date;
  if (horaDesde) {
    fechaInicio = new Date(`${fechaDesde}T${horaDesde}`);
  } else {
    fechaInicio = new Date(fechaDesde);
    fechaInicio.setHours(0, 0, 0, 0);
  }

  let fechaFin: Date;
  if (horaHasta) {
    fechaFin = new Date(`${fechaHasta}T${horaHasta}`);
  } else {
    fechaFin = new Date(fechaHasta);
    fechaFin.setHours(23, 59, 59, 999);
  }

  // TEMPORAL: En desarrollo, permitir promociones con fechas futuras cercanas (dentro de 2 años)
  const isDevelopment = import.meta.env.DEV;
  if (isDevelopment) {
    const dosAñosEnFuturo = new Date();
    dosAñosEnFuturo.setFullYear(dosAñosEnFuturo.getFullYear() + 2);

    // Si la fecha de inicio está en el futuro pero dentro de 2 años, considerarla válida en desarrollo
    if (fechaInicio > ahora && fechaInicio <= dosAñosEnFuturo) {
      console.log('🛠️ [DEV MODE] Promoción con fecha futura considerada válida:', {
        fechaDesde,
        fechaHasta,
        fechaInicioCalculada: fechaInicio.toISOString(),
        fechaFinCalculada: fechaFin.toISOString(),
        fechaActual: ahora.toISOString()
      });
      // En desarrollo, considerar válida si no ha expirado
      return ahora <= fechaFin;
    }
  }

  return ahora >= fechaInicio && ahora <= fechaFin;
};
