import axios from 'axios';
import { backend_url } from '../Utils/ConstUtils';

// Interfaces para las respuestas del backend
export interface QueueStatsResponse {
  totalActivePedidos: number;
  pedidosEnPreparacion: number;
  pedidosPendientesEntrega: number;
  pedidosEnCamino: number;
  tiempoPromedioPreparacion: number;
  tiempoEstimadoEspera: number;
  pedidosPorTipoEnvio: {
    delivery: number;
    takeaway: number;
  };
  esPeriodoPico: boolean;
  ultimaActualizacion: Date;
}

export interface QueuePedidoResponse {
  id: string;
  fechaPedido: Date;
  horaEstimadaFinalizacion: Date;
  estado: string;
  tipoEnvio: string;
  tiempoTranscurrido: number;
  tiempoRestante: number;
  numeroProductos: number;
  complejidad: 'low' | 'medium' | 'high';
  prioridad: number;
}

export interface QueueCompleteResponse {
  estadisticas: QueueStatsResponse;
  pedidosActivos: QueuePedidoResponse[];
}

export interface KitchenCapacityResponse {
  cocinerosDisponibles: number;
  capacidadMaxima: number;
  pedidosEnPreparacion: number;
  porcentajeUtilizacion: number;
  eficienciaPromedio: number;
  tiempoPromedioPorPedido: number;
}

export interface DeliveryForecastResponse {
  tiempoBase: number;
  factorCola: number;
  factorHorarioPico: number;
  factorComplejidad: number;
  factorCapacidad: number;
  tiempoTotalEstimado: number;
  horaEstimadaFinalizacion: Date;
  rangoConfianza: number;
}

export interface HistoricalMetricsResponse {
  tiempoPromedioUltimaHora: number;
  tiempoPromedioHoy: number;
  pedidosCompletadosUltimaHora: number;
  pedidosCompletadosHoy: number;
  eficienciaUltimas2Horas: number;
  tendenciaDemanda: number;
}

/**
 * Servicio para manejar todas las operaciones relacionadas con la cola de pedidos
 */
export class QueueService {
  private static instance: QueueService;
  private baseUrl: string;
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private readonly cacheTimeout = 30000; // 30 segundos

  private constructor() {
    this.baseUrl = `${backend_url}/pedidos/`;
  }

  public static getInstance(): QueueService {
    if (!QueueService.instance) {
      QueueService.instance = new QueueService();
    }
    return QueueService.instance;
  }

  /**
   * Obtiene estadísticas de la cola de pedidos
   */
  public async getQueueStats(token?: string, useCache: boolean = true): Promise<QueueStatsResponse> {
    const cacheKey = 'queue-stats';
    
    if (useCache) {
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;
    }

    try {
      const response = await axios.get<QueueStatsResponse>(`${this.baseUrl}queue/stats`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      this.setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo estadísticas de cola:', error);
      throw new Error('No se pudieron obtener las estadísticas de cola');
    }
  }

  /**
   * Obtiene lista de pedidos activos en cola
   */
  public async getActivePedidos(token?: string, useCache: boolean = true): Promise<QueuePedidoResponse[]> {
    const cacheKey = 'active-pedidos';
    
    if (useCache) {
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;
    }

    try {
      const response = await axios.get<QueuePedidoResponse[]>(`${this.baseUrl}queue/active`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      this.setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo pedidos activos:', error);
      throw new Error('No se pudieron obtener los pedidos activos');
    }
  }

  /**
   * Obtiene información completa de la cola (estadísticas + pedidos)
   */
  public async getCompleteQueueInfo(token?: string, useCache: boolean = true): Promise<QueueCompleteResponse> {
    const cacheKey = 'complete-queue';
    
    if (useCache) {
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;
    }

    try {
      const response = await axios.get<QueueCompleteResponse>(`${this.baseUrl}queue/complete`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      this.setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo información completa de cola:', error);
      throw new Error('No se pudo obtener la información completa de la cola');
    }
  }

  /**
   * Obtiene información de capacidad de la cocina
   */
  public async getKitchenCapacity(token?: string, useCache: boolean = true): Promise<KitchenCapacityResponse> {
    const cacheKey = 'kitchen-capacity';
    
    if (useCache) {
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;
    }

    try {
      const response = await axios.get<KitchenCapacityResponse>(`${this.baseUrl}kitchen/capacity`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      this.setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo capacidad de cocina:', error);
      throw new Error('No se pudo obtener la información de capacidad de cocina');
    }
  }

  /**
   * Obtiene pronóstico de tiempo de entrega
   */
  public async getDeliveryForecast(
    numeroProductos: number = 1,
    tipoEnvio: 'DELIVERY' | 'TAKE_AWAY' = 'TAKE_AWAY',
    useCache: boolean = false // No cachear pronósticos por ser específicos
  ): Promise<DeliveryForecastResponse> {
    try {
      const response = await axios.get<DeliveryForecastResponse>(`${this.baseUrl}forecast`, {
        params: {
          productos: numeroProductos,
          tipoEnvio
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error obteniendo pronóstico de entrega:', error);
      throw new Error('No se pudo obtener el pronóstico de entrega');
    }
  }

  /**
   * Obtiene métricas históricas
   */
  public async getHistoricalMetrics(useCache: boolean = true): Promise<HistoricalMetricsResponse> {
    const cacheKey = 'historical-metrics';
    
    if (useCache) {
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;
    }

    try {
      const response = await axios.get<HistoricalMetricsResponse>(`${this.baseUrl}metrics/historical`);
      this.setCache(cacheKey, response.data);
      return response.data;
    } catch (error) {
      console.error('Error obteniendo métricas históricas:', error);
      throw new Error('No se pudieron obtener las métricas históricas');
    }
  }

  // Métodos de utilidad para estadísticas rápidas

  /**
   * Obtiene solo el número de pedidos activos
   */
  public async getActiveOrdersCount(token?: string): Promise<number> {
    try {
      const stats = await this.getQueueStats(token);
      return stats.totalActivePedidos;
    } catch (error) {
      console.error('Error obteniendo número de pedidos activos:', error);
      return 0;
    }
  }

  /**
   * Verifica si es horario pico
   */
  public async isPeakTime(token?: string): Promise<boolean> {
    try {
      const stats = await this.getQueueStats(token);
      return stats.esPeriodoPico;
    } catch (error) {
      console.error('Error verificando horario pico:', error);
      return false;
    }
  }

  /**
   * Obtiene tiempo estimado de espera
   */
  public async getEstimatedWaitTime(token?: string): Promise<number> {
    try {
      const stats = await this.getQueueStats(token);
      return stats.tiempoEstimadoEspera;
    } catch (error) {
      console.error('Error obteniendo tiempo de espera:', error);
      return 15; // Valor por defecto
    }
  }

  /**
   * Obtiene eficiencia de la cocina
   */
  public async getKitchenEfficiency(token?: string): Promise<number> {
    try {
      const capacity = await this.getKitchenCapacity(token);
      return capacity.eficienciaPromedio;
    } catch (error) {
      console.error('Error obteniendo eficiencia de cocina:', error);
      return 0.85; // Valor por defecto
    }
  }

  // Métodos de cache privados

  private getFromCache(key: string): any | null {
    const cached = this.cache.get(key);
    if (!cached) return null;

    const now = Date.now();
    if (now - cached.timestamp > this.cacheTimeout) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  /**
   * Limpia todo el cache
   */
  public clearCache(): void {
    this.cache.clear();
  }

  /**
   * Configura el timeout del cache
   */
  public setCacheTimeout(timeoutMs: number): void {
    // @ts-ignore
    this.cacheTimeout = timeoutMs;
  }

  /**
   * Obtiene estadísticas resumidas para dashboard
   */
  public async getDashboardStats(token?: string): Promise<{
    activeOrders: number;
    averageTime: number;
    kitchenUtilization: number;
    isPeakTime: boolean;
    estimatedWait: number;
  }> {
    try {
      const [queueStats, kitchenCapacity] = await Promise.all([
        this.getQueueStats(token),
        this.getKitchenCapacity(token)
      ]);

      return {
        activeOrders: queueStats.totalActivePedidos,
        averageTime: queueStats.tiempoPromedioPreparacion,
        kitchenUtilization: kitchenCapacity.porcentajeUtilizacion,
        isPeakTime: queueStats.esPeriodoPico,
        estimatedWait: queueStats.tiempoEstimadoEspera
      };
    } catch (error) {
      console.error('Error obteniendo estadísticas de dashboard:', error);
      return {
        activeOrders: 0,
        averageTime: 20,
        kitchenUtilization: 50,
        isPeakTime: false,
        estimatedWait: 10
      };
    }
  }
} 