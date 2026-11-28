import { apiService } from './ApiService';

export class PromotionCheckService {
  private static instance: PromotionCheckService;

  public static getInstance(): PromotionCheckService {
    if (!PromotionCheckService.instance) {
      PromotionCheckService.instance = new PromotionCheckService();
    }
    return PromotionCheckService.instance;
  }

  /**
   * Verifica si un artículo manufacturado está en promociones activas
   * @param articuloId ID del artículo manufacturado
   * @param token Token de autenticación
   * @returns true si está en promociones activas, false si no
   */
  async checkArticuloManufacturadoInPromotions(articuloId: string, token?: string): Promise<boolean> {
    try {
      const response = await apiService.get<{ inActivePromotion: boolean }>(
        `promocion/check-articulo-manufacturado/${articuloId}`,
        { token }
      );

      return response.inActivePromotion;
    } catch (error: any) {
      console.error(`❌ Error al verificar artículo manufacturado ${articuloId}:`, error);
      // En caso de error, permitir eliminación para no bloquear la operación
      return false;
    }
  }

  /**
   * Verifica si un insumo está en promociones activas
   * @param insumoId ID del insumo
   * @param token Token de autenticación
   * @returns true si está en promociones activas, false si no
   */
  async checkArticuloInsumoInPromotions(insumoId: string, token?: string): Promise<boolean> {
    try {
      const response = await apiService.get<{ inActivePromotion: boolean }>(
        `promocion/check-articulo-insumo/${insumoId}`,
        { token }
      );

      return response.inActivePromotion;
    } catch (error: any) {
      console.error(`❌ Error al verificar insumo ${insumoId}:`, error);
      // En caso de error, permitir eliminación para no bloquear la operación
      return false;
    }
  }

  /**
   * Verifica múltiples artículos manufacturados a la vez
   * @param articuloIds Array de IDs de artículos manufacturados
   * @param token Token de autenticación
   * @returns Map con ID del artículo como key y boolean como value
   */
  async checkMultipleArticulosManufacturadosInPromotions(
    articuloIds: string[], 
    token?: string
  ): Promise<Map<string, boolean>> {
    try {
      if (articuloIds.length === 0) {
        return new Map();
      }

      const response = await apiService.post<Record<string, boolean>>(
        'promocion/check-multiple-articulos-manufacturados',
        { articuloIds },
        { token }
      );
      const resultMap = new Map<string, boolean>();
      Object.entries(response).forEach(([key, value]) => {
        resultMap.set(key, value);
      });

      return resultMap;
    } catch (error: any) {
      console.error('❌ PromotionCheckService: Error al verificar múltiples artículos manufacturados:', error);
      console.error('❌ PromotionCheckService: Detalles del error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      // En caso de error, marcar todos como false para no bloquear
      const resultMap = new Map<string, boolean>();
      articuloIds.forEach(id => resultMap.set(id, false));
      return resultMap;
    }
  }

  /**
   * Verifica múltiples insumos a la vez
   * @param insumoIds Array de IDs de insumos
   * @param token Token de autenticación
   * @returns Map con ID del insumo como key y boolean como value
   */
  async checkMultipleInsumosInPromotions(
    insumoIds: string[], 
    token?: string
  ): Promise<Map<string, boolean>> {
    try {
      if (insumoIds.length === 0) {
        return new Map();
      }

      const response = await apiService.post<Record<string, boolean>>(
        'promocion/check-multiple-articulos-insumos',
        { insumoIds },
        { token }
      );

      const resultMap = new Map<string, boolean>();
      Object.entries(response).forEach(([key, value]) => {
        resultMap.set(key, value);
      });

      return resultMap;
    } catch (error: any) {
      console.error('❌ Error al verificar múltiples insumos:', error);
      // En caso de error, marcar todos como false para no bloquear
      const resultMap = new Map<string, boolean>();
      insumoIds.forEach(id => resultMap.set(id, false));
      return resultMap;
    }
  }
}

// Exportar instancia singleton
export const promotionCheckService = PromotionCheckService.getInstance();
