import axios from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { Pedido } from '../../../Interfaces/ClientSide/Pedido';

export const postPedido = async (pedido: Pedido) => {
  const response = await axios.post(`${backend_url}/pedidos`, pedido);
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