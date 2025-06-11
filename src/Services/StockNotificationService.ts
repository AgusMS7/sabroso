/**
 * Servicio de notificaciones de stock crítico
 * Gestiona alertas automáticas cuando los ingredientes están por debajo del umbral crítico
 */

import { IngredienteService } from '../API/Services/IngredienteService';
import { IngredienteDto } from '../API/Types/ingrediente.types';
import { notify } from '../components/Toast/ToastAlert';

export interface StockAlert {
  ingrediente: IngredienteDto;
  severity: 'warning' | 'critical' | 'emergency';
  message: string;
  percentage: number;
}

export interface StockNotificationConfig {
  warningThreshold: number;  // 50% del stock mínimo
  criticalThreshold: number; // 20% del stock mínimo
  emergencyThreshold: number; // 0% (sin stock)
  checkInterval: number; // intervalo en ms para verificar stock
}

export class StockNotificationService {
  private static instance: StockNotificationService;
  private ingredienteService: IngredienteService;
  private config: StockNotificationConfig;
  private intervalId: NodeJS.Timeout | null = null;
  private lastCheckedAlerts: Set<string> = new Set();

  // Configuración por defecto según requerimientos
  private static readonly DEFAULT_CONFIG: StockNotificationConfig = {
    warningThreshold: 0.5,  // 50%
    criticalThreshold: 0.2, // 20%
    emergencyThreshold: 0,  // 0%
    checkInterval: 5 * 60 * 1000 // 5 minutos
  };

  private constructor(config?: Partial<StockNotificationConfig>) {
    this.ingredienteService = IngredienteService.getInstance();
    this.config = { ...StockNotificationService.DEFAULT_CONFIG, ...config };
  }

  public static getInstance(config?: Partial<StockNotificationConfig>): StockNotificationService {
    if (!StockNotificationService.instance) {
      StockNotificationService.instance = new StockNotificationService(config);
    }
    return StockNotificationService.instance;
  }

  /**
   * Inicia el monitoreo automático de stock
   */
  public startMonitoring(): void {
    if (this.intervalId) {
      console.warn('El monitoreo de stock ya está activo');
      return;
    }

    console.log('🔍 Iniciando monitoreo automático de stock crítico');
    
    // Verificación inicial
    this.checkStockLevels();

    // Configurar verificaciones periódicas
    this.intervalId = setInterval(() => {
      this.checkStockLevels();
    }, this.config.checkInterval);
  }

  /**
   * Detiene el monitoreo automático
   */
  public stopMonitoring(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('⏹️ Monitoreo de stock detenido');
    }
  }

  /**
   * Verifica los niveles de stock y genera alertas
   */
  public async checkStockLevels(): Promise<StockAlert[]> {
    try {
      console.log('🔍 Verificando niveles de stock...');
      
      const ingredientes = await this.ingredienteService.getIngredientes();
      const alerts: StockAlert[] = [];

      for (const ingrediente of ingredientes) {
        const alert = this.evaluateStockLevel(ingrediente);
        if (alert) {
          alerts.push(alert);
        }
      }

      // Procesar alertas nuevas
      this.processAlerts(alerts);

      return alerts;
    } catch (error) {
      console.error('❌ Error al verificar niveles de stock:', error);
      return [];
    }
  }

  /**
   * Evalúa el nivel de stock de un ingrediente
   */
  private evaluateStockLevel(ingrediente: IngredienteDto): StockAlert | null {
    const stockActual = Number(ingrediente.stockActual);
    const stockMinimo = Number(ingrediente.stockMinimo);

    if (stockMinimo === 0) {
      return null; // No se puede evaluar sin stock mínimo definido
    }

    const percentage = stockActual / stockMinimo;

    // Determinar severidad
    let severity: 'warning' | 'critical' | 'emergency';
    let message: string;

    if (stockActual <= 0) {
      severity = 'emergency';
      message = `¡SIN STOCK! ${ingrediente.denominacion} - Stock agotado`;
    } else if (percentage <= this.config.criticalThreshold) {
      severity = 'critical';
      message = `¡STOCK CRÍTICO! ${ingrediente.denominacion} - ${stockActual} ${ingrediente.unidadMedida?.abreviatura || 'unidades'} restantes (${Math.round(percentage * 100)}% del mínimo)`;
    } else if (percentage <= this.config.warningThreshold) {
      severity = 'warning';
      message = `Stock bajo: ${ingrediente.denominacion} - ${stockActual} ${ingrediente.unidadMedida?.abreviatura || 'unidades'} restantes (${Math.round(percentage * 100)}% del mínimo)`;
    } else {
      return null; // Stock está en nivel normal
    }

    return {
      ingrediente,
      severity,
      message,
      percentage: Math.round(percentage * 100)
    };
  }

  /**
   * Procesa y muestra las alertas
   */
  private processAlerts(alerts: StockAlert[]): void {
    const newAlerts = alerts.filter(alert => {
      const alertId = `${alert.ingrediente.id}-${alert.severity}`;
      return !this.lastCheckedAlerts.has(alertId);
    });

    if (newAlerts.length === 0) {
      return;
    }

    // Actualizar conjunto de alertas mostradas
    this.lastCheckedAlerts.clear();
    alerts.forEach(alert => {
      const alertId = `${alert.ingrediente.id}-${alert.severity}`;
      this.lastCheckedAlerts.add(alertId);
    });

    // Mostrar alertas por severidad
    this.showAlerts(newAlerts);

    // Log para debugeo
    console.log(`📊 Alertas de stock procesadas: ${newAlerts.length} nuevas de ${alerts.length} totales`);
  }

  /**
   * Muestra las alertas en el UI
   */
  private showAlerts(alerts: StockAlert[]): void {
    // Agrupar por severidad
    const emergency = alerts.filter(a => a.severity === 'emergency');
    const critical = alerts.filter(a => a.severity === 'critical');
    const warning = alerts.filter(a => a.severity === 'warning');

    // Mostrar alertas de emergencia (sin stock)
    emergency.forEach(alert => {
      notify(alert.message, 'error', 10000); // Mostrar por 10 segundos
    });

    // Mostrar alertas críticas
    critical.forEach(alert => {
      notify(alert.message, 'warning', 8000); // Mostrar por 8 segundos
    });

    // Mostrar advertencias (solo la primera para no saturar)
    if (warning.length > 0) {
      if (warning.length === 1) {
        notify(warning[0].message, 'info', 5000);
      } else {
        notify(`${warning.length} ingredientes con stock bajo. Revisar inventario.`, 'info', 5000);
      }
    }
  }

  /**
   * Obtiene un resumen del estado del inventario
   */
  public async getStockSummary(): Promise<{
    total: number;
    normal: number;
    warning: number;
    critical: number;
    emergency: number;
    alerts: StockAlert[];
  }> {
    try {
      const ingredientes = await this.ingredienteService.getIngredientes();
      const alerts: StockAlert[] = [];
      
      let normal = 0;
      let warning = 0;
      let critical = 0;
      let emergency = 0;

      for (const ingrediente of ingredientes) {
        const alert = this.evaluateStockLevel(ingrediente);
        
        if (alert) {
          alerts.push(alert);
          switch (alert.severity) {
            case 'emergency':
              emergency++;
              break;
            case 'critical':
              critical++;
              break;
            case 'warning':
              warning++;
              break;
          }
        } else {
          normal++;
        }
      }

      return {
        total: ingredientes.length,
        normal,
        warning,
        critical,
        emergency,
        alerts
      };
    } catch (error) {
      console.error('❌ Error al obtener resumen de stock:', error);
      return {
        total: 0,
        normal: 0,
        warning: 0,
        critical: 0,
        emergency: 0,
        alerts: []
      };
    }
  }

  /**
   * Actualiza la configuración del servicio
   */
  public updateConfig(newConfig: Partial<StockNotificationConfig>): void {
    this.config = { ...this.config, ...newConfig };
    console.log('⚙️ Configuración de stock actualizada:', this.config);
  }

  /**
   * Obtiene la configuración actual
   */
  public getConfig(): StockNotificationConfig {
    return { ...this.config };
  }

  /**
   * Resetea las alertas mostradas (útil para testing o refrescar alertas)
   */
  public resetAlerts(): void {
    this.lastCheckedAlerts.clear();
    console.log('🔄 Alertas reseteadas');
  }

  /**
   * Verifica stock para un ingrediente específico
   */
  public async checkSpecificIngredient(ingredienteId: string): Promise<StockAlert | null> {
    try {
      const ingrediente = await this.ingredienteService.getIngredienteById(ingredienteId);
      return this.evaluateStockLevel(ingrediente);
    } catch (error) {
      console.error(`❌ Error al verificar ingrediente ${ingredienteId}:`, error);
      return null;
    }
  }
} 