import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import {
  PedidoDto,
  CreatePedidoDto,
  UpdatePedidoDto,
  UpdateEstadoPedidoDto,
  GetPedidosQueryDto,
} from '../../../Interfaces/ABM/Pedido';

// Interfaz para la respuesta paginada
export interface PaginatedPedidosResponse {
  data: PedidoDto[];
  meta: {
    totalItems: number;
    itemsPerPage: number;
    currentPage: number;
    totalPages: number;
  };
}

export class PedidoService {
  private static baseUrl = `${backend_url}/pedidos`; // Ajustar según el endpoint real del backend

  // Crear un nuevo pedido
  static async createPedido(pedidoData: CreatePedidoDto): Promise<PedidoDto> {
    try {
      const response = await axios.post<PedidoDto>(this.baseUrl, pedidoData, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Pedido creado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al crear pedido:', error.response?.data || error.message);
      notify(`Error al crear pedido: ${error.message}`, 'error');
      throw error;
    }
  }

  // Obtener todos los pedidos con filtros y paginación
  static async getPedidos(filters?: GetPedidosQueryDto): Promise<PaginatedPedidosResponse> {
    try {
      // El backend debe estar preparado para recibir page y limit, y devolver la estructura PaginatedPedidosResponse
      const response = await axios.get<PaginatedPedidosResponse>(this.baseUrl, { params: filters });
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al obtener pedidos:', error.response?.data || error.message);
      notify(`Error al obtener pedidos: ${error.message}`, 'error');
      throw error;
    }
  }

  // Obtener un pedido por su ID
  static async getPedidoById(id: string): Promise<PedidoDto> {
    try {
      const response = await axios.get<PedidoDto>(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al obtener pedido ${id}:`, error.response?.data || error.message);
      notify(`Error al obtener pedido: ${error.message}`, 'error');
      throw error;
    }
  }

  // Obtener un pedido completo con todos los detalles por su ID
  static async getPedidoCompleto(id: string): Promise<PedidoDto> {
    try {
      const response = await axios.get<PedidoDto>(`${this.baseUrl}/${id}/completo`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al obtener pedido completo ${id}:`, error.response?.data || error.message);
      notify(`Error al obtener pedido completo: ${error.message}`, 'error');
      throw error;
    }
  }

  // Actualizar un pedido (generalmente estado o datos menores)
  static async updatePedido(id: string, pedidoData: UpdatePedidoDto): Promise<PedidoDto> {
    try {
      const response = await axios.put<PedidoDto>(`${this.baseUrl}/${id}`, pedidoData, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Pedido actualizado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al actualizar pedido ${id}:`, error.response?.data || error.message);
      notify(`Error al actualizar pedido: ${error.message}`, 'error');
      throw error;
    }
  }
  
  // Actualizar solo el estado de un pedido
  static async updateEstadoPedido(id: string, estadoData: UpdateEstadoPedidoDto): Promise<PedidoDto> {
    try {
      // El backend podría tener un endpoint específico como PATCH /pedidos/{id}/estado
      const response = await axios.patch<PedidoDto>(`${this.baseUrl}/${id}/estado`, estadoData, { 
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Estado del pedido actualizado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al actualizar estado del pedido ${id}:`, error.response?.data || error.message);
      notify(`Error al actualizar estado del pedido: ${error.message}`, 'error');
      throw error;
    }
  }

  // Cancelar un pedido (ejemplo de acción específica, podría ser un updateEstado)
  static async cancelarPedido(id: string): Promise<PedidoDto> {
    try {
      // Esto podría ser un PATCH a /pedidos/{id}/cancelar o un PUT con estado: CANCELADO
      const response = await axios.patch<PedidoDto>(`${this.baseUrl}/${id}/cancelar`, {});
      notify('Pedido cancelado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al cancelar pedido ${id}:`, error.response?.data || error.message);
      notify(`Error al cancelar pedido: ${error.message}`, 'error');
      throw error;
    }
  }

  // Eliminar un pedido (si aplica y el backend lo soporta)
  // Generalmente los pedidos no se eliminan físicamente, se cancelan o archivan.
  /*
  static async deletePedido(id: string): Promise<void> {
    try {
      await axios.delete(`${this.baseUrl}/${id}`);
      notify('Pedido eliminado correctamente', 'success');
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al eliminar pedido ${id}:`, error.response?.data || error.message);
      notify(`Error al eliminar pedido: ${error.message}`, 'error');
      throw error;
    }
  }
  */
}

export default PedidoService; 