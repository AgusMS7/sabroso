import axios from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { Pedido } from '../../../Interfaces/ClientSide/Pedido';
import { AltaPedidoDto } from '../../../Interfaces/ClientSide/AltaPedidoDto'; // Nueva importación

export const postPedido = async (pedidoData: AltaPedidoDto, token?: string) => { // Token es opcional
  const config = token ? {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  } : {}; // Sin encabezados de autorización si no hay token
  
  const response = await axios.post(`${backend_url}/pedidos/alta`, pedidoData, config);
  return response;
};

export const getPedidos = async (userId: string) => {
  const response = await axios.get(`${backend_url}/pedidos/usuario/${userId}`);
  return response;
};

export const getPedido = async (id: string) => {
  const response = await axios.get(`${backend_url}/pedidos/${id}`);
  return response;
};

export const updatePedido = async (id: string, pedido: Pedido) => {
  const response = await axios.put(`${backend_url}/pedidos/${id}`, pedido);
  return response;
};

export const deletePedido = async (id: string) => {
  const response = await axios.delete(`${backend_url}/pedidos/${id}`);
  return response;
};