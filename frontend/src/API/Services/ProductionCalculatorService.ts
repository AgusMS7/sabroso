import { apiService } from './ApiService';
import { notify } from '../../components/Toast/ToastAlert';

// Interfaces para los DTOs de respuesta
export interface ProductionIngredientDto {
  articuloInsumoId: string;
  nombre: string;
  cantidadRequerida: number;
  cantidadDisponible: number;
  unidadMedida: string;
  maxProduccionPorInsumo: number;
  esLimitante: boolean;
}

export interface PurchaseRecommendationDto {
  articuloInsumoId: string;
  nombre: string;
  cantidadActual: number;
  cantidadNecesaria: number;
  unidadMedida: string;
  productosAfectados: string[];
  prioridad: 'Alta' | 'Media';
}

export interface ProductionCalculationDto {
  articuloManufacturadoId: string;
  nombre: string;
  maxProduccion: number;
  puedeSerFabricado: boolean;
  insumos: ProductionIngredientDto[];
  insumosLimitantes: ProductionIngredientDto[];
  mensaje?: string;
}

export interface BatchProductionCalculationDto {
  productos: ProductionCalculationDto[];
  resumen: {
    totalProductos: number;
    productosProducibles: number;
    productosNoProducibles: number;
    totalUnidadesProducibles: number;
  };
}

export interface ProductionSimulationDto {
  viable: boolean;
  conflictos: string[];
  stockResultante: {
    nombre: string;
    stockActual: number;
    consumo: number;
    stockResultante: number;
  }[];
  productosProducidos: number;
}

export interface ProductionPlanItem {
  articuloManufacturadoId: string;
  cantidad: number;
}

export class ProductionCalculatorService {
  private static instance: ProductionCalculatorService;
  private endpoint = 'articulos-manufacturados';

  private constructor() {
    // Constructor privado para patrón singleton
  }

  public static getInstance(): ProductionCalculatorService {
    if (!ProductionCalculatorService.instance) {
      ProductionCalculatorService.instance = new ProductionCalculatorService();
    }
    return ProductionCalculatorService.instance;
  }

  /**
   * Calcula la capacidad de producción de un artículo manufacturado específico
   */
  async getProductionCapacity(articuloManufacturadoId: string): Promise<ProductionCalculationDto> {
    try {
      return await apiService.get<ProductionCalculationDto>(
        `${this.endpoint}/${articuloManufacturadoId}/production-capacity`
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al calcular capacidad de producción';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Calcula la capacidad de producción para múltiples artículos manufacturados
   */
  async getBatchProductionCapacity(articulosManufacturadosIds: string[]): Promise<BatchProductionCalculationDto> {
    try {
      return await apiService.post<BatchProductionCalculationDto>(
        `${this.endpoint}/production-capacity/batch`,
        { articulosManufacturadosIds }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al calcular capacidad de producción por lotes';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtiene todos los productos con su capacidad de producción
   */
  async getAllWithProductionCapacity(): Promise<any[]> {
    try {
      return await apiService.get<any[]>(
        `${this.endpoint}/production-capacity/all`
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener productos con capacidad de producción';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Simula un plan de producción y verifica su viabilidad
   */
  async simulateProduction(productionPlan: ProductionPlanItem[]): Promise<ProductionSimulationDto> {
    try {
      return await apiService.post<ProductionSimulationDto>(
        `${this.endpoint}/production/simulate`,
        { productionPlan }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al simular plan de producción';
      notify(message, 'error');
      throw error;
    }
  }

  // =============== MÉTODOS DE UTILIDAD ===============

  /**
   * Verifica si un producto puede ser fabricado
   */
  async canProductBeManufactured(articuloManufacturadoId: string): Promise<boolean> {
    try {
      const capacity = await this.getProductionCapacity(articuloManufacturadoId);
      return capacity.puedeSerFabricado && capacity.maxProduccion > 0;
    } catch (error) {
      console.error('Error verificando si el producto puede ser fabricado:', error);
      return false;
    }
  }

  /**
   * Obtiene un resumen rápido de producción para múltiples productos
   */
  async getProductionSummary(articulosManufacturadosIds: string[]) {
    try {
      const batchCalc = await this.getBatchProductionCapacity(articulosManufacturadosIds);
      
      return {
        totalProductos: batchCalc.resumen.totalProductos,
        fabricables: batchCalc.resumen.productosProducibles,
        noFabricables: batchCalc.resumen.productosNoProducibles,
        unidadesTotales: batchCalc.resumen.totalUnidadesProducibles,
        porcentajeFabricable: batchCalc.resumen.totalProductos > 0 
          ? (batchCalc.resumen.productosProducibles / batchCalc.resumen.totalProductos) * 100 
          : 0
      };
    } catch (error) {
      console.error('Error obteniendo resumen de producción:', error);
      return {
        totalProductos: 0,
        fabricables: 0,
        noFabricables: 0,
        unidadesTotales: 0,
        porcentajeFabricable: 0
      };
    }
  }

  /**
   * Identifica los insumos más críticos (que limitan más productos)
   */
  async getCriticalIngredients(articulosManufacturadosIds: string[]) {
    try {
      const batchCalc = await this.getBatchProductionCapacity(articulosManufacturadosIds);
      const ingredientLimitations = new Map<string, number>();

      // Contar cuántos productos limita cada ingrediente
      batchCalc.productos.forEach(producto => {
        producto.insumosLimitantes.forEach(insumo => {
          const count = ingredientLimitations.get(insumo.articuloInsumoId) || 0;
          ingredientLimitations.set(insumo.articuloInsumoId, count + 1);
        });
      });

      // Convertir a array y ordenar por criticidad
      const criticalIngredients = Array.from(ingredientLimitations.entries())
        .map(([insumoId, productosAfectados]) => {
          // Buscar el insumo en algún producto para obtener su información
          let insumoInfo = null;
          for (const producto of batchCalc.productos) {
            insumoInfo = producto.insumos.find(i => i.articuloInsumoId === insumoId);
            if (insumoInfo) break;
          }

          return {
            articuloInsumoId: insumoId,
            nombre: insumoInfo?.nombre || 'Desconocido',
            productosAfectados,
            cantidadDisponible: insumoInfo?.cantidadDisponible || 0,
            unidadMedida: insumoInfo?.unidadMedida || 'unidad'
          };
        })
        .sort((a, b) => b.productosAfectados - a.productosAfectados);

      return criticalIngredients;
    } catch (error) {
      console.error('Error identificando ingredientes críticos:', error);
      return [];
    }
  }

  /**
   * Genera recomendaciones de compra basadas en la demanda
   */
  async getPurchaseRecommendations(articulosManufacturadosIds: string[], demandaDeseada: { [productId: string]: number }) {
    try {
      const recommendations: PurchaseRecommendationDto[] = [];
      
      for (const productId of articulosManufacturadosIds) {
        const capacity = await this.getProductionCapacity(productId);
        const demanda = demandaDeseada[productId] || 1;
        
        if (capacity.maxProduccion < demanda) {
          const faltante = demanda - capacity.maxProduccion;
          
          capacity.insumos.forEach(insumo => {
            const necesarioAdicional = faltante * insumo.cantidadRequerida;
            recommendations.push({
              articuloInsumoId: insumo.articuloInsumoId,
              nombre: insumo.nombre,
              cantidadActual: insumo.cantidadDisponible,
              cantidadNecesaria: necesarioAdicional,
              unidadMedida: insumo.unidadMedida,
              productosAfectados: [capacity.nombre],
              prioridad: insumo.esLimitante ? 'Alta' : 'Media'
            });
          });
        }
      }

      // Consolidar recomendaciones por insumo
      const consolidatedRecommendations = new Map();
      recommendations.forEach(rec => {
        const existing = consolidatedRecommendations.get(rec.articuloInsumoId);
        if (existing) {
          existing.cantidadNecesaria += rec.cantidadNecesaria;
          existing.productosAfectados.push(...rec.productosAfectados);
          if (rec.prioridad === 'Alta') existing.prioridad = 'Alta';
        } else {
          consolidatedRecommendations.set(rec.articuloInsumoId, { ...rec });
        }
      });

      return Array.from(consolidatedRecommendations.values())
        .sort((a, b) => {
          if (a.prioridad === 'Alta' && b.prioridad !== 'Alta') return -1;
          if (a.prioridad !== 'Alta' && b.prioridad === 'Alta') return 1;
          return b.cantidadNecesaria - a.cantidadNecesaria;
        });

    } catch (error) {
      console.error('Error generando recomendaciones de compra:', error);
      return [];
    }
  }
}

// Exportar instancia singleton para mantener compatibilidad
export const productionCalculatorService = ProductionCalculatorService.getInstance();
export default productionCalculatorService; 