import axios, { AxiosError } from 'axios';
import { ArticuloInsumo } from '../../../Interfaces/ABM/ArticuloInsumo';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import { debounce, throttle } from 'lodash';
import { THROTTLE_DELAY_SAVE_UPDATE, getApiUrl, throttleConfig } from '../BaseRequests';

interface IngredienteAddOrUpdateProps {
  ingrediente: ArticuloInsumo;
  imagen: File | null;
  id?: string | number | null;
}

// Función para convertir la imagen a base64
const convertImageToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

export const createIngrediente = async ({
  ingrediente,
  imagen,
}: IngredienteAddOrUpdateProps) => {
  try {
    const url = getApiUrl('articulos-insumo');
    
    let urlImagen = '';
    
    // Si hay imagen, convertirla a base64 o usar una URL temporal
    if (imagen) {
      try {
        // Puedes usar un servicio temporal para guardar la imagen o convertirla a base64
        const base64Image = await convertImageToBase64(imagen);
        urlImagen = base64Image;
      } catch (imgErr) {
        console.error("Error al procesar la imagen:", imgErr);
        // Si falla, usar una imagen por defecto
        urlImagen = 'https://via.placeholder.com/150';
      }
    }
    
    // Crear un objeto con los datos que espera el DTO
    const data = {
      denominacion: ingrediente.denominacion,
      precioCompra: ingrediente.precioCompra || 0,
      stockActual: ingrediente.stockActual || 0,
      stockMinimo: ingrediente.stockMinimo || 0,
      rubroArticuloId: ingrediente.rubroArticuloId,
      unidadMedidaId: ingrediente.unidadMedidaId,
      urlImagen: urlImagen // Incluir la URL de la imagen directamente en el DTO
    };
    
    console.log('DTO enviado al backend:', data);
    
    // Crear el ingrediente con todos los datos, incluyendo la imagen
    const response = await axios.post(url, data);
    
    console.log('Ingrediente creado:', response.data);
    
    // Mostrar dos notificaciones para asegurar visibilidad
    notify(`¡ÉXITO! El ingrediente "${ingrediente.denominacion}" ha sido creado correctamente`, 'success');
    
    // Añadir un timeout pequeño para asegurar que la segunda notificación aparezca
    setTimeout(() => {
      notify(`Ingrediente "${ingrediente.denominacion}" creado con ID: ${response.data.id}`, 'success');
    }, 300);
    
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('Error al crear ingrediente:', error);
    
    if (error.response) {
      console.error('Respuesta del servidor:', error.response.data);
      
      // Intentar extraer un mensaje de error más amigable
      let errorMessage = 'Error desconocido del servidor';
      
      try {
        const responseData = error.response.data;
        
        if (typeof responseData === 'string') {
          errorMessage = responseData;
        } else if (responseData.message) {
          errorMessage = Array.isArray(responseData.message) 
            ? responseData.message.join(', ') 
            : responseData.message;
        } else if (responseData.error) {
          errorMessage = responseData.error;
        }
      } catch (e) {
        console.error('Error al procesar el mensaje de error:', e);
      }
      
      notify(`Error: ${errorMessage}`, 'error');
    } else {
      notify(`Error al crear ingrediente: ${error.message}`, 'error');
    }
    
    throw error;
  }
};

export const updateIngrediente = async ({
  ingrediente,
  id,
  imagen,
}: IngredienteAddOrUpdateProps) => {
  try {
    if (!id) {
      throw new Error("ID del ingrediente es requerido para actualización");
    }
    
    const url = getApiUrl(`articulos-insumo/${id}`);
    
    let urlImagen = ingrediente.urlImagen || '';
    
    // Si hay una nueva imagen, procesarla
    if (imagen) {
      try {
        const base64Image = await convertImageToBase64(imagen);
        urlImagen = base64Image;
      } catch (imgErr) {
        console.error("Error al procesar la imagen:", imgErr);
        // Mantener la URL anterior si hay un error
      }
    }
    
    // Crear un objeto con los datos que espera el DTO
    const data = {
      denominacion: ingrediente.denominacion,
      precioCompra: ingrediente.precioCompra || 0,
      stockActual: ingrediente.stockActual || 0,
      stockMinimo: ingrediente.stockMinimo || 0,
      rubroArticuloId: ingrediente.rubroArticuloId,
      unidadMedidaId: ingrediente.unidadMedidaId,
      urlImagen: urlImagen // Incluir la URL de la imagen en el DTO
    };
    
    console.log('DTO enviado al backend para actualización:', data);
    
    // Actualizar el ingrediente con todos los datos
    const response = await axios.put(url, data);
    
    console.log('Ingrediente actualizado:', response.data);
    
    // Mostrar dos notificaciones para asegurar visibilidad
    notify(`¡ÉXITO! El ingrediente "${ingrediente.denominacion}" ha sido actualizado correctamente`, 'success');
    
    // Añadir un timeout pequeño para asegurar que la segunda notificación aparezca
    setTimeout(() => {
      notify(`Ingrediente "${ingrediente.denominacion}" actualizado con ID: ${id}`, 'success');
    }, 300);
    
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('Error al actualizar ingrediente:', error);
    
    if (error.response) {
      console.error('Respuesta del servidor:', error.response.data);
      
      // Intentar extraer un mensaje de error más amigable
      let errorMessage = 'Error desconocido del servidor';
      
      try {
        const responseData = error.response.data;
        
        if (typeof responseData === 'string') {
          errorMessage = responseData;
        } else if (responseData.message) {
          errorMessage = Array.isArray(responseData.message) 
            ? responseData.message.join(', ') 
            : responseData.message;
        } else if (responseData.error) {
          errorMessage = responseData.error;
        }
      } catch (e) {
        console.error('Error al procesar el mensaje de error:', e);
      }
      
      notify(`Error: ${errorMessage}`, 'error');
    } else {
      notify(`Error al actualizar ingrediente: ${error.message}`, 'error');
    }
    
    throw error;
  }
};

export const updateStock = async (id: string | number, cantidad: number, precio?: number, token?: string) => {
  try {
    let url = getApiUrl(`articulos-insumo/${id}/stock?cantidad=${cantidad}`);
    
    if (precio !== undefined) {
      url += `&precio=${precio}`;
    }

    console.log(`Actualizando stock del ingrediente ${id}:`, { cantidad, precio });
    
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await axios.patch(url, null, { headers });
    notify('Stock actualizado correctamente', 'success');
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('Error al actualizar stock:', error);
    notify(`Error al actualizar stock: ${error.message}`, 'error');
    throw error;
  }
};

export const updateIngredienteThrottled = throttle(
  updateIngrediente,
  THROTTLE_DELAY_SAVE_UPDATE,
  throttleConfig
);

export const createIngredienteThrottled = throttle(
  createIngrediente,
  THROTTLE_DELAY_SAVE_UPDATE,
  throttleConfig
);
