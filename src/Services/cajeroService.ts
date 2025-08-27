import { PedidoCompleto } from '../API/Types/pedido.types';
import { API_CONFIG } from '../API/config/ApiConfig';

const API_BASE_URL = API_CONFIG.BASE_URL;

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
   * Obtener sucursal activa desde localStorage
   */
  private getSucursalHeader(): Record<string, string> {
    try {
      const stored = localStorage.getItem('sucursalActiva');
      if (stored) {
        const sucursal = JSON.parse(stored);
        if (sucursal?.id) {
          return { 'X-Sucursal-Id': sucursal.id };
        }
      }
    } catch (error) {
      console.error('❌ Error obteniendo sucursal para header:', error);
    }
    return {};
  }

  /**
   * Obtiene todos los pedidos pendientes para el cajero
   */
  async getPedidosPendientes(token?: string): Promise<PedidoCompleto[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/pedidos/cajero/pendientes`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...this.getSucursalHeader(), // Incluir header de sucursal
        },
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error al obtener pedidos pendientes:', error);
      throw error;
    }
  }

  /**
   * Valida si un pedido puede ser confirmado (verifica stock)
   */
  async validarConfirmacion(pedidoId: string, token?: string): Promise<ValidacionConfirmacion> {
    try {
      const response = await fetch(`${API_BASE_URL}/pedidos/${pedidoId}/validar-confirmacion`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...this.getSucursalHeader(), // Incluir header de sucursal
        },
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error al validar confirmación:', error);
      throw error;
    }
  }

  /**
   * Confirma un pedido (cambia estado a PREPARACIÓN y descuenta stock)
   */
  async confirmarPedido(pedidoId: string, token?: string): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/pedidos/${pedidoId}/confirmar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...this.getSucursalHeader(), // Incluir header de sucursal
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error al confirmar pedido:', error);
      throw error;
    }
  }
}

// Instancia singleton del servicio
export const cajeroService = new CajeroService();
