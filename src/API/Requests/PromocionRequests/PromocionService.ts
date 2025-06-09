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
  private static baseUrl = `${backend_url}/promocion`;

  static async createPromocionWithImage(data: CreatePromocionDto, imagen?: File): Promise<PromocionDto> {
    try {
      const formData = new FormData();
      
      // Agregar datos del formulario
      Object.keys(data).forEach(key => {
        const value = (data as any)[key];
        if (value !== undefined && value !== null) {
          if (key === 'articulosIds' && Array.isArray(value)) {
            value.forEach((id: string) => formData.append('articulosIds[]', id));
          } else {
            formData.append(key, value.toString());
          }
        }
      });
      
      // Agregar imagen si existe
      if (imagen) {
        formData.append('imagen', imagen);
      }
      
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
      // Si no hay filtros, usar endpoint básico que devuelve todas las promociones
      if (!filters || Object.keys(filters).length === 0) {
        const response = await axios.get<PromocionDto[]>(this.baseUrl);
        return {
          data: response.data,
          total: response.data.length,
          page: 1,
          totalPages: 1
        };
      }
      
      const response = await axios.get<PromocionDto[]>(this.baseUrl, { params: filters });
      return {
        data: response.data,
        total: response.data.length,
        page: 1,
        totalPages: 1
      };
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

  static async updatePromocionWithImage(id: string, data: UpdatePromocionDto, imagen?: File): Promise<PromocionDto> {
    try {
      const formData = new FormData();
      
      // Agregar datos del formulario
      Object.keys(data).forEach(key => {
        const value = (data as any)[key];
        if (value !== undefined && value !== null) {
          if (key === 'articulosIds' && Array.isArray(value)) {
            value.forEach((id: string) => formData.append('articulosIds[]', id));
          } else {
            formData.append(key, value.toString());
          }
        }
      });
      
      // Agregar imagen si existe
      if (imagen) {
        formData.append('imagen', imagen);
      }
      
      const response = await axios.put<PromocionDto>(`${this.baseUrl}/${id}`, formData, {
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

  static async updatePromocion(id: string, data: UpdatePromocionDto): Promise<PromocionDto> {
    try {
      const response = await axios.put<PromocionDto>(`${this.baseUrl}/${id}`, data, {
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
      const response = await axios.put<PromocionDto>(`${this.baseUrl}/${id}/desactivar`, {}); 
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
      const response = await axios.put<PromocionDto>(`${this.baseUrl}/${id}/activar`, {});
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

  static async deletePromocion(id: string): Promise<void> {
    try {
      await axios.delete(`${this.baseUrl}/${id}`);
      notify('Promoción eliminada correctamente', 'success');
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = (error.response?.data as { message?: string })?.message || error.message || 'Error al eliminar promoción';
      console.error(`Error al eliminar promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }
}

export default PromocionService; 