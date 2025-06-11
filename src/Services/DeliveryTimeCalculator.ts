/**
 * Servicio de cálculo de tiempo estimado de entrega
 * Calcula tiempos basándose en complejidad de productos, cocineros disponibles y cola de pedidos
 */

import { ArticuloManufacturadoDto } from '../API/Types/articulo.types';
import { PedidoService } from '../API/Services/PedidoService';
import axios from 'axios';
import { backend_url } from '../Utils/ConstUtils';

export interface DeliveryTimeEstimate {
  estimatedMinutes: number;
  estimatedTime: string; // HH:mm format
  estimatedDateTime: Date;
  factors: DeliveryTimeFactor[];
  complexity: 'low' | 'medium' | 'high';
}

export interface DeliveryTimeFactor {
  name: string;
  impact: number; // minutos añadidos/reducidos
  description: string;
}

export interface OrderItem {
  product: ArticuloManufacturadoDto;
  quantity: number;
}

export interface KitchenConfig {
  availableCooks: number;
  basePreparationTime: number; // minutos base por producto
  experienceMultiplier: number; // 0.8 = 20% más rápido, 1.2 = 20% más lento
  kitchenEfficiency: number; // 0.7-1.0 factor de eficiencia
}

// Interfaces para respuestas del backend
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

export class DeliveryTimeCalculator {
  private static instance: DeliveryTimeCalculator;
  private pedidoService: PedidoService;
  private currentOrders: Map<string, Date> = new Map(); // Cache de pedidos en cola

  // Configuración por defecto de la cocina
  private static readonly DEFAULT_KITCHEN_CONFIG: KitchenConfig = {
    availableCooks: 2,
    basePreparationTime: 15, // 15 minutos base por producto
    experienceMultiplier: 1.0,
    kitchenEfficiency: 0.85
  };

  // Complejidad de productos según ingredientes
  private static readonly COMPLEXITY_THRESHOLDS = {
    low: { maxIngredients: 3, timeMultiplier: 0.8 },
    medium: { maxIngredients: 6, timeMultiplier: 1.0 },
    high: { maxIngredients: 999, timeMultiplier: 1.5 }
  };

  // Horarios de mayor demanda (más tiempo)
  private static readonly PEAK_HOURS = [
    { start: 12, end: 14 }, // Almuerzo
    { start: 20, end: 22 }  // Cena
  ];

  private constructor() {
    this.pedidoService = PedidoService.getInstance();
  }

  public static getInstance(): DeliveryTimeCalculator {
    if (!DeliveryTimeCalculator.instance) {
      DeliveryTimeCalculator.instance = new DeliveryTimeCalculator();
    }
    return DeliveryTimeCalculator.instance;
  }

  /**
   * Calcula el tiempo estimado de entrega para una lista de productos
   */
  public async calculateDeliveryTime(
    items: OrderItem[],
    orderType: 'pickup' | 'delivery' = 'pickup',
    kitchenConfig?: Partial<KitchenConfig>
  ): Promise<DeliveryTimeEstimate> {
    try {
      const config = { ...DeliveryTimeCalculator.DEFAULT_KITCHEN_CONFIG, ...kitchenConfig };
      const factors: DeliveryTimeFactor[] = [];
      
      console.log('⏱️ Calculando tiempo de entrega para', items.length, 'productos');

      // 1. Tiempo base de preparación
      const baseTime = this.calculateBasePreparationTime(items, config);
      factors.push({
        name: 'Tiempo base de preparación',
        impact: baseTime,
        description: `${items.length} producto(s) con tiempo base de ${config.basePreparationTime} min`
      });

      // 2. Factor de complejidad
      const complexityFactor = this.calculateComplexityFactor(items);
      const complexityTime = baseTime * complexityFactor.multiplier - baseTime;
      factors.push({
        name: `Complejidad ${complexityFactor.level}`,
        impact: complexityTime,
        description: complexityFactor.description
      });

      // 3. Cola de pedidos actuales
      const queueFactor = await this.calculateQueueTime(config);
      factors.push({
        name: 'Cola de pedidos',
        impact: queueFactor,
        description: `${await this.getActiveOrdersCount()} pedidos en cola`
      });

      // 4. Factor de horario pico
      const peakTimeFactor = await this.calculatePeakTimeFactor();
      if (peakTimeFactor > 0) {
        factors.push({
          name: 'Horario pico',
          impact: peakTimeFactor,
          description: 'Mayor demanda en este horario'
        });
      }

      // 5. Eficiencia de cocina
      const totalBeforeEfficiency = baseTime + complexityTime + queueFactor + peakTimeFactor;
      const efficiencyReduction = totalBeforeEfficiency * (1 - config.kitchenEfficiency);
      factors.push({
        name: 'Eficiencia de cocina',
        impact: -efficiencyReduction,
        description: `Factor de eficiencia: ${Math.round(config.kitchenEfficiency * 100)}%`
      });

      // 6. Tiempo de entrega adicional
      let deliveryTime = 0;
      if (orderType === 'delivery') {
        deliveryTime = this.calculateDeliveryTime();
        factors.push({
          name: 'Tiempo de entrega',
          impact: deliveryTime,
          description: 'Tiempo estimado de transporte'
        });
      }

      // Calcular tiempo total
      const totalMinutes = Math.max(
        Math.round(totalBeforeEfficiency - efficiencyReduction + deliveryTime),
        5 // Mínimo 5 minutos
      );

      const estimatedDateTime = new Date();
      estimatedDateTime.setMinutes(estimatedDateTime.getMinutes() + totalMinutes);

      const result: DeliveryTimeEstimate = {
        estimatedMinutes: totalMinutes,
        estimatedTime: this.formatTime(estimatedDateTime),
        estimatedDateTime,
        factors,
        complexity: complexityFactor.level
      };

      console.log('✅ Tiempo calculado:', {
        minutos: totalMinutes,
        hora_estimada: result.estimatedTime,
        complejidad: complexityFactor.level,
        factores: factors.length
      });

      return result;
    } catch (error) {
      console.error('❌ Error calculando tiempo de entrega:', error);
      
      // Tiempo por defecto en caso de error
      const fallbackTime = 30;
      const estimatedDateTime = new Date();
      estimatedDateTime.setMinutes(estimatedDateTime.getMinutes() + fallbackTime);

      return {
        estimatedMinutes: fallbackTime,
        estimatedTime: this.formatTime(estimatedDateTime),
        estimatedDateTime,
        factors: [{
          name: 'Tiempo estimado (por defecto)',
          impact: fallbackTime,
          description: 'Error en cálculo, usando tiempo estándar'
        }],
        complexity: 'medium'
      };
    }
  }

  /**
   * Calcula el tiempo base de preparación
   */
  private calculateBasePreparationTime(items: OrderItem[], config: KitchenConfig): number {
    let totalTime = 0;
    
    for (const item of items) {
      const itemTime = config.basePreparationTime * item.quantity * config.experienceMultiplier;
      totalTime += itemTime;
    }

    // Ajustar por número de cocineros disponibles
    const adjustedTime = totalTime / Math.max(config.availableCooks, 1);
    
    return Math.round(adjustedTime);
  }

  /**
   * Calcula el factor de complejidad basado en ingredientes
   */
  private calculateComplexityFactor(items: OrderItem[]): {
    level: 'low' | 'medium' | 'high';
    multiplier: number;
    description: string;
  } {
    let totalComplexity = 0;
    let totalProducts = 0;

    for (const item of items) {
      const ingredientCount = item.product.detalles?.length || 0;
      let productComplexity: 'low' | 'medium' | 'high';

      if (ingredientCount <= DeliveryTimeCalculator.COMPLEXITY_THRESHOLDS.low.maxIngredients) {
        productComplexity = 'low';
      } else if (ingredientCount <= DeliveryTimeCalculator.COMPLEXITY_THRESHOLDS.medium.maxIngredients) {
        productComplexity = 'medium';
      } else {
        productComplexity = 'high';
      }

      totalComplexity += DeliveryTimeCalculator.COMPLEXITY_THRESHOLDS[productComplexity].timeMultiplier * item.quantity;
      totalProducts += item.quantity;
    }

    const averageComplexity = totalComplexity / totalProducts;
    
    let level: 'low' | 'medium' | 'high';
    if (averageComplexity <= 0.9) {
      level = 'low';
    } else if (averageComplexity <= 1.2) {
      level = 'medium';
    } else {
      level = 'high';
    }

    return {
      level,
      multiplier: averageComplexity,
      description: `Promedio de ${totalProducts} producto(s) con ${level === 'low' ? 'baja' : level === 'medium' ? 'media' : 'alta'} complejidad`
    };
  }

  /**
   * Calcula el tiempo adicional por cola de pedidos
   */
  private async calculateQueueTime(config: KitchenConfig): Promise<number> {
    try {
      const response = await axios.get<QueueStatsResponse>(`${backend_url}/pedidos/queue/stats`);
      const stats = response.data;
      
      // Usar el tiempo estimado de espera calculado en el backend
      return stats.tiempoEstimadoEspera;
    } catch (error) {
      console.warn('⚠️ Error obteniendo cola de pedidos desde backend, usando estimación:', error);
      return 10; // 10 minutos por defecto
    }
  }

  /**
   * Obtiene el número de pedidos activos en cola
   */
  private async getActiveOrdersCount(): Promise<number> {
    try {
      const response = await axios.get<QueueStatsResponse>(`${backend_url}/pedidos/queue/stats`);
      return response.data.totalActivePedidos;
    } catch (error) {
      console.error('❌ Error obteniendo pedidos activos desde backend:', error);
      return 2; // Valor por defecto
    }
  }

  /**
   * Calcula tiempo adicional en horarios pico
   */
  private async calculatePeakTimeFactor(): Promise<number> {
    try {
      const response = await axios.get<QueueStatsResponse>(`${backend_url}/pedidos/queue/stats`);
      
      if (response.data.esPeriodoPico) {
        return 10; // 10 minutos adicionales en horario pico
      }
      
      return 0;
    } catch (error) {
      console.warn('⚠️ Error verificando horario pico, usando cálculo local:', error);
      const currentHour = new Date().getHours();
      
      if (this.isPeakTime(currentHour)) {
        return 10; // 10 minutos adicionales en horario pico
      }
      
      return 0;
    }
  }

  /**
   * Verifica si es horario pico
   */
  private isPeakTime(hour: number): boolean {
    return DeliveryTimeCalculator.PEAK_HOURS.some(
      peak => hour >= peak.start && hour < peak.end
    );
  }

  /**
   * Calcula tiempo de entrega a domicilio
   */
  private calculateDeliveryTime(): number {
    // Tiempo base de entrega (podría ser más sofisticado con distancias reales)
    const baseDeliveryTime = 15; // 15 minutos base
    const variabilityRange = 10; // ±10 minutos de variabilidad
    
    return baseDeliveryTime + Math.floor(Math.random() * variabilityRange);
  }

  /**
   * Formatea tiempo a HH:mm
   */
  private formatTime(date: Date): string {
    return date.toTimeString().substring(0, 5);
  }

  /**
   * Obtiene estimación rápida para un producto
   */
  public getQuickEstimate(productCount: number, complexity: 'low' | 'medium' | 'high' = 'medium'): number {
    const baseTime = 15; // minutos base
    const complexityMultiplier = DeliveryTimeCalculator.COMPLEXITY_THRESHOLDS[complexity].timeMultiplier;
    const averageQueue = 5; // minutos promedio de cola
    
    return Math.round((baseTime * productCount * complexityMultiplier) + averageQueue);
  }

  /**
   * Actualiza la configuración de cocina
   */
  public updateKitchenConfig(config: Partial<KitchenConfig>): void {
    console.log('⚙️ Configuración de cocina actualizada:', config);
    // En implementación real, esto podría persistirse
  }

  /**
   * Obtiene estadísticas de tiempo de entrega
   */
  public async getDeliveryStats(): Promise<{
    averageTime: number;
    currentQueue: number;
    peakTime: boolean;
    efficiency: number;
  }> {
    try {
      const [queueResponse, capacityResponse] = await Promise.all([
        axios.get<QueueStatsResponse>(`${backend_url}/pedidos/queue/stats`),
        axios.get<KitchenCapacityResponse>(`${backend_url}/pedidos/kitchen/capacity`)
      ]);
      
      const queueStats = queueResponse.data;
      const capacityStats = capacityResponse.data;
      
      return {
        averageTime: queueStats.tiempoPromedioPreparacion,
        currentQueue: queueStats.totalActivePedidos,
        peakTime: queueStats.esPeriodoPico,
        efficiency: capacityStats.eficienciaPromedio
      };
    } catch (error) {
      console.error('❌ Error obteniendo estadísticas desde backend:', error);
      return {
        averageTime: 30,
        currentQueue: 2,
        peakTime: false,
        efficiency: 0.85
      };
    }
  }

  /**
   * Obtiene pronóstico de entrega directamente del backend
   */
  public async getBackendForecast(
    items: OrderItem[],
    orderType: 'pickup' | 'delivery' = 'pickup'
  ): Promise<DeliveryTimeEstimate> {
    try {
      const totalProductos = items.reduce((sum, item) => sum + item.quantity, 0);
      const tipoEnvio = orderType === 'delivery' ? 'DELIVERY' : 'TAKE_AWAY';
      
      const response = await axios.get<DeliveryForecastResponse>(`${backend_url}/pedidos/forecast`, {
        params: {
          productos: totalProductos,
          tipoEnvio
        }
      });
      
      const forecast = response.data;
      
      // Crear factores basados en la respuesta del backend
      const factors: DeliveryTimeFactor[] = [
        {
          name: 'Tiempo base de preparación',
          impact: forecast.tiempoBase,
          description: `${totalProductos} producto(s) con tiempo base`
        },
        {
          name: 'Cola de pedidos',
          impact: forecast.factorCola,
          description: 'Tiempo adicional por pedidos en cola'
        }
      ];

      if (forecast.factorHorarioPico > 0) {
        factors.push({
          name: 'Horario pico',
          impact: forecast.factorHorarioPico,
          description: 'Mayor demanda en este horario'
        });
      }

      if (forecast.factorComplejidad > 0) {
        factors.push({
          name: 'Complejidad del pedido',
          impact: forecast.factorComplejidad,
          description: 'Tiempo adicional por complejidad de productos'
        });
      }

      if (forecast.factorCapacidad > 0) {
        factors.push({
          name: 'Capacidad de cocina',
          impact: forecast.factorCapacidad,
          description: 'Ajuste por utilización de cocina'
        });
      }

      // Determinar complejidad basada en productos
      const complexity = this.calculateComplexityFactor(items).level;

      return {
        estimatedMinutes: forecast.tiempoTotalEstimado,
        estimatedTime: this.formatTime(new Date(forecast.horaEstimadaFinalizacion)),
        estimatedDateTime: new Date(forecast.horaEstimadaFinalizacion),
        factors,
        complexity
      };
      
    } catch (error) {
      console.error('❌ Error obteniendo pronóstico del backend:', error);
      // Fallback al método local
      return this.calculateDeliveryTime(items, orderType);
    }
  }
}

// Mantener compatibilidad con código existente
export const deliveryTimeCalculator = DeliveryTimeCalculator.getInstance();
export default deliveryTimeCalculator; 