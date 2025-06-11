import { AxiosResponse } from 'axios';
import { notify } from '../../components/Toast/ToastAlert';
import { 
  DeliveryDto, 
  CreateDeliveryDto, 
  UpdateDeliveryDto, 
  AsignarPedidoDeliveryDto,
  PedidoDeliveryDto 
} from '../../Interfaces/Delivery';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export class DeliveryService {
  private static async makeRequest<T>(
    url: string,
    options: RequestInit = {},
    token?: string
  ): Promise<T> {
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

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
   * Obtener todos los deliveries
   */
  static async getAllDeliveries(token?: string): Promise<DeliveryDto[]> {
    try {
      const data = await this.makeRequest<DeliveryDto[]>(
        `${API_BASE_URL}/delivery`,
        { method: 'GET' },
        token
      );
      return data;
    } catch (error) {
      notify('Error al obtener deliveries', 'error');
      throw error;
    }
  }

  /**
   * Obtener deliveries disponibles
   */
  static async getDeliveriesDisponibles(token?: string): Promise<DeliveryDto[]> {
    try {
      const data = await this.makeRequest<DeliveryDto[]>(
        `${API_BASE_URL}/delivery/disponibles`,
        { method: 'GET' },
        token
      );
      return data;
    } catch (error) {
      notify('Error al obtener deliveries disponibles', 'error');
      throw error;
    }
  }

  /**
   * Obtener delivery por ID
   */
  static async getDeliveryById(id: string, token?: string): Promise<DeliveryDto> {
    try {
      const data = await this.makeRequest<DeliveryDto>(
        `${API_BASE_URL}/delivery/${id}`,
        { method: 'GET' },
        token
      );
      return data;
    } catch (error) {
      notify('Error al obtener delivery', 'error');
      throw error;
    }
  }

  /**
   * Obtener perfil del delivery autenticado
   */
  static async getPerfilDelivery(token: string): Promise<DeliveryDto> {
    try {
      const data = await this.makeRequest<DeliveryDto>(
        `${API_BASE_URL}/delivery/perfil`,
        { method: 'GET' },
        token
      );
      return data;
    } catch (error) {
      notify('Error al obtener perfil de delivery', 'error');
      throw error;
    }
  }

  /**
   * Crear nuevo delivery
   */
  static async createDelivery(delivery: CreateDeliveryDto, token?: string): Promise<DeliveryDto> {
    try {
      const data = await this.makeRequest<DeliveryDto>(
        `${API_BASE_URL}/delivery`,
        {
          method: 'POST',
          body: JSON.stringify(delivery),
        },
        token
      );
      notify('Delivery creado exitosamente', 'success');
      return data;
    } catch (error) {
      notify('Error al crear delivery', 'error');
      throw error;
    }
  }

  /**
   * Actualizar delivery
   */
  static async updateDelivery(id: string, delivery: UpdateDeliveryDto, token?: string): Promise<DeliveryDto> {
    try {
      const data = await this.makeRequest<DeliveryDto>(
        `${API_BASE_URL}/delivery/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(delivery),
        },
        token
      );
      notify('Delivery actualizado exitosamente', 'success');
      return data;
    } catch (error) {
      notify('Error al actualizar delivery', 'error');
      throw error;
    }
  }

  /**
   * Eliminar delivery
   */
  static async deleteDelivery(id: string, token?: string): Promise<void> {
    try {
      await this.makeRequest<void>(
        `${API_BASE_URL}/delivery/${id}`,
        { method: 'DELETE' },
        token
      );
      notify('Delivery eliminado exitosamente', 'success');
    } catch (error) {
      notify('Error al eliminar delivery', 'error');
      throw error;
    }
  }

  /**
   * Asignar pedido a delivery
   */
  static async asignarPedido(asignacion: AsignarPedidoDeliveryDto, token?: string): Promise<DeliveryDto> {
    try {
      const data = await this.makeRequest<DeliveryDto>(
        `${API_BASE_URL}/delivery/asignar-pedido`,
        {
          method: 'POST',
          body: JSON.stringify(asignacion),
        },
        token
      );
      notify('Pedido asignado a delivery exitosamente', 'success');
      return data;
    } catch (error) {
      notify('Error al asignar pedido a delivery', 'error');
      throw error;
    }
  }

  /**
   * Obtener pedidos asignados al delivery autenticado
   */
  static async getMisPedidos(token: string): Promise<PedidoDeliveryDto[]> {
    try {
      const data = await this.makeRequest<PedidoDeliveryDto[]>(
        `${API_BASE_URL}/delivery/mis-pedidos`,
        { method: 'GET' },
        token
      );
      return data;
    } catch (error) {
      notify('Error al obtener mis pedidos', 'error');
      throw error;
    }
  }

  /**
   * Completar entrega de un pedido
   */
  static async completarEntrega(pedidoId: string, token: string): Promise<{ message: string }> {
    try {
      const data = await this.makeRequest<{ message: string }>(
        `${API_BASE_URL}/delivery/completar-entrega/${pedidoId}`,
        { method: 'POST' },
        token
      );
      notify('Entrega completada exitosamente', 'success');
      return data;
    } catch (error) {
      notify('Error al completar entrega', 'error');
      throw error;
    }
  }
} 