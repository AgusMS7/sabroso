import { notify } from '../../components/Toast/ToastAlert';
import { PedidoCompleto } from '../Types/pedido.types';

const API_BASE_URL = import.meta.env.VITE_API_SERVER_URL || 'http://localhost:3000/api';

export class CajeroExtendidoService {
  private static async makeRequest<T>(
    url: string,
    options: RequestInit = {},
    token?: string
  ): Promise<T> {
    // Obtener sucursal activa desde localStorage
    const getSucursalHeader = () => {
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
    };

    const headerEntries = options.headers
      ? Array.from(new Headers(options.headers).entries())
      : [];
    const headers: Record<string, string> = Object.fromEntries([
      ['Content-Type', 'application/json'],
      ...(token ? [['Authorization', `Bearer ${token}`]] : []),
      ...Object.entries(getSucursalHeader()), // Incluir header de sucursal
      ...headerEntries,
    ]);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API Request Error:', error);
      throw error;
    }
  }

  /**
   * Obtener pedidos en estado PENDIENTE_ENTREGA
   */
  static async getPedidosPendienteEntrega(token?: string): Promise<PedidoCompleto[]> {
    try {
      const data = await this.makeRequest<PedidoCompleto[]>(
        `${API_BASE_URL}/pedidos/pendiente-entrega`,
        { method: 'GET' },
        token
      );
      console.log('📋 Pedidos pendientes de entrega obtenidos:', data);
      return data;
    } catch (error) {
      console.error('❌ Error al obtener pedidos pendientes de entrega:', error);
      notify('Error al obtener pedidos pendientes de entrega', 'error');
      throw error;
    }
  }

  /**
   * Entregar pedido en local (TAKE_AWAY) - cambiar estado a COMPLETADO
   */
  static async entregarPedidoLocal(pedidoId: string, token?: string): Promise<any> {
    try {
      const data = await this.makeRequest<any>(
        `${API_BASE_URL}/pedidos/${pedidoId}/entregar-local`,
        { method: 'POST' },
        token
      );
      console.log('✅ Pedido entregado en local:', data);
      notify('Pedido entregado exitosamente', 'success');
      return data;
    } catch (error) {
      console.error('❌ Error al entregar pedido local:', error);
      notify('Error al entregar pedido', 'error');
      throw error;
    }
  }

  /**
   * Entregar pedido a delivery - cambiar estado a EN_CAMINO
   */
  static async entregarPedidoDelivery(pedidoId: string, token?: string): Promise<any> {
    try {
      const data = await this.makeRequest<any>(
        `${API_BASE_URL}/pedidos/${pedidoId}/entregar-delivery`,
        { method: 'POST' },
        token
      );
      console.log('✅ Pedido entregado a delivery:', data);
      notify('Pedido entregado a delivery exitosamente', 'success');
      return data;
    } catch (error) {
      console.error('❌ Error al entregar pedido a delivery:', error);
      notify('Error al entregar pedido a delivery', 'error');
      throw error;
    }
  }
}
