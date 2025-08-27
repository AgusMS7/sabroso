/**
 * Servicio de MercadoPago que maneja las llamadas al backend
 * Usa ApiService con skipSucursalHeader ya que MP no requiere sucursal
 */
import { apiService } from './ApiService';

export interface CreatePreferenceRequest {
  id?: number;
  montoTotal: number;
  tipoEnvio?: string;
  productos?: Array<{
    idArticuloManufacturado: string;
    cantidad: number;
  }>;
  tiempoEstimadoFinalizacion?: number;
  formaPago?: string;
  medioDePago?: string;
  idDomicilioEntrega?: string | null;
}

export interface MercadoPagoResponse {
  preferenceId: string;
  initPoint: string;
  sandboxInitPoint?: string;
}

class MercadoPagoService {
  private apiService = apiService;

  /**
   * Crear preferencia de MercadoPago
   * @param requestData Datos del pedido para crear la preferencia
   * @returns Respuesta con preferenceId e initPoint
   */
  async createPreference(requestData: CreatePreferenceRequest): Promise<MercadoPagoResponse> {
    try {
      console.log('🔄 [MercadoPago] Creando preferencia:', requestData);
      console.log('🚫 [MercadoPago] Usando skipSucursalHeader: true - NO debe enviar X-Sucursal-Id');

      // Usar ApiService con skipSucursalHeader ya que MP no requiere sucursal
      const backendResponse = await this.apiService.post(
        'mercadopago/create-preference',
        requestData,
        {
          skipSucursalHeader: true,
          timeout: 30000
        }
      );

      console.log('✅ [MercadoPago] Respuesta del backend:', backendResponse);

      // Mapear la respuesta del backend al formato esperado por el frontend
      const response: MercadoPagoResponse = {
        preferenceId: backendResponse.id, // Backend devuelve 'id', frontend espera 'preferenceId'
        initPoint: backendResponse.init_point,
        sandboxInitPoint: backendResponse.sandbox_init_point
      };

      console.log('✅ [MercadoPago] Preferencia creada exitosamente:', {
        preferenceId: response.preferenceId,
        initPoint: response.initPoint
      });

      return response;
    } catch (error) {
      console.error('❌ [MercadoPago] Error al crear preferencia:', error);
      throw error;
    }
  }

  /**
   * Crear preferencia para un pedido existente
   * @param pedidoId ID del pedido
   * @returns Respuesta con preferenceId e initPoint
   */
  async createPreferenceForPedido(pedidoId: string): Promise<MercadoPagoResponse> {
    try {
      console.log('🔄 [MercadoPago] Creando preferencia para pedido:', pedidoId);

      const backendResponse = await this.apiService.post(
        `mercadopago/pedido/${pedidoId}/create-preference`,
        {},
        {
          skipSucursalHeader: true,
          timeout: 30000
        }
      );

      // Mapear la respuesta del backend al formato esperado por el frontend
      const response: MercadoPagoResponse = {
        preferenceId: backendResponse.id,
        initPoint: backendResponse.init_point,
        sandboxInitPoint: backendResponse.sandbox_init_point
      };

      console.log('✅ [MercadoPago] Preferencia para pedido creada:', response.preferenceId);

      return response;
    } catch (error) {
      console.error('❌ [MercadoPago] Error al crear preferencia para pedido:', error);
      throw error;
    }
  }

  /**
   * Verificar configuración de MercadoPago en el backend
   * @returns Estado de la configuración
   */
  async checkConfig(): Promise<any> {
    try {
      const response = await this.apiService.get(
        'mercadopago/check-config',
        {},
        { 
          skipSucursalHeader: true,
          timeout: 10000 
        }
      );

      return response;
    } catch (error) {
      console.error('❌ [MercadoPago] Error al verificar configuración:', error);
      throw error;
    }
  }

  /**
   * Health check del servicio MercadoPago
   * @returns Estado del servicio
   */
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    try {
      const response = await this.apiService.get<{ status: string; timestamp: string }>(
        'mercadopago/health',
        {},
        { 
          skipSucursalHeader: true,
          timeout: 5000 
        }
      );

      return response;
    } catch (error) {
      console.error('❌ [MercadoPago] Error en health check:', error);
      throw error;
    }
  }

  /**
   * Obtener información sobre la configuración de PUBLIC_KEY
   * @returns Información para configurar el frontend
   */
  async getPublicKeyInfo(): Promise<any> {
    try {
      const response = await this.apiService.get(
        'mercadopago/get-public-key-info',
        {},
        { 
          skipSucursalHeader: true,
          timeout: 10000 
        }
      );

      return response;
    } catch (error) {
      console.error('❌ [MercadoPago] Error al obtener info de PUBLIC_KEY:', error);
      throw error;
    }
  }

  /**
   * Test de preferencia mínima para diagnóstico
   * @returns Resultado del test
   */
  async testSimplePreference(): Promise<any> {
    try {
      const response = await this.apiService.post(
        'mercadopago/test-simple',
        {},
        { 
          skipSucursalHeader: true,
          timeout: 30000 
        }
      );

      return response;
    } catch (error) {
      console.error('❌ [MercadoPago] Error en test simple:', error);
      throw error;
    }
  }
}

// Singleton
export const mercadoPagoService = new MercadoPagoService();
export { MercadoPagoService };
