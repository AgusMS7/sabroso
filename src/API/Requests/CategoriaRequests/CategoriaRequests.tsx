import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import { getApiUrl } from '../BaseRequests';

export const getAllFathers = async () => {
  try {
    const url = getApiUrl('rubros-articulos/padres');
    console.log(`[getAllFathers] Realizando solicitud GET a: ${url}`);
    
    const response = await axios.get(url);
    console.log(`[getAllFathers] Respuesta:`, response.data);
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error(`[getAllFathers] Error:`, error);
    notify(`Error al obtener categorías padre: ${error.message}`, 'error');
    throw error;
  }
};

export const getCategoryComplete = async (id: string | number) => {
  try {
    const url = getApiUrl(`rubros-articulos/${id}`);
    console.log(`[getCategoryComplete] Realizando solicitud GET a: ${url}`);
    
    const response = await axios.get(url);
    console.log(`[getCategoryComplete] Respuesta:`, response.data);
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error(`[getCategoryComplete] Error:`, error);
    notify(`Error al obtener detalles de categoría: ${error.message}`, 'error');
    throw error;
  }
};
