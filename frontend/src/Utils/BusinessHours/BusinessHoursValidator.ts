/**
 * Servicio de validación de horarios de negocio para Sabroso
 * 
 * Horarios según especificaciones:
 * - Lunes a viernes: 20:00 a 00:00
 * - Sábados y domingos: 11:00 a 15:00 y 20:00 a 00:00
 */

export interface BusinessHours {
  dayOfWeek: number; // 0 = domingo, 1 = lunes, etc.
  openTime: string;  // formato HH:mm
  closeTime: string; // formato HH:mm
}

export interface BusinessHoursValidationResult {
  isOpen: boolean;
  message: string;
  nextOpenTime?: string;
  currentPeriod?: string;
}

export class BusinessHoursValidator {
  // Definición de horarios según requerimientos
  
  /**
   * Valida si el negocio está abierto en el momento actual
   * ⚠️ COMENTADO TEMPORALMENTE - FUNCIONAMIENTO 24 HORAS
   */
  public static isBusinessOpen(_checkTime?: Date): BusinessHoursValidationResult {
    // ⚠️ VALIDACIÓN DE HORARIOS COMENTADA - FUNCIONAMIENTO 24 HORAS
    // DESCOMENTAR LAS LÍNEAS SIGUIENTES PARA ACTIVAR VALIDACIÓN DE HORARIOS
    
    /*
    const now = checkTime || new Date();
    const dayOfWeek = now.getDay();
    const currentTime = this.formatTime(now);

    // Buscar horarios para el día actual
    const todayHours = this.BUSINESS_HOURS.filter(h => h.dayOfWeek === dayOfWeek);

    if (todayHours.length === 0) {
      return {
        isOpen: false,
        message: 'El negocio no atiende hoy',
        nextOpenTime: this.getNextOpenTime(now)
      };
    }

    // Verificar si está dentro de algún horario de atención
    for (const hours of todayHours) {
      if (this.isTimeInRange(currentTime, hours.openTime, hours.closeTime)) {
        const period = this.getPeriodName(hours);
        return {
          isOpen: true,
          message: `El negocio está abierto (${period})`,
          currentPeriod: period
        };
      }
    }

    return {
      isOpen: false,
      message: 'El negocio está cerrado en este momento',
      nextOpenTime: this.getNextOpenTime(now)
    };
    */

    // 🕐 MODO 24 HORAS ACTIVADO
    return {
      isOpen: true,
      message: 'El negocio está abierto (funcionamiento 24 horas)',
      currentPeriod: 'servicio 24 horas'
    };
  }

  /**
   * Valida si se puede realizar un pedido en el momento actual
   * ⚠️ COMENTADO TEMPORALMENTE - FUNCIONAMIENTO 24 HORAS
   */
  public static canPlaceOrder(_checkTime?: Date): BusinessHoursValidationResult {
    // ⚠️ VALIDACIÓN DE HORARIOS COMENTADA - FUNCIONAMIENTO 24 HORAS
    // DESCOMENTAR LAS LÍNEAS SIGUIENTES PARA ACTIVAR VALIDACIÓN DE HORARIOS
    
    /*
    const validation = this.isBusinessOpen(checkTime);
    
    if (!validation.isOpen) {
      return {
        ...validation,
        message: `No se pueden realizar pedidos en este momento. ${validation.message}`
      };
    }

    return {
      ...validation,
      message: `Pedidos disponibles - ${validation.message}`
    };
    */

    // 🕐 MODO 24 HORAS ACTIVADO - PEDIDOS SIEMPRE DISPONIBLES
    return {
      isOpen: true,
      message: 'Pedidos disponibles - El negocio está abierto (funcionamiento 24 horas)',
      currentPeriod: 'servicio 24 horas'
    };
  }

  /**
   * Obtiene todos los horarios de atención formateados
   * ⚠️ COMENTADO TEMPORALMENTE - FUNCIONAMIENTO 24 HORAS
   */
  public static getBusinessSchedule(): string[] {
    // ⚠️ HORARIOS ORIGINALES COMENTADOS - FUNCIONAMIENTO 24 HORAS
    // DESCOMENTAR LAS LÍNEAS SIGUIENTES PARA MOSTRAR HORARIOS ORIGINALES
    /*
    return [
      'Lunes a Viernes: 20:00 - 00:00',
      'Sábados y Domingos: 11:00 - 15:00 y 20:00 - 00:00'
    ];
    */

    // 🕐 MODO 24 HORAS ACTIVADO
    return [
      'Funcionamiento las 24 horas, todos los días'
    ];
  }

  /**
   * Obtiene el próximo horario de apertura
   */
  
  /**
   * Verifica si una hora está dentro de un rango
   */
  
  /**
   * Convierte tiempo HH:mm a minutos desde medianoche
   */
  
  /**
   * Formatea una fecha a string HH:mm
   */
  
  /**
   * Crea un objeto Date con fecha y hora específica
   */
  
  /**
   * Obtiene el nombre del período (mañana/noche)
   */
  
  /**
   * Obtiene información detallada del estado del negocio
   */
  public static getDetailedStatus(checkTime?: Date): {
    isOpen: boolean;
    message: string;
    schedule: string[];
    nextOpenTime?: string;
    currentPeriod?: string;
  } {
    const validation = this.isBusinessOpen(checkTime);
    
    return {
      ...validation,
      schedule: this.getBusinessSchedule()
    };
  }
} 