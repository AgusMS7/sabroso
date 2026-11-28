import { AxiosError } from 'axios';
import { debounce, throttle } from 'lodash';

import { backend_url } from '../../Utils/ConstUtils';
import { Base } from '../BaseAPIInterface';
import { notify } from '../../components/Toast/ToastAlert';
import { apiService } from '../Services/ApiService';

interface RequestInterface {
  endpoint: string;
  id?: string | number;
  object?: Base;
  token?: string;
}

// Helper function to ensure the API URL is correctly formatted (for backward compatibility)
export const getApiUrl = (path: string) => {
  // Remove leading slash from path if present
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;

  // backend_url should already include /api from environment variable
  return `${backend_url}/${cleanPath}`;
};

export const getAll = async ({ endpoint, token }: RequestInterface) => {
  try {
    const response = await apiService.get(endpoint, undefined, { token });
    return response;
  } catch (err) {
    const error = err as AxiosError;
    notify(error.message, 'error');
    throw error;
  }
};

export const getAllActive = async ({ endpoint, token }: RequestInterface) => {
  try {
    const response = await apiService.get(endpoint, undefined, { token });
    return response;
  } catch (err) {
    const error = err as AxiosError;
    notify(`Error al obtener datos de ${endpoint}: ${error.message}`, 'error');
    throw error;
  }
};

export const softDelete = async ({ id, endpoint, token }: RequestInterface) => {
  try {
    const response = await apiService.delete(`${endpoint}/${id}`, { token });
    notify('Eliminado correctamente', 'success');
    return response;
  } catch (err) {
    const error = err as AxiosError;
    notify(error.message, 'error');
    throw error;
  }
};

export const hardDelete = async ({ id, endpoint, token }: RequestInterface) => {
  try {
    const response = await apiService.delete(`${endpoint}/hard_delete/${id}`, { token });
    notify('Eliminado permanentemente', 'success');
    return response;
  } catch (err) {
    const error = err as AxiosError;
    notify(error.message, 'error');
    throw error;
  }
};

export const getOne = async ({ id, endpoint, token }: RequestInterface) => {
  try {
    const response = await apiService.get(`${endpoint}/${id}`, undefined, { token });
    return response;
  } catch (err) {
    const error = err as AxiosError;
    console.error(`[getOne] Error al obtener ${endpoint}/${id}:`, error);
    console.error(`[getOne] Mensaje:`, error.message);
    console.error(`[getOne] Estado:`, error.response?.status);
    console.error(`[getOne] Datos:`, error.response?.data);

    notify(`Error al obtener ${endpoint}: ${error.message}`, 'error');
    throw error;
  }
};

export const update = async ({ endpoint, object, id, token }: RequestInterface) => {
  try {
    if (!object) {
      throw new Error('El objeto es requerido');
    }
    const response = await apiService.put(
      `${endpoint}/${id}`,
      {
        ...object,
        id: id,
      },
      { token }
    );
    notify('Actualizado correctamente', 'success');
    return response;
  } catch (err) {
    const error = err as AxiosError;
    notify(error.message, 'error');
    throw error;
  }
};

export const save = async ({ endpoint, object, token }: RequestInterface) => {
  try {
    if (!object) {
      throw new Error('El objeto es requerido');
    }
    const response = await apiService.post(endpoint, object, { token });
    notify('Guardado correctamente', 'success');
    return response;
  } catch (err) {
    const error = err as AxiosError;
    notify(error.message, 'error');
    throw error;
  }
};

// DEBOUNCED FUNCTIONS

export const THROTTLE_DELAY_SAVE_UPDATE = 2000;
export const DEBOUNCE_DELAY_GET = 500;
export const throttleConfig = { leading: true, trailing: false };

export const getAllDebounced = debounce(getAll, DEBOUNCE_DELAY_GET);
export const softDeleteDebounced = debounce(softDelete, DEBOUNCE_DELAY_GET);
export const hardDeleteDebounced = debounce(hardDelete, DEBOUNCE_DELAY_GET);
export const getOneDebounced = debounce(getOne, DEBOUNCE_DELAY_GET);
export const saveThrottled = throttle(save, THROTTLE_DELAY_SAVE_UPDATE, throttleConfig);
export const updateThrottled = throttle(update, THROTTLE_DELAY_SAVE_UPDATE, throttleConfig);
