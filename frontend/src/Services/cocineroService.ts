import { PedidoCompleto } from '../API/Types/pedido.types';
import { pedidoService } from '../API/Services/PedidoService';
import { EstadoPedido } from '../API/Types/pedido.types';

export class CocineroService {
  /**
   * Obtiene los pedidos en preparación para cocina
   */
  async getPedidosCocina(): Promise<PedidoCompleto[]> {
    try {
      // Obtener solo pedidos que están en PREPARACION
      const pedidos = await pedidoService.getPedidosCocinero();
      return pedidos as unknown as PedidoCompleto[];
    } catch (error) {
      console.error('❌ Error al obtener pedidos de cocina:', error);
      throw error;
    }
  }

  /**
   * Marca un pedido como listo para entrega (PENDIENTE_ENTREGA)
   */
  async completarPedido(pedidoId: string): Promise<any> {
    try {
      console.log(`🍳 Marcando pedido ${pedidoId} como listo para entrega...`);
      
      // Cambiar estado a PENDIENTE_ENTREGA (correcto para pedidos en efectivo)
      const resultado = await pedidoService.cambiarEstadoPedido(pedidoId, EstadoPedido.PENDIENTE_ENTREGA);
      console.log('✅ Pedido marcado como listo para entrega exitosamente:', resultado);
      return resultado;
    } catch (error) {
      console.error('❌ Error al completar pedido:', error);
      throw error;
    }
  }
}

// Instancia singleton del servicio
export const cocineroService = new CocineroService(); 