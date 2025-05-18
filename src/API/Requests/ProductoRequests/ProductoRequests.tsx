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
    
    console.log('Iniciando actualización del producto con ID:', id);
    
    // Si hay una nueva imagen, primero actualizamos la imagen usando el endpoint /upload
    // similar a la creación de un producto nuevo
    if (imagen) {
      console.log('Subiendo nueva imagen para el producto');
      
      const formData = new FormData();
      formData.append('denominacion', producto.denominacion || '');
      formData.append('descripcion', producto.descripcion || '');
      formData.append('tiempoEstimadoCocina', String(producto.tiempoEstimadoCocina || 0));
      
      if (producto.precioVenta !== undefined && producto.precioVenta !== null) {
        formData.append('precioVenta', String(producto.precioVenta));
      }
      
      formData.append('imagen', imagen);
      
      // Usar el endpoint de upload que maneja la imagen correctamente
      const url = `${backend_url}/articulos-manufacturados/upload/${id}`;
      
      try {
        const response = await axios.put(url, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        console.log('Producto actualizado con nueva imagen:', response.data);
        
        // El endpoint de upload ya actualiza todos los datos del producto,
        // no es necesario hacer una segunda llamada para actualizar los datos básicos
      } catch (error) {
        console.error('Error al actualizar producto con nueva imagen:', error);
        // Si falla la actualización con imagen, intentamos la actualización normal sin imagen
        throw error;
      }
    } else {
      // Si no hay nueva imagen, actualizamos solo los datos básicos
      const url = `${backend_url}/articulos-manufacturados/${id}`;
      
      const updateData = {
        denominacion: producto.denominacion,
        descripcion: producto.descripcion,
        tiempoEstimadoCocina: producto.tiempoEstimadoCocina,
        precioVenta: producto.precioVenta
      };
      
      console.log('Actualizando datos básicos del producto:', updateData);
      
      const response = await axios.put(url, updateData);
      console.log('Datos básicos actualizados correctamente:', response.data);
    }

    // Manejo mejorado de los detalles (ingredientes)
    try {
      // Eliminar los detalles existentes
      console.log('Eliminando detalles existentes del producto');
      await deleteAllDetalles({ id });
      console.log('Detalles eliminados correctamente');
      
      // Crear los nuevos detalles
      if (detalles && detalles.length > 0) {
        console.log('Creando nuevos detalles para el producto:', detalles.length, 'ingredientes');
        console.log('Ejemplo del primer detalle:', detalles[0]);
        
        // Usar Promise.all para crear todos los detalles en paralelo y mejorar el rendimiento
        const detallePromises = detalles.map(detalle => {
          // Asegurar que tenemos el ID del artículo insumo
          const idArticuloInsumo = detalle.idArticuloInsumo || detalle.articuloInsumo?.id;
          
          if (!idArticuloInsumo) {
            console.error('Detalle sin ID de artículo insumo:', detalle);
            throw new Error(`Detalle sin ID de artículo insumo: ${detalle.denominacion || 'sin denominación'}`);
          }
          
          // Preparar los datos tal como los espera el backend
          const detalleData = {
            cantidad: detalle.cantidad,
            idArticuloInsumo: idArticuloInsumo,
            idArticuloManufacturado: id,
            // Mantener los objetos completos si están disponibles
            articuloInsumo: detalle.articuloInsumo,
            articuloManufacturado: null
          };
          
          console.log('Preparando detalle para crear:', detalleData);
          return createDetalle({ detalle: detalleData as DetalleProducto });
        });
        
        const resultados = await Promise.all(detallePromises);
        console.log('Todos los detalles creados correctamente:', resultados.length);
      } else {
        console.log('No hay detalles para crear');
      }
    } catch (error) {
      console.error('Error en el manejo de detalles:', error);
      notify('Hubo un problema al actualizar los ingredientes, pero los datos básicos fueron actualizados', 'warning');
      // No lanzamos el error para que la actualización del producto se considere exitosa
    }
    
    notify('Producto actualizado correctamente', 'success');
    return { id, ...producto }; // Devolvemos un objeto con los datos actualizados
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
