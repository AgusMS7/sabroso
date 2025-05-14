import axios, { AxiosError } from 'axios';
import { DetalleProducto } from '../../../Interfaces/ABM/DetalleProducto';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';

interface DetalleProductoRequestProps {
  detalle?: DetalleProducto;
  id?: string | number | null;
}

export const getDetalles = async ({ id }: DetalleProductoRequestProps) => {
  try {
    if (!id) {
      throw new Error('ID de artículo manufacturado es requerido');
    }
    
    const url = `${backend_url}/detalles-articulos-manufacturados/by-articulo-manufacturado/${id}`;
    console.log(`Obteniendo detalles para artículo manufacturado: ${id}`);
    
    const response = await axios.get(url);
    console.log('Detalles obtenidos:', response.data);
    
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(`Error al obtener detalles: ${error.message}`, 'error');
    throw error;
  }
};

export const createDetalle = async ({ detalle }: DetalleProductoRequestProps) => {
  try {
    if (!detalle) {
      throw new Error('El detalle es requerido');
    }
    
    const url = `${backend_url}/detalles-articulos-manufacturados/simple`;
    
    console.log('Creando detalle:', detalle);
    
    const detalleData = {
      cantidad: detalle.cantidad,
      articuloInsumoId: detalle.articuloInsumoId || detalle.idArticuloInsumo,
      articuloManufacturadoId: detalle.articuloManufacturadoId || detalle.idArticuloManufacturado
    };
    
    const response = await axios.post(url, detalleData);
    console.log('Detalle creado:', response.data);
    
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(`Error al crear detalle: ${error.message}`, 'error');
    throw error;
  }
};

export const updateDetalle = async ({ detalle }: DetalleProductoRequestProps) => {
  try {
    if (!detalle || !detalle.id) {
      throw new Error('El detalle con ID es requerido para actualizar');
    }
    
    const url = `${backend_url}/detalles-articulos-manufacturados/${detalle.id}`;
    
    const detalleData = {
      cantidad: detalle.cantidad,
      articuloInsumoId: detalle.articuloInsumoId || detalle.idArticuloInsumo,
      articuloManufacturadoId: detalle.articuloManufacturadoId || detalle.idArticuloManufacturado
    };
    
    console.log(`Actualizando detalle ${detalle.id}:`, detalleData);
    
    const response = await axios.put(url, detalleData);
    console.log('Detalle actualizado:', response.data);
    
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(`Error al actualizar detalle: ${error.message}`, 'error');
    throw error;
  }
};

export const deleteDetalle = async ({ id }: DetalleProductoRequestProps) => {
  try {
    if (!id) {
      throw new Error('El ID es requerido');
    }
    
    const url = `${backend_url}/detalles-articulos-manufacturados/hard/${id}`;
    console.log(`Eliminando detalle con ID: ${id}`);
    
    const response = await axios.delete(url);
    console.log('Detalle eliminado:', response.data);
    
    notify('Detalle eliminado correctamente', 'success');
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(`Error al eliminar detalle: ${error.message}`, 'error');
    throw error;
  }
};

export const deleteAllDetalles = async ({ id }: DetalleProductoRequestProps) => {
  try {
    if (!id) {
      throw new Error('El ID del artículo manufacturado es requerido');
    }
    
    const url = `${backend_url}/detalles-articulos-manufacturados/by-articulo-manufacturado/${id}`;
    console.log(`Eliminando todos los detalles para artículo manufacturado: ${id}`);
    
    const response = await axios.delete(url);
    console.log('Detalles eliminados');
    
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(`Error al eliminar detalles: ${error.message}`, 'error');
    console.error("Error completo al eliminar detalles:", error);
    console.error("URL utilizada:", `${backend_url}/detalles-articulos-manufacturados/by-articulo-manufacturado/${id}`);
    throw error;
  }
};
