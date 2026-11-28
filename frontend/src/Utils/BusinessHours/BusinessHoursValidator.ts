/**
 * Servicio de validación de horarios de negocio para El Buen Sabor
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
  private static readonly BUSINESS_HOURS: BusinessHours[] = [
    // Lunes a Viernes: 20:00 a 00:00
    { dayOfWeek: 1, openTime: '20:00', closeTime: '23:59' }, // Lunes
    { dayOfWeek: 2, openTime: '20:00', closeTime: '23:59' }, // Martes
    { dayOfWeek: 3, openTime: '20:00', closeTime: '23:59' }, // Miércoles
    { dayOfWeek: 4, openTime: '20:00', closeTime: '23:59' }, // Jueves
    { dayOfWeek: 5, openTime: '20:00', closeTime: '23:59' }, // Viernes
    
    // Sábados y Domingos: 11:00 a 15:00 y 20:00 a 00:00
    { dayOfWeek: 6, openTime: '11:00', closeTime: '15:00' }, // Sábado mañana
    { dayOfWeek: 6, openTime: '20:00', closeTime: '23:59' }, // Sábado noche
    { dayOfWeek: 0, openTime: '11:00', closeTime: '15:00' }, // Domingo mañana
    { dayOfWeek: 0, openTime: '20:00', closeTime: '23:59' }, // Domingo noche
  ];

  /**
   * Valida si el negocio está abierto en el momento actual
   * ⚠️ COMENTADO TEMPORALMENTE - FUNCIONAMIENTO 24 HORAS
   */
  public static isBusinessOpen(checkTime?: Date): BusinessHoursValidationResult {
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
  public static canPlaceOrder(checkTime?: Date): BusinessHoursValidationResult {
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
  private static getNextOpenTime(fromTime: Date): string {
    const daysOfWeek = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    let checkDate = new Date(fromTime);
    
    // Verificar hasta 7 días adelante
    for (let i = 0; i < 7; i++) {
      const dayOfWeek = checkDate.getDay();
      const todayHours = this.BUSINESS_HOURS.filter(h => h.dayOfWeek === dayOfWeek);
      
      for (const hours of todayHours) {
        const openDateTime = this.createDateTime(checkDate, hours.openTime);
        
        if (openDateTime > fromTime) {
          return `${daysOfWeek[dayOfWeek]} a las ${hours.openTime}`;
        }
      }
      
      // Avanzar al siguiente día
      checkDate.setDate(checkDate.getDate() + 1);
      checkDate.setHours(0, 0, 0, 0);
    }

    return 'Consultar horarios de atención';
  }

  /**
   * Verifica si una hora está dentro de un rango
   */
  private static isTimeInRange(time: string, start: string, end: string): boolean {
    const timeMinutes = this.timeToMinutes(time);
    const startMinutes = this.timeToMinutes(start);
    const endMinutes = this.timeToMinutes(end);

    // Manejar casos donde el cierre es después de medianoche
    if (endMinutes < startMinutes) {
      return timeMinutes >= startMinutes || timeMinutes <= endMinutes;
    }

    return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
  }

  /**
   * Convierte tiempo HH:mm a minutos desde medianoche
   */
  private static timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Formatea una fecha a string HH:mm
   */
  private static formatTime(date: Date): string {
    return date.toTimeString().substring(0, 5);
  }

  /**
   * Crea un objeto Date con fecha y hora específica
   */
  private static createDateTime(date: Date, time: string): Date {
    const [hours, minutes] = time.split(':').map(Number);
    const newDate = new Date(date);
    newDate.setHours(hours, minutes, 0, 0);
    return newDate;
  }

  /**
   * Obtiene el nombre del período (mañana/noche)
   */
  private static getPeriodName(hours: BusinessHours): string {
    const openHour = parseInt(hours.openTime.split(':')[0]);
    
    if (openHour < 16) {
      return 'horario de almuerzo';
    } else {
      return 'horario de cena';
    }
  }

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