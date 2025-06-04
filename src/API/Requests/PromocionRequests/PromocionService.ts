import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import {
  PromocionDto,
  CreatePromocionDto,
  UpdatePromocionDto,
  GetPromocionesQueryDto,
  PaginatedPromocionesResponse
} from '../../../Interfaces/ABM/Promocion';
import { objectToFormData } from '../../../Utils/ToFormData';

export class PromocionService {
  private static baseUrl = `${backend_url}/promociones`;

  static async createPromocionWithImage(data: CreatePromocionDto): Promise<PromocionDto> {
    try {
      const formData = objectToFormData(data);
      const response = await axios.post<PromocionDto>(this.baseUrl, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      notify('Promoción creada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = (error.response?.data as { message?: string })?.message || error.message || 'Error al crear promoción';
      console.error('Error al crear promoción:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getPromociones(filters?: GetPromocionesQueryDto): Promise<PaginatedPromocionesResponse> {
    try {
      const response = await axios.get<PaginatedPromocionesResponse>(this.baseUrl, { params: filters });
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = (error.response?.data as { message?: string })?.message || error.message || 'Error al obtener promociones';
      console.error('Error al obtener promociones:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getPromocionById(id: string): Promise<PromocionDto> {
    try {
      const response = await axios.get<PromocionDto>(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = (error.response?.data as { message?: string })?.message || error.message || 'Error al obtener promoción';
      console.error(`Error al obtener promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async updatePromocionWithImage(id: string, data: UpdatePromocionDto): Promise<PromocionDto> {
    try {
      const formData = objectToFormData(data);
      const response = await axios.patch<PromocionDto>(`${this.baseUrl}/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      notify('Promoción actualizada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = (error.response?.data as { message?: string })?.message || error.message || 'Error al actualizar promoción';
      console.error(`Error al actualizar promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async updatePromocion(id: string, data: Omit<UpdatePromocionDto, 'imagen'>): Promise<PromocionDto> {
    try {
      const response = await axios.patch<PromocionDto>(`${this.baseUrl}/${id}/no-image`, data, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Promoción actualizada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = (error.response?.data as { message?: string })?.message || error.message || 'Error al actualizar promoción';
      console.error(`Error al actualizar promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async deactivatePromocion(id: string): Promise<PromocionDto> {
    try {
      const response = await axios.patch<PromocionDto>(`${this.baseUrl}/${id}/deactivate`, {}); 
      notify('Promoción desactivada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = (error.response?.data as { message?: string })?.message || error.message || 'Error al desactivar promoción';
      console.error(`Error al desactivar promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async activatePromocion(id: string): Promise<PromocionDto> {
    try {
      const response = await axios.patch<PromocionDto>(`${this.baseUrl}/${id}/activate`, {});
      notify('Promoción activada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = (error.response?.data as { message?: string })?.message || error.message || 'Error al activar promoción';
      console.error(`Error al activar promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }
}

export default PromocionService; 