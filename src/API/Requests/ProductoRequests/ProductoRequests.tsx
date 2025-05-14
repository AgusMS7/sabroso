import axios, { AxiosError } from 'axios';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';
import { createDetalle, updateDetalle, deleteAllDetalles } from './DetalleProductoRequests';
import { DetalleProducto } from '../../../Interfaces/ABM/DetalleProducto';
import { backend_url } from '../../../Utils/ConstUtils';
import { debounce, throttle } from 'lodash';
import { THROTTLE_DELAY_SAVE_UPDATE, throttleConfig } from '../BaseRequests';
import { notify } from '../../../components/Toast/ToastAlert';
import { saveAs } from 'file-saver';

interface ProductoRequestProps {
  producto: ArticuloManufacturado;
  detalles: DetalleProducto[];
  imagen: File | null;
  id?: string | number | null;
}

export const createProducto = async ({
  producto,
  detalles,
  imagen,
}: ProductoRequestProps) => {
  try {
    const url = `${backend_url}/articulos-manufacturados/upload`;
    
    const formData = new FormData();
    
    formData.append('denominacion', producto.denominacion || '');
    formData.append('descripcion', producto.descripcion || '');
    formData.append('tiempoEstimadoCocina', String(producto.tiempoEstimadoCocina || 0));
    
    if (producto.precioVenta !== undefined && producto.precioVenta !== null) {
      formData.append('precioVenta', String(producto.precioVenta));
    }
    
    if (imagen) {
      formData.append('imagen', imagen);
    }

    console.log('Enviando datos a la API:', {
      url,
      producto,
      hayImagen: !!imagen
    });

    const response = await axios.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    const idArticuloManufacturado = response.data.id;
    console.log('Producto creado con ID:', idArticuloManufacturado);

    for (const detalle of detalles) {
      try {
        const detalleData = {
          cantidad: detalle.cantidad,
          articuloInsumoId: detalle.idArticuloInsumo,
          articuloManufacturadoId: idArticuloManufacturado
        };
        
        await createDetalle({ detalle: detalleData as DetalleProducto });
      } catch (err) {
        const error = err as AxiosError;
        notify(`Error al crear detalle: ${error.message}`, 'error');
        throw error;
      }
    }
    
    notify('Producto creado correctamente', 'success');
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(`Error al crear producto: ${error.message}`, 'error');
    throw error;
  }
};

export const updateProducto = async ({
  producto,
  detalles,
  imagen,
  id,
}: ProductoRequestProps) => {
  try {
    if (!id) {
      throw new Error('ID del producto es requerido para actualizar');
    }
    
    const url = `${backend_url}/articulos-manufacturados/${id}`;
    
    const updateData = {
      denominacion: producto.denominacion,
      descripcion: producto.descripcion,
      tiempoEstimadoCocina: producto.tiempoEstimadoCocina,
      precioVenta: producto.precioVenta
    };
    
    console.log('Actualizando producto:', {
      id,
      updateData
    });
    
    const response = await axios.put(url, updateData);
    console.log('Producto actualizado correctamente:', response.data);
    
    // Subir imagen si hay una nueva
    if (imagen) {
      console.log('Subiendo nueva imagen para el producto');
      const formData = new FormData();
      formData.append('imagen', imagen);
      
      try {
        const imagenResponse = await axios.post(`${backend_url}/articulos-manufacturados/${id}/imagen`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        console.log('Imagen subida correctamente:', imagenResponse.data);
      } catch (error) {
        console.error('Error al subir la imagen:', error);
        notify('Error al subir la imagen, pero el producto se actualizó', 'warning');
      }
    }

    try {
      // Eliminar los detalles existentes
      console.log('Eliminando detalles existentes del producto');
      await deleteAllDetalles({ id });
      console.log('Detalles eliminados correctamente');
    } catch (error) {
      console.error('Error al eliminar detalles existentes:', error);
      notify('No se pudieron eliminar los detalles antiguos, se intentará crear los nuevos', 'warning');
    }
    
    // Crear los nuevos detalles
    console.log('Creando nuevos detalles para el producto:', detalles.length, 'ingredientes');
    for (const detalle of detalles) {
      try {
        const detalleData = {
          cantidad: detalle.cantidad,
          articuloInsumoId: detalle.idArticuloInsumo,
          articuloManufacturadoId: id
        };
        
        const detalleResponse = await createDetalle({ detalle: detalleData as DetalleProducto });
        console.log('Detalle creado:', detalleResponse);
      } catch (err) {
        const error = err as AxiosError;
        console.error('Error al crear detalle:', error);
        notify(`Error al crear detalle: ${error.message}`, 'error');
      }
    }
    
    notify('Producto actualizado correctamente', 'success');
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('Error completo al actualizar producto:', error);
    console.error('Respuesta del servidor:', error.response?.data);
    notify(`Error al actualizar producto: ${error.message}`, 'error');
    throw error;
  }
};

export const getRankedProductos = async (fechas: [string, string]) => {
  try {
    const response = await axios.get(
      `${backend_url}/articulos-manufacturados/ranking?desde=${fechas[0]}&hasta=${fechas[1]}`
    );
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(error.message, 'error');
    throw error;
  }
};

export const downloadExcelRankedProductos = async (fechas: [string, string]) => {
  try {
    const response = await axios.get(
      `${backend_url}/articulos-manufacturados/ranking/excel?desde=${fechas[0]}&hasta=${fechas[1]}`,
      {
        responseType: 'blob',
      }
    );
    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    saveAs(blob, 'rankingProductos.xlsx');
    notify('Excel descargado correctamente', 'success');
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(error.message, 'error');
    throw error;
  }
};

export const updateProductoThrottled = throttle(
  updateProducto,
  THROTTLE_DELAY_SAVE_UPDATE,
  throttleConfig
);

export const createProductoThrottled = throttle(
  createProducto,
  THROTTLE_DELAY_SAVE_UPDATE,
  throttleConfig
);
