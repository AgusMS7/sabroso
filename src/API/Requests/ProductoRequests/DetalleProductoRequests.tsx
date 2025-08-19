import { AxiosError } from 'axios';
import { DetalleProducto } from '../../../Interfaces/ABM/DetalleProducto';
import { notify } from '../../../components/Toast/ToastAlert';
import { apiService } from '../../Services/ApiService';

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
    
    const response = await apiService.get(`detalles-articulos-manufacturados/by-articulo-manufacturado/${id}`);
    
    // Normalizar los datos para que siempre tengan la misma estructura
    let detalles = response.data;
    
    if (Array.isArray(detalles)) {
      // Asegurarnos que todos los detalles tienen los campos necesarios
      detalles = detalles.map(detalle => {
        // Normalizar nombres de campos para usar en el frontend
        return {
          ...detalle,
          idArticuloInsumo: detalle.articuloInsumoId || detalle.idArticuloInsumo,
          idArticuloManufacturado: detalle.articuloManufacturadoId || detalle.idArticuloManufacturado
        };
      });
      
      console.log(`Se encontraron ${detalles.length} detalles para el artículo manufacturado ${id}`);
    } else {
      console.warn('La respuesta no es un array como se esperaba:', response.data);
      detalles = [];
    }
    
    return detalles;
  } catch (err) {
    const error = err as AxiosError;
    
    if (error.response?.status === 404) {
      console.log(`No se encontraron detalles para el artículo manufacturado ${id}`);
      return []; // Devolver array vacío en lugar de error
    }
    
    console.error('Error al obtener detalles:', error);
    if (error.response?.data) {
      console.error('Respuesta del servidor:', error.response.data);
    }
    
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
    
    // Asegurar que tenemos datos válidos
    const articuloInsumoId = detalle.articuloInsumo?.id || detalle.idArticuloInsumo;
    const articuloManufacturadoId = detalle.articuloManufacturado?.id || detalle.idArticuloManufacturado;
    
    if (!articuloInsumoId) {
      console.error('Datos del detalle con error:', detalle);
      throw new Error('El ID del artículo insumo es requerido');
    }
    
    if (!articuloManufacturadoId) {
      console.error('Datos del detalle con error:', detalle);
      throw new Error('El ID del artículo manufacturado es requerido');
    }
    
    if (detalle.cantidad === null || detalle.cantidad === undefined) {
      console.error('Datos del detalle con error:', detalle);
      throw new Error('La cantidad es requerida');
    }
    
    console.log('Creando detalle:', detalle);
    
    const detalleData = {
      cantidad: detalle.cantidad,
      articuloInsumoId: articuloInsumoId,
      articuloManufacturadoId: articuloManufacturadoId
    };
    
    console.log('Datos enviados al backend:', detalleData);
    
    const response = await apiService.post('detalles-articulos-manufacturados', detalleData);
    console.log('Detalle creado:', response.data);
    
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('Error completo al crear detalle:', error);
    if (error.response?.data) {
      console.error('Respuesta del servidor:', error.response.data);
    }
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
    
    const articuloInsumoId = detalle.articuloInsumo?.id || detalle.idArticuloInsumo;
    const articuloManufacturadoId = detalle.articuloManufacturado?.id || detalle.idArticuloManufacturado;
    
    if (!articuloInsumoId) {
      console.error('Datos del detalle con error:', detalle);
      throw new Error('El ID del artículo insumo es requerido para actualizar');
    }
    
    if (!articuloManufacturadoId) {
      console.error('Datos del detalle con error:', detalle);
      throw new Error('El ID del artículo manufacturado es requerido para actualizar');
    }
    
    const detalleData = {
      cantidad: detalle.cantidad,
      articuloInsumoId: articuloInsumoId,
      articuloManufacturadoId: articuloManufacturadoId
    };
    
    console.log(`Actualizando detalle ${detalle.id}:`, detalleData);
    
    const response = await apiService.put(`detalles-articulos-manufacturados/${detalle.id}`, detalleData);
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
    
    const response = await apiService.delete(`detalles-articulos-manufacturados/${id}`);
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
    
    // Primero verificamos si hay detalles para eliminar
    try {
      const detallesActuales = await apiService.get(`detalles-articulos-manufacturados/by-articulo-manufacturado/${id}`);
      
      if (!detallesActuales.data || detallesActuales.data.length === 0) {
        console.log(`No se encontraron detalles para el artículo manufacturado ${id}, no es necesario eliminar`);
        return { message: 'No hay detalles para eliminar' };
      }
      
      console.log(`Se encontraron ${detallesActuales.data.length} detalles para eliminar`);
    } catch (checkErr) {
      // Si falla la verificación, continuamos con la eliminación de todos modos
      console.warn('Error al verificar detalles existentes, continuando con la eliminación:', checkErr);
    }
    
    const response = await apiService.delete(`detalles-articulos-manufacturados/by-articulo-manufacturado/${id}`);
    console.log('Detalles eliminados exitosamente');
    
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    
    // Manejo específico de errores según el código de respuesta
    if (error.response) {
      if (error.response.status === 404) {
        console.log('No se encontraron detalles para eliminar, continuando el proceso...');
        // No mostramos notificación de error ya que no es un error crítico
        return { message: 'No hay detalles para eliminar' };
      } else {
        console.error("Error del servidor al eliminar detalles:", error.response.data);
        notify(`Error del servidor al eliminar detalles: ${error.response.status}`, 'error');
      }
    } else {
      console.error("Error al eliminar detalles:", error.message);
      notify(`Error al eliminar detalles: ${error.message}`, 'error');
    }
    
    console.error("URL utilizada:", `${backend_url}/detalles-articulos-manufacturados/by-articulo-manufacturado/${id}`);
    throw error;
  }
};
