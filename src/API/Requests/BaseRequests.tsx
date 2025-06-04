import axios, { AxiosError } from 'axios';
import { debounce, throttle } from 'lodash';

import { backend_url } from '../../Utils/ConstUtils';
import { Base } from '../BaseAPIInterface';
import { notify } from '../../components/Toast/ToastAlert';

interface RequestInterface {
  endpoint: string;
  id?: string | number;
  object?: Base;
  token?: string;
}

// Helper function to ensure the API URL is correctly formatted
export const getApiUrl = (path: string) => {
  if (backend_url.endsWith('/api')) {
    return `${backend_url}/${path}`;
  } else {
    return `${backend_url}/api/${path}`;
  }
};

export const getAll = async ({ endpoint, token }: RequestInterface) => {
  try {
    const url = getApiUrl(endpoint);
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await axios.get(url, { headers });
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(error.message, 'error');
    throw error;
  }
};

export const getAllActive = async ({ endpoint, token }: RequestInterface) => {
  try {
    const url = getApiUrl(endpoint);
    console.log(`[getAllActive] Realizando solicitud GET a: ${url}`);
    
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    console.log(`[getAllActive] Headers de solicitud:`, headers);
    
    const response = await axios.get(url, { headers });
    console.log(`[getAllActive] Respuesta exitosa:`, response.data);
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error(`[getAllActive] Error al obtener datos de ${endpoint}:`, error);
    console.error(`[getAllActive] Mensaje:`, error.message);
    console.error(`[getAllActive] Estado:`, error.response?.status);
    console.error(`[getAllActive] Datos:`, error.response?.data);
    
    notify(`Error al obtener datos de ${endpoint}: ${error.message}`, 'error');
    throw error;
  }
};

export const softDelete = async ({ id, endpoint, token }: RequestInterface) => {
  try {
    const url = getApiUrl(`${endpoint}/${id}`);
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await axios.delete(url, { headers });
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
    const url = getApiUrl(`${endpoint}/hard_delete/${id}`);
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await axios.delete(url, { headers });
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
    const url = getApiUrl(`${endpoint}/${id}`);
    console.log(`[getOne] Realizando solicitud GET a: ${url}`);
    
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    console.log(`[getOne] Headers de solicitud:`, headers);
    console.log(`[getOne] Obteniendo datos sin autenticación para: ${endpoint}/${id}`);
    
    const response = await axios.get(url, { headers });
    console.log(`[getOne] Respuesta exitosa:`, response.data);
    return response.data;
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
    const url = getApiUrl(`${endpoint}/${id}`);
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await axios.put(
      url,
      {
        ...object,
        id: id,
      },
      { headers }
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
    const url = getApiUrl(endpoint);
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await axios.post(url, object, { headers });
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
