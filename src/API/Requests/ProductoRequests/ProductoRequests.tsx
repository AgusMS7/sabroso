import axios, { AxiosError } from 'axios';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';
import { createDetalle, updateDetalle, deleteAllDetalles } from './DetalleProductoRequests';
import { DetalleProducto } from '../../../Interfaces/ABM/DetalleProducto';
import { backend_url } from '../../../Utils/ConstUtils';
import { debounce, throttle } from 'lodash';
import { THROTTLE_DELAY_SAVE_UPDATE, throttleConfig } from '../BaseRequests';
import { notify } from '../../../components/Toast/ToastAlert';
import { saveAs } from 'file-saver';
import { calcularCostoEstimado } from '../../../Utils/CalculosUtils';

interface ProductoRequestProps {
  producto: ArticuloManufacturado;
  detalles: DetalleProducto[];
  imagen: File | null;
  id?: string | number | null;
}

// Función para convertir la imagen a base64 (igual que en IngredienteRequests)
const convertImageToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

export const createProducto = async ({ producto, detalles, imagen }: ProductoRequestProps) => {
  try {
    // Calcular el costo automáticamente antes de enviar
    const costoCalculado = calcularCostoEstimado(detalles);
    producto.costo = costoCalculado;

    const url = `${backend_url}/articulos-manufacturados`;
    let response;
    let idArticuloManufacturado;

    // --- LOG DE ENTRADA ---
    console.log('[createProducto] Iniciando creación de producto:', { producto, detalles, imagen });

    // Si hay imagen, convertirla a base64 y enviarla como urlImagen
    if (imagen) {
      try {
        const base64Image = await convertImageToBase64(imagen);
        producto.urlImagen = base64Image;
      } catch (imgErr) {
        console.error('Error al convertir imagen a base64:', imgErr);
        producto.urlImagen = 'https://via.placeholder.com/150';
      }
    }

    // Enviar siempre como JSON plano (no FormData)
    const data: any = {
      denominacion: producto.denominacion,
      descripcion: producto.descripcion,
      tiempoEstimadoCocina: producto.tiempoEstimadoCocina,
      precioVenta: producto.precioVenta,
      costo: producto.costo,
      urlImagen: producto.urlImagen,
    };
    if (producto.categoriaId) data.categoriaId = producto.categoriaId;
    console.log('[createProducto] Enviando JSON a la API:', { url, data });
    response = await axios.post(url, data, {
      headers: { 'Content-Type': 'application/json' },
    });

    idArticuloManufacturado = response?.data?.id;
    console.log('[createProducto] Producto creado con ID:', idArticuloManufacturado);

    // Crear detalles si existen y hay ID
    if (detalles && detalles.length > 0 && idArticuloManufacturado) {
      for (const detalle of detalles) {
        try {
          const detalleData = {
            cantidad: detalle.cantidad,
            articuloInsumoId: detalle.idArticuloInsumo,
            articuloManufacturadoId: idArticuloManufacturado,
          };
          await createDetalle({ detalle: detalleData as DetalleProducto });
        } catch (err) {
          const error = err as AxiosError;
          console.error('[createProducto] Error al crear detalle:', error);
          notify(`Error al crear detalle: ${error.message}`, 'error');
          throw error;
        }
      }
    }

    notify('Producto creado correctamente', 'success');
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('[createProducto] Error:', error);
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
      
      if (producto.categoriaId) {
        formData.append('categoriaId', producto.categoriaId);
        formData.append('categoria_id', producto.categoriaId); // compatibilidad snake_case
      }
      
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
        precioVenta: producto.precioVenta,
        categoriaId: producto.categoriaId,
      };
      
      console.log('Actualizando datos básicos del producto:', updateData);
      
      const response = await axios.put(url, updateData);
      console.log('Datos básicos actualizados correctamente:', response.data);
    }

    // Manejo mejorado de los detalles (ingredientes)
    try {
      console.log('=== PROCESANDO INGREDIENTES ===');
      console.log('Detalles recibidos:', detalles);
      console.log('Cantidad de detalles:', detalles?.length || 0);
      
      // Primero eliminar los detalles existentes
      console.log('Eliminando detalles existentes del producto');
      try {
        await deleteAllDetalles({ id });
        console.log('Detalles existentes eliminados correctamente');
      } catch (deleteError) {
        console.warn('Error al eliminar detalles existentes (puede que no haya detalles):', deleteError);
        // Continuamos aunque falle la eliminación, puede que no haya detalles existentes
      }
      
      // Crear los nuevos detalles solo si hay ingredientes
      if (detalles && detalles.length > 0) {
        console.log('Creando nuevos detalles para el producto:', detalles.length, 'ingredientes');
        
        // Validar cada detalle antes de enviarlo
        const detallesValidos = detalles.filter(detalle => {
          const idArticuloInsumo = detalle.idArticuloInsumo || detalle.articuloInsumo?.id;
          const tieneId = !!idArticuloInsumo;
          const tieneCantidad = detalle.cantidad && detalle.cantidad > 0;
          
          if (!tieneId) {
            console.error('Detalle sin ID de artículo insumo:', detalle);
          }
          if (!tieneCantidad) {
            console.error('Detalle sin cantidad válida:', detalle);
          }
          
          return tieneId && tieneCantidad;
        });
        
        console.log(`Detalles válidos: ${detallesValidos.length} de ${detalles.length}`);
        
        if (detallesValidos.length > 0) {
          // Crear detalles uno por uno para mejor manejo de errores
          const resultados = [];
          for (let i = 0; i < detallesValidos.length; i++) {
            const detalle = detallesValidos[i];
            try {
              const idArticuloInsumo = detalle.idArticuloInsumo || detalle.articuloInsumo?.id;
              
              const detalleData = {
                cantidad: Number(detalle.cantidad),
                idArticuloInsumo: idArticuloInsumo,
                idArticuloManufacturado: id,
                articuloInsumo: detalle.articuloInsumo,
                articuloManufacturado: null
              };
              
              console.log(`Creando detalle ${i + 1}/${detallesValidos.length}:`, detalleData);
              const resultado = await createDetalle({ detalle: detalleData as DetalleProducto });
              resultados.push(resultado);
              console.log(`Detalle ${i + 1} creado exitosamente:`, resultado);
              
            } catch (detalleError) {
              console.error(`Error al crear detalle ${i + 1}:`, detalleError);
              // Continuamos con los demás detalles
            }
          }
          
          console.log(`Detalles creados exitosamente: ${resultados.length}/${detallesValidos.length}`);
          
          if (resultados.length === 0) {
            notify('No se pudieron crear los ingredientes. Verifique los datos.', 'warning');
          } else if (resultados.length < detallesValidos.length) {
            notify(`Se crearon ${resultados.length} de ${detallesValidos.length} ingredientes`, 'warning');
          }
        } else {
          console.warn('No hay detalles válidos para crear');
          notify('No se encontraron ingredientes válidos para agregar', 'warning');
        }
      } else {
        console.log('No hay detalles para crear (producto sin ingredientes)');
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

export const getRankedProductos = async (fechas: [string, string], accessToken?: string) => {
  try {
    console.log(`Solicitando ranking desde ${fechas[0]} hasta ${fechas[1]}`);
    
    const headers: Record<string, string> = {};
    
    // Solo agregar el token si está disponible
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    
    const response = await axios.get(
      `${backend_url}/articulos-manufacturados/ranking?desde=${fechas[0]}&hasta=${fechas[1]}`,
      {
        headers
      }
    );
    
    console.log('Respuesta del ranking:', response.data);
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('Error al obtener ranking:', error.response?.data || error.message);
    notify(
          typeof error.response?.data === 'object' && error.response?.data !== null && 'message' in error.response.data
            ? String((error.response.data as { message?: string }).message)
            : typeof error.response?.data === 'string'
              ? error.response.data
              : 'Error al obtener el ranking',
          'error'
        );
    throw error;
  }
};

export const downloadExcelRankedProductos = async (fechas: [string, string], accessToken?: string) => {
  try {
    console.log(`📊 Generando reporte de ranking desde ${fechas[0]} hasta ${fechas[1]}`);
    
    const headers: Record<string, string> = {};
    
    // Solo agregar el token si está disponible
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    
    const response = await axios.get(
      `${backend_url}/articulos-manufacturados/ranking/excel?desde=${fechas[0]}&hasta=${fechas[1]}`,
      {
        headers
      }
    );
    
    // Crear un nombre de archivo más descriptivo para Excel con columnas estructuradas
    const fechaInicio = new Date(fechas[0]).toLocaleDateString('es-ES').replace(/\//g, '-');
    const fechaFin = new Date(fechas[1]).toLocaleDateString('es-ES').replace(/\//g, '-');
    const timestamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '_').replace(/-/g, '');
    const fileName = `Ranking_Productos_Columnas_${fechaInicio}_${fechaFin}_${timestamp}.csv`;
    
    // El backend ahora devuelve un objeto con data y headers
    if (response.data && response.data.data) {
      const csvContent = response.data.data;
      
      // Agregar BOM para UTF-8 y configurar para Excel en español
      const BOM = '\uFEFF';
      const csvWithBOM = BOM + csvContent;
      
      const blob = new Blob([csvWithBOM], {
        type: 'text/csv;charset=utf-8;header=present;separator=semicolon',
      });
      
      saveAs(blob, fileName);
      console.log('✅ Reporte generado y descargado exitosamente');
    } else {
      // Fallback para formato anterior
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      saveAs(blob, fileName.replace('.csv', '.xlsx'));
      console.log('✅ Archivo Excel descargado exitosamente');
    }
    
    notify('📊 Reporte de ranking descargado correctamente', 'success');
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('❌ Error al generar reporte:', error.response?.data || error.message);
    notify(
          typeof error.response?.data === 'object' &&
          error.response?.data !== null &&
          'message' in error.response.data &&
          typeof (error.response.data as { message?: string }).message === 'string'
            ? (error.response.data as { message?: string }).message ?? 'Error al generar el reporte'
            : typeof error.response?.data === 'string'
              ? error.response.data
              : 'Error al generar el reporte de ranking',
          'error'
        );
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
