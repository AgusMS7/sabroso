/**
 * Servicio para la gestión de facturas
 * Basado en la documentación de endpoints del backend
 */

import { apiService } from './ApiService';
import { 
  CreateFacturaDto,
  FacturaDto,
  GetFacturasQueryDto,
  AltaPedidoFacturaDto,
  MercadoPagoDto,
  NotaCreditoDto,
  AnularFacturaDto
} from '../Types/factura.types';

export class FacturaService {
  private static instance: FacturaService;
  private endpoint = 'factura';
  private endpointPlural = 'facturas';

  constructor() {}

  public static getInstance(): FacturaService {
    if (!FacturaService.instance) {
      FacturaService.instance = new FacturaService();
    }
    return FacturaService.instance;
  }

  // ================================
  // OPERACIONES CRUD BÁSICAS
  // ================================

  /**
   * Crear factura independiente
   */
  async createFactura(facturaData: CreateFacturaDto, token?: string): Promise<FacturaDto> {
    console.log('🧾 Creando factura:', facturaData);
    
    try {
      const response = await apiService.post<FacturaDto>(
        this.endpointPlural,
        facturaData,
        { token }
      );
      console.log('✅ Factura creada exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error creando factura:', error);
      throw error;
    }
  }

  /**
   * Anular una factura existente
   */
  async anularFactura(facturaId: string, datosAnulacion: AnularFacturaDto, token?: string): Promise<FacturaDto> {
    console.log('❌ Anulando factura:', facturaId);
    
    try {
      const response = await apiService.patch<FacturaDto>(
        `${this.endpointPlural}/${facturaId}/anular`,
        datosAnulacion,
        { token }
      );
      console.log('✅ Factura anulada exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error anulando factura:', error);
      throw error;
    }
  }

  /**
   * Obtener todas las facturas con filtros
   */
  async getFacturas(filters?: GetFacturasQueryDto, token?: string): Promise<FacturaDto[]> {
    console.log('🔍 Obteniendo facturas con filtros:', filters);
    
    try {
      const response = await apiService.get<FacturaDto[]>(
        this.endpointPlural,
        filters,
        { token }
      );
      console.log(`✅ ${response.length} facturas obtenidas`);
      return response;
    } catch (error) {
      console.error('❌ Error obteniendo facturas:', error);
      throw error;
    }
  }

  /**
   * Obtener una factura por su ID
   */
  async getFacturaById(id: string, token?: string): Promise<FacturaDto> {
    console.log('🔍 Obteniendo factura por ID:', id);
    
    try {
      const response = await apiService.get<FacturaDto>(
        `${this.endpointPlural}/${id}`,
        undefined,
        { token }
      );
      console.log('✅ Factura obtenida exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error(`❌ Error obteniendo factura ${id}:`, error);
      throw error;
    }
  }

  /**
   * Crear factura para un pedido
   */
  async crearFacturaDePedido(datos: AltaPedidoFacturaDto, token?: string): Promise<FacturaDto> {
    console.log('🧾 Creando factura para pedido:', datos.pedidoId);
    
    try {
      const response = await apiService.post<FacturaDto>(
        `${this.endpoint}/pedido`,
        datos,
        { token }
      );
      console.log('✅ Factura de pedido creada exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error creando factura de pedido:', error);
      throw error;
    }
  }

  /**
   * Procesar pago con MercadoPago
   */
  async procesarPagoMercadoPago(datos: MercadoPagoDto, token?: string): Promise<any> {
    console.log('💳 Procesando pago con MercadoPago:', datos);
    
    try {
      const response = await apiService.post<any>(
        `${this.endpoint}/mercadopago`,
        datos,
        { token }
      );
      console.log('✅ Pago procesado exitosamente:', response);
      return response;
    } catch (error) {
      console.error('❌ Error procesando pago con MercadoPago:', error);
      throw error;
    }
  }

  /**
   * Confirmar pago MercadoPago (callback)
   */
  async confirmarPagoMercadoPago(paymentId: string, token?: string): Promise<FacturaDto> {
    console.log('✅ Confirmando pago MercadoPago:', paymentId);
    
    try {
      const response = await apiService.post<FacturaDto>(
        `${this.endpoint}/mercadopago/confirmar`,
        { paymentId },
        { token }
      );
      console.log('✅ Pago confirmado exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error confirmando pago MercadoPago:', error);
      throw error;
    }
  }

  /**
   * Generar nota de crédito
   */
  async generarNotaCredito(facturaId: string, datosNota: NotaCreditoDto, token?: string): Promise<any> {
    console.log('📝 Generando nota de crédito para factura:', facturaId);
    
    try {
      const response = await apiService.post<any>(
        `${this.endpointPlural}/${facturaId}/nota-credito`,
        datosNota,
        { token }
      );
      console.log('✅ Nota de crédito generada exitosamente');
      return response;
    } catch (error) {
      console.error('❌ Error generando nota de crédito:', error);
      throw error;
    }
  }

  /**
   * Descargar PDF de factura
   */
  async descargarFacturaPdf(facturaId: string, token?: string): Promise<Blob> {
    console.log('📄 Descargando PDF de factura:', facturaId);
    
    try {
      const response = await apiService.get<Blob>(
        `${this.endpointPlural}/${facturaId}/pdf`,
        undefined,
        { 
          token,
          headers: { Accept: 'application/pdf' }
        }
      );
      console.log('✅ PDF descargado exitosamente');
      return response as unknown as Blob;
    } catch (error) {
      console.error('❌ Error descargando PDF de factura:', error);
      throw error;
    }
  }
}

// Exportar instancia singleton
export const facturaService = FacturaService.getInstance();
export default facturaService;
