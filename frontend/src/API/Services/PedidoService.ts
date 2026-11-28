/**
 * Servicio para la gestión de pedidos
 * Basado en la documentación de endpoints del backend
 */
import { apiService } from './ApiService';
import {
  CreatePedidoDto,
  PedidoDto,
  AltaPedidoDto,
  GetPedidosQueryDto,
  EstadoPedido,
  UpdatePedidoDto,
  DetallePedidoDto,
} from '../Types/pedido.types';
import { notify } from '../../components/Toast/ToastAlert';

// Interface para pedidos pendientes de entrega (para asignación a deliveries)
export interface PedidoPendiente {
  id: string;
  fechaPedido: string;
  total: number;
  cliente: {
    nombre: string;
    apellido: string;
    telefono: string;
  };
  domicilioEntrega?: {
    calle: string;
    numero: number;
    localidad: string;
  };
  tipoEnvio: string;
  estado: string;
}

export class PedidoService {
  private static instance: PedidoService;
  private endpoint = 'pedidos';

  private constructor() {
    // Constructor privado para patrón singleton
  }

  public static getInstance(): PedidoService {
    if (!PedidoService.instance) {
      PedidoService.instance = new PedidoService();
    }
    return PedidoService.instance;
  }

  /**
   * Crear un nuevo pedido
   */
  async createPedido(pedidoData: CreatePedidoDto, token?: string): Promise<PedidoDto> {
    try {
      const response = await apiService.post<PedidoDto>(this.endpoint, pedidoData, { token });
      notify('Pedido creado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear pedido';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Crear pedido completo (alta) - con cliente, domicilio y pedido
   */
  async createPedidoCompleto(pedidoData: AltaPedidoDto, token?: string): Promise<PedidoDto> {
    try {
      const response = await apiService.post<PedidoDto>(`${this.endpoint}/alta`, pedidoData, {
        token,
      });
      notify('Pedido creado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear pedido completo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener todos los pedidos con paginación
   */
  async getPedidos(
    filters?: GetPedidosQueryDto,
    token?: string
  ): Promise<{ data: PedidoDto[]; meta: any }> {
    try {
      const response = await apiService.get<any>(this.endpoint, filters, { token });

      // El API devuelve { data: [...], meta: {...} }
      if (response && response.data && Array.isArray(response.data) && response.meta) {
        return {
          data: response.data,
          meta: response.meta,
        };
      }

      // Fallback: si la respuesta es directamente un array (sin paginación)
      if (Array.isArray(response)) {
        return {
          data: response,
          meta: {
            totalItems: response.length,
            itemsPerPage: response.length,
            currentPage: 1,
            totalPages: 1,
          },
        };
      }

      // Si no hay datos válidos, devolver estructura vacía
      return {
        data: [],
        meta: {
          totalItems: 0,
          itemsPerPage: 0,
          currentPage: 1,
          totalPages: 0,
        },
      };
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener pedidos';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener pedidos por estado
   */
  async getPedidosByEstado(estado: EstadoPedido, token?: string): Promise<PedidoDto[]> {
    try {
      const response = await this.getPedidos({ estado }, token);
      return response.data;
    } catch (error: any) {
      const message =
        error.response?.data?.message || `Error al obtener pedidos con estado ${estado}`;
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener pedidos de usuario por Auth0 ID
   */
  async getPedidosByUsuario(auth0Id: string, token?: string): Promise<PedidoDto[]> {
    try {
      return await apiService.get<PedidoDto[]>(`${this.endpoint}/usuario/${auth0Id}`, undefined, {
        token,
      });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener pedidos del usuario';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener pedidos de un cliente específico
   */
  async getPedidosByCliente(clienteId: string, token?: string): Promise<PedidoDto[]> {
    try {
      return await apiService.get<PedidoDto[]>(`${this.endpoint}/cliente/${clienteId}`, undefined, {
        token,
      });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener pedidos del cliente';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener pedido por ID
   */
  async getPedidoById(id: string, token?: string): Promise<PedidoDto> {
    try {
      return await apiService.get<PedidoDto>(`${this.endpoint}/${id}`, undefined, { token });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Pedido no encontrado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener pedido completo (con todos los datos relacionados)
   * Requiere auth0Id del usuario autenticado
   */
  async getPedidoCompleto(id: string, auth0Id: string, token?: string): Promise<PedidoDto> {
    try {
      return await apiService.get<PedidoDto>(
        `${this.endpoint}/${id}/completo`,
        { auth0Id }, // Enviar auth0Id como query parameter
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener pedido completo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener detalles del pedido
   */
  async getDetallesPedido(id: string, token?: string): Promise<DetallePedidoDto[]> {
    try {
      return await apiService.get<DetallePedidoDto[]>(
        `${this.endpoint}/${id}/detalles`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener detalles del pedido';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Cambiar estado del pedido
   */
  async cambiarEstadoPedido(
    id: string,
    nuevoEstado: EstadoPedido,
    token?: string
  ): Promise<PedidoDto> {
    try {
      // El endpoint correcto es PUT /pedidos/{id}/estado/{estado}
      const response = await apiService.put<PedidoDto>(
        `${this.endpoint}/${id}/estado/${nuevoEstado}`,
        undefined, // No se envía body
        { token }
      );
      notify(`Estado del pedido cambiado a ${nuevoEstado}`, 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al cambiar estado del pedido';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Alias para cambiarEstadoPedido - mantiene compatibilidad
   */
  async cambiarEstado(id: string, nuevoEstado: EstadoPedido, token?: string): Promise<PedidoDto> {
    return this.cambiarEstadoPedido(id, nuevoEstado, token);
  }

  /**
   * Actualizar pedido
   */
  async updatePedido(id: string, pedidoData: UpdatePedidoDto, token?: string): Promise<PedidoDto> {
    try {
      const response = await apiService.put<PedidoDto>(`${this.endpoint}/${id}`, pedidoData, {
        token,
      });
      notify('Pedido actualizado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al actualizar pedido';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Eliminar pedido
   */
  async deletePedido(id: string, token?: string): Promise<void> {
    try {
      await apiService.delete<void>(`${this.endpoint}/${id}`, { token });
      notify('Pedido eliminado exitosamente', 'success');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al eliminar pedido';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Cancelar pedido
   */
  async cancelarPedido(id: string, token?: string): Promise<PedidoDto> {
    try {
      return await this.cambiarEstadoPedido(id, EstadoPedido.CANCELADO, token);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al cancelar pedido';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Anular pedido (establecer como nota de crédito)
   */
  async anularPedido(id: string, token?: string): Promise<PedidoDto> {
    try {
      return await this.cambiarEstadoPedido(id, EstadoPedido.NOTA_CREDITO, token);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al anular pedido';
      notify(message, 'error');
      throw error;
    }
  }

  // ================ MÉTODOS ESPECÍFICOS POR ROL ================

  /**
   * Obtener pedidos para delivery
   */
  async getPedidosDelivery(token?: string): Promise<PedidoDto[]> {
    try {
      const pendientesEntrega = await this.getPedidosByEstado(
        EstadoPedido.PENDIENTE_ENTREGA,
        token
      );
      const enCamino = await this.getPedidosByEstado(EstadoPedido.EN_CAMINO, token);

      // Validar que todas las respuestas son arrays
      const pendientesEntregaArray = Array.isArray(pendientesEntrega) ? pendientesEntrega : [];
      const enCaminoArray = Array.isArray(enCamino) ? enCamino : [];

      return [...pendientesEntregaArray, ...enCaminoArray];
    } catch (error) {
      notify('Error al obtener pedidos para delivery', 'error');
      throw error;
    }
  }

  /**
   * Obtener pedidos pendientes de entrega (para asignación a deliveries)
   */
  async getPedidosPendientesEntrega(token?: string): Promise<PedidoPendiente[]> {
    try {
      return await apiService.get<PedidoPendiente[]>(`${this.endpoint}/pendiente-entrega`, undefined, { token });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener pedidos pendientes de entrega';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener pedidos para cajero
   */
  async getPedidosCajero(token?: string): Promise<PedidoDto[]> {
    try {
      const pagados = await this.getPedidosByEstado(EstadoPedido.PAGADO, token);
      const pendientesPago = await this.getPedidosByEstado(EstadoPedido.PENDIENTE_PAGO, token);
      const pendientesEntrega = await this.getPedidosByEstado(
        EstadoPedido.PENDIENTE_ENTREGA,
        token
      );

      // Validar que todas las respuestas son arrays
      const pagadosArray = Array.isArray(pagados) ? pagados : [];
      const pendientesPagoArray = Array.isArray(pendientesPago) ? pendientesPago : [];
      const pendientesEntregaArray = Array.isArray(pendientesEntrega) ? pendientesEntrega : [];

      return [...pendientesPagoArray, ...pagadosArray, ...pendientesEntregaArray];
    } catch (error) {
      notify('Error al obtener pedidos para cajero', 'error');
      throw error;
    }
  }

  /**
   * Obtener pedidos para cocinero (solo los que están en PREPARACION)
   */
  async getPedidosCocinero(token?: string): Promise<PedidoDto[]> {
    try {
      // Solo traer pedidos que están en PREPARACION
      const enPreparacion = await this.getPedidosByEstado(EstadoPedido.PREPARACION, token);

      // Validar que la respuesta es un array
      const enPreparacionArray = Array.isArray(enPreparacion) ? enPreparacion : [];

      return enPreparacionArray;
    } catch (error) {
      notify('Error al obtener pedidos para cocinero', 'error');
      throw error;
    }
  }

  /**
   * Marcar pedido como completado
   */
  async marcarComoListo(id: string, token?: string): Promise<PedidoDto> {
    return await this.cambiarEstadoPedido(id, EstadoPedido.COMPLETADO, token);
  }

  /**
   * Marcar pedido como en camino
   */
  async marcarEnCamino(id: string, token?: string): Promise<PedidoDto> {
    return await this.cambiarEstadoPedido(id, EstadoPedido.EN_CAMINO, token);
  }

  /**
   * Marcar pedido como completado (alias)
   */
  async marcarEntregado(id: string, token?: string): Promise<PedidoDto> {
    return await this.cambiarEstadoPedido(id, EstadoPedido.COMPLETADO, token);
  }

  /**
   * Marcar pedido como pagado
   */
  async marcarPagado(id: string, token?: string): Promise<PedidoDto> {
    return await this.cambiarEstadoPedido(id, EstadoPedido.PAGADO, token);
  }
}

// Mantener compatibilidad con código existente
export const pedidoService = PedidoService.getInstance();
export default pedidoService;
