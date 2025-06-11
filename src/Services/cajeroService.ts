import { PedidoCompleto } from '../API/Types/pedido.types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export interface ValidacionConfirmacion {
  esValido: boolean;
  errores: {
    idProducto: string;
    nombreProducto: string;
    mensaje: string;
    insumosProblematicos: any[];
  }[];
  advertencias: {
    idProducto: string;
    nombreProducto: string;
    mensaje: string;
    insumosAdvertencia: any[];
  }[];
  mensaje: string;
}

export class CajeroService {
  /**
   * Obtiene todos los pedidos pendientes para el cajero
   */
  async getPedidosPendientes(): Promise<PedidoCompleto[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/pedidos/cajero/pendientes`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('📋 Pedidos pendientes obtenidos:', data);
      return data;
    } catch (error) {
      console.error('❌ Error al obtener pedidos pendientes:', error);
      throw error;
    }
  }

  /**
   * Valida si un pedido puede ser confirmado (verifica stock)
   */
  async validarConfirmacion(pedidoId: string): Promise<ValidacionConfirmacion> {
    try {
      const response = await fetch(`${API_BASE_URL}/pedidos/${pedidoId}/validar-confirmacion`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('🔍 Validación de confirmación:', data);
      return data;
    } catch (error) {
      console.error('❌ Error al validar confirmación:', error);
      throw error;
    }
  }

  /**
   * Confirma un pedido (cambia estado a PREPARACIÓN y descuenta stock)
   */
  async confirmarPedido(pedidoId: string): Promise<any> {
    try {
      console.log(`🏪 Confirmando pedido ${pedidoId}...`);
      
      const response = await fetch(`${API_BASE_URL}/pedidos/${pedidoId}/confirmar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.message || 
          `Error ${response.status}: ${response.statusText}`
        );
      }

      const data = await response.json();
      console.log('✅ Pedido confirmado exitosamente:', data);
      return data;
    } catch (error) {
      console.error('❌ Error al confirmar pedido:', error);
      throw error;
    }
  }
}

// Instancia singleton del servicio
export const cajeroService = new CajeroService(); 