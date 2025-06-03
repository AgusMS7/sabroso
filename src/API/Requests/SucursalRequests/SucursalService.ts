import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import {
  SucursalDto,
  CreateSucursalDto,
  UpdateSucursalDto,
  GetSucursalesQueryDto,
  PaginatedSucursalesResponse
} from '../../../Interfaces/ABM/Sucursal';

export class SucursalService {
  private static baseUrl = `${backend_url}/sucursales`;

  static async createSucursal(data: CreateSucursalDto): Promise<SucursalDto> {
    try {
      const response = await axios.post<SucursalDto>(this.baseUrl, data, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Sucursal creada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al crear sucursal';
      console.error('Error al crear sucursal:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getSucursales(filters?: GetSucursalesQueryDto): Promise<PaginatedSucursalesResponse> {
    try {
      const response = await axios.get<PaginatedSucursalesResponse>(this.baseUrl, { params: filters });
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al obtener sucursales';
      console.error('Error al obtener sucursales:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getSucursalById(id: string): Promise<SucursalDto> {
    try {
      const response = await axios.get<SucursalDto>(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al obtener sucursal';
      console.error(`Error al obtener sucursal ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async updateSucursal(id: string, data: UpdateSucursalDto): Promise<SucursalDto> {
    try {
      const response = await axios.patch<SucursalDto>(`${this.baseUrl}/${id}`, data, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Sucursal actualizada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al actualizar sucursal';
      console.error(`Error al actualizar sucursal ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async deactivateSucursal(id: string): Promise<SucursalDto> {
    try {
      const response = await axios.patch<SucursalDto>(`${this.baseUrl}/${id}/deactivate`, {}); 
      notify('Sucursal desactivada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al desactivar sucursal';
      console.error(`Error al desactivar sucursal ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async activateSucursal(id: string): Promise<SucursalDto> {
    try {
      const response = await axios.patch<SucursalDto>(`${this.baseUrl}/${id}/activate`, {});
      notify('Sucursal activada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al activar sucursal';
      console.error(`Error al activar sucursal ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }
  
  // Opcional: Eliminar permanentemente si el backend lo soporta
  // static async deleteSucursalHard(id: string): Promise<void> {
  //   try {
  //     await axios.delete(`${this.baseUrl}/${id}/hard-delete`);
  //     notify('Sucursal eliminada permanentemente', 'success');
  //   } catch (err) {
  //     const error = err as AxiosError;
  //     console.error(`Error al eliminar sucursal permanentemente ${id}:`, error.response?.data || error.message);
  //     notify(`Error al eliminar sucursal: ${error.message}`, 'error');
  //     throw error;
  //   }
  // }
}

export default SucursalService; 