import { AxiosError } from 'axios';
import { notify } from '../../../components/Toast/ToastAlert';
import { apiService } from '../../Services/ApiService';

export const getAllFathers = async (token?: string) => {
  try {
    const response = await apiService.get('rubros-articulos/padres', undefined, { token });
    return response;
  } catch (err) {
    const error = err as AxiosError;
    console.error(`[getAllFathers] Error:`, error);
    notify(`Error al obtener categorías padre: ${error.message}`, 'error');
    throw error;
  }
};

export const getCategoryComplete = async (id: string | number, token?: string) => {
  try {
    const response = await apiService.get(`rubros-articulos/${id}`, undefined, { token });
    return response;
  } catch (err) {
    const error = err as AxiosError;
    console.error(`[getCategoryComplete] Error:`, error);
    notify(`Error al obtener detalles de categoría: ${error.message}`, 'error');
    throw error;
  }
};
