import axios from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';

export interface DeliveryProfileResponse {
  id: string;
  usuarioId: string;
  email: string;
  dni: string;
  creado?: string;
}

export interface VerificarOCrearDeliveryResult {
  creado: boolean; // true si se creó ahora
  delivery: DeliveryProfileResponse | null;
  message?: string;
  error?: string;
}

export interface CreateDeliveryPayload {
  nombre?: string;
  apellido?: string;
  telefono?: string;
  email: string;
  dni: string;
  vehiculo?: string;
  patente?: string;
  fechaInicio?: string; // ISO date
}

export const getPerfilDelivery = async (token: string) => {
  const headers: Record<string,string> = { Authorization: `Bearer ${token}` };
  return axios.get(`${backend_url}/delivery/perfil`, { headers, timeout: 12000 });
};

export const createDelivery = async (payload: CreateDeliveryPayload) => {
  return axios.post(`${backend_url}/delivery`, payload, { timeout: 12000 });
};

/**
 * Verifica si el usuario con auth0Id y role DELIVERY tiene perfil delivery y lo crea si no existe.
 * El backend ya valida que el rol sea DELIVERY, aquí solo evitamos llamadas redundantes.
 */
export const verificarOCrearDelivery = async (_: string, token?: string): Promise<VerificarOCrearDeliveryResult> => {
  try {
    const headers: Record<string,string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const resp = await axios.post(`${backend_url}/delivery/verificar-o-crear`, {}, { headers, timeout: 12000 });
    // Normalizar: backend puede devolver directamente el delivery
    if (resp.data && resp.data.id && !resp.data.delivery) {
      return { creado: false, delivery: resp.data };
    }
    return resp.data;
  } catch (e: any) {
    if (e.response?.data) {
      return { creado: false, delivery: null, error: e.response.data.message || 'Error backend delivery' };
    }
    return { creado: false, delivery: null, error: e.message || 'Error desconocido delivery' };
  }
};
