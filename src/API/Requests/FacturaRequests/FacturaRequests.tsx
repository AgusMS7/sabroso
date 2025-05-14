import axios from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { Factura } from '../../../Interfaces/ClientSide/Factura';

export const getFacturas = async (userId: string) => {
  const response = await axios.get(`${backend_url}/factura/usuario/${userId}`);
  return response;
};

export const getFactura = async (id: string) => {
  const response = await axios.get(`${backend_url}/facturas/${id}`);
  return response;
};

export const createFactura = async (factura: Factura) => {
  const response = await axios.post(`${backend_url}/facturas`, factura);
  return response;
};

export const updateFactura = async (id: string, factura: Factura) => {
  const response = await axios.put(`${backend_url}/facturas/${id}`, factura);
  return response;
};

export const deleteFactura = async (id: string) => {
  const response = await axios.delete(`${backend_url}/facturas/${id}`);
  return response;
}; 