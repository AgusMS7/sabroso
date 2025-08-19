import { Pedido } from '../../../Interfaces/ClientSide/Pedido';
import { AltaPedidoDto } from '../../../Interfaces/ClientSide/AltaPedidoDto';
import { apiService } from '../../Services/ApiService';

export const postPedido = async (pedidoData: AltaPedidoDto, token?: string) => {
  const response = await apiService.post('pedidos/alta', pedidoData, { token });
  return response;
};

export const getPedidos = async (userId: string) => {
  const response = await apiService.get(`pedidos/usuario/${userId}`);
  return response;
};

export const getPedido = async (id: string) => {
  const response = await apiService.get(`pedidos/${id}`);
  return response;
};

export const updatePedido = async (id: string, pedido: Pedido) => {
  const response = await apiService.put(`pedidos/${id}`, pedido);
  return response;
};

export const deletePedido = async (id: string) => {
  const response = await apiService.delete(`pedidos/${id}`);
  return response;
};
