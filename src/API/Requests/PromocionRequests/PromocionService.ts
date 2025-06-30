import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import {
  PromocionDto,
  CreatePromocionDto,
  UpdatePromocionDto,
  GetPromocionesQueryDto,
  PaginatedPromocionesResponse,
  PromocionVigenteDto,
  PromocionActivaDto,
  PromocionProductoDto,
  CalculoDescuentoDto,
  VerificacionStockDto,
} from '../../../Interfaces/ABM/Promocion';

export class PromocionService {
  private static baseUrl = `${backend_url}/promocion`;

  // ================================
  // OPERACIONES CRUD BÁSICAS
  // ================================

  static async createPromocion(data: CreatePromocionDto): Promise<PromocionDto> {
    try {
      console.log('🚀 Frontend CREATE - Datos enviados:', {
        data,
        detallesCount: data.detalles?.length || 0,
        articulosIdsCount: data.articulosIds?.length || 0,
        detallesCompletos: data.detalles,
      });

      const response = await axios.post<PromocionDto>(this.baseUrl, data, {
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('✅ Respuesta del backend CREATE:', response.data);
      notify('Promoción creada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al crear promoción';
      console.error('Error al crear promoción:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async createPromocionWithImage(
    data: CreatePromocionDto,
    imagen?: File
  ): Promise<PromocionDto> {
    try {
      console.log('🚀 Frontend - Datos a enviar:', data);
      console.log(
        '🔍 sucursalId específicamente:',
        data.sucursalId,
        'tipo:',
        typeof data.sucursalId
      );

      // Limpiar datos eliminando campos undefined, null o vacíos
      const cleanedData = Object.keys(data).reduce((acc, key) => {
        const value = (data as any)[key];
        if (value !== undefined && value !== null && value !== '') {
          acc[key] = value;
        }
        return acc;
      }, {} as any);

      console.log('🧹 Frontend - Datos limpiados:', cleanedData);

      const formData = new FormData();

      // Agregar datos del formulario
      Object.keys(cleanedData).forEach((key) => {
        const value = cleanedData[key];
        if (value !== undefined && value !== null && value !== '') {
          if (key === 'detalles' && Array.isArray(value)) {
            // Enviar el array de detalles como JSON string (el transformer del backend lo parseará)
            const jsonString = JSON.stringify(value);
            console.log(`📝 Frontend - ${key}: ${jsonString} (tipo: ${typeof jsonString})`);
            formData.append('detalles', jsonString);
          } else if (key === 'articulosIds' && Array.isArray(value)) {
            // Retrocompatibilidad: Enviar el array como JSON string (el transformer del backend lo parseará)
            const jsonString = JSON.stringify(value);
            console.log(`📝 Frontend - ${key}: ${jsonString} (tipo: ${typeof jsonString})`);
            formData.append('articulosIds', jsonString);
          } else {
            console.log(`📝 Frontend - ${key}: ${value} (tipo: ${typeof value})`);
            formData.append(key, value.toString());
          }
        }
      });

      // Agregar imagen si existe
      if (imagen) {
        formData.append('imagen', imagen);
      }

      // Log del FormData para debugging
      console.log('📨 Frontend - FormData siendo enviado:');
      let hasSucursalId = false;
      for (let [key, value] of formData.entries()) {
        console.log(`  ${key}:`, value);
        if (key === 'sucursalId') {
          hasSucursalId = true;
        }
      }
      console.log('🔍 FormData contiene sucursalId:', hasSucursalId);

      const response = await axios.post<PromocionDto>(this.baseUrl, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      notify('Promoción creada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('❌ Error completo:', error);
      console.error('❌ Response data:', error.response?.data);
      console.error('❌ Response status:', error.response?.status);

      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al crear promoción';
      console.error('Error al crear promoción:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getPromociones(
    filters?: GetPromocionesQueryDto
  ): Promise<PaginatedPromocionesResponse> {
    try {
      const response = await axios.get<PromocionDto[]>(this.baseUrl, { params: filters });
      return {
        data: response.data,
        total: response.data.length,
        page: filters?.page || 1,
        totalPages: Math.ceil(response.data.length / (filters?.limit || 10)),
      };
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener promociones';
      console.error('Error al obtener promociones:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getPromocionesActivas(
    filters?: Omit<GetPromocionesQueryDto, 'activa'>
  ): Promise<PromocionActivaDto[]> {
    try {
      const response = await axios.get<PromocionActivaDto[]>(`${this.baseUrl}/activas`, {
        params: filters,
      });
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener promociones activas';
      console.error('Error al obtener promociones activas:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getPromocionesVigentes(
    filters?: Omit<GetPromocionesQueryDto, 'vigentes'>
  ): Promise<PromocionVigenteDto[]> {
    try {
      const response = await axios.get<PromocionVigenteDto[]>(`${this.baseUrl}/vigentes`, {
        params: filters,
      });
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener promociones vigentes';
      console.error(
        'Error al obtener promociones vigentes:',
        error.response?.data || error.message
      );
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
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener promoción';
      console.error(`Error al obtener promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async updatePromocion(id: string, data: UpdatePromocionDto): Promise<PromocionDto> {
    try {
      console.log('🔄 Frontend UPDATE (sin imagen) - Datos enviados:', {
        id,
        data,
        detallesCount: data.detalles?.length || 0,
        articulosIdsCount: data.articulosIds?.length || 0,
        detallesCompletos: data.detalles,
      });

      const response = await axios.put<PromocionDto>(`${this.baseUrl}/${id}`, data, {
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('✅ Respuesta del backend UPDATE:', response.data);
      notify('Promoción actualizada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al actualizar promoción';
      console.error(`Error al actualizar promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async updatePromocionWithImage(
    id: string,
    data: UpdatePromocionDto,
    imagen?: File
  ): Promise<PromocionDto> {
    try {
      console.log('🔄 Frontend UPDATE - Datos recibidos:', {
        id,
        data,
        tiendetalles: data.detalles?.length || 0,
        tieneArticulosIds: data.articulosIds?.length || 0,
      });

      // Limpiar datos eliminando campos undefined, null o vacíos, pero preservar arrays vacíos si son arrays
      const cleanedData = Object.keys(data).reduce((acc, key) => {
        const value = (data as any)[key];
        if (value !== undefined && value !== null) {
          // Para arrays, incluir incluso si están vacíos para que el backend sepa que se quieren limpiar
          if (Array.isArray(value) || (value !== '' && value !== 0)) {
            acc[key] = value;
          }
        }
        return acc;
      }, {} as any);

      console.log('🧹 Frontend UPDATE - Datos limpiados:', cleanedData);

      const formData = new FormData();

      // Agregar datos del formulario
      Object.keys(cleanedData).forEach((key) => {
        const value = cleanedData[key];
        if (value !== undefined && value !== null && value !== '') {
          if (key === 'detalles' && Array.isArray(value)) {
            // Enviar el array de detalles como JSON string (el transformer del backend lo parseará)
            formData.append('detalles', JSON.stringify(value));
          } else if (key === 'articulosIds' && Array.isArray(value)) {
            // Retrocompatibilidad: Enviar el array como JSON string (el transformer del backend lo parseará)
            formData.append('articulosIds', JSON.stringify(value));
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
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al actualizar promoción';
      console.error(`Error al actualizar promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // ================================
  // OPERACIONES DE ESTADO
  // ================================

  static async activatePromocion(id: string): Promise<PromocionDto> {
    try {
      const response = await axios.put<PromocionDto>(`${this.baseUrl}/${id}/activar`, {});
      notify('Promoción activada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al activar promoción';
      console.error(`Error al activar promoción ${id}:`, error.response?.data || error.message);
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
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al desactivar promoción';
      console.error(`Error al desactivar promoción ${id}:`, error.response?.data || error.message);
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
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al eliminar promoción';
      console.error(`Error al eliminar promoción ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // ================================
  // NUEVOS MÉTODOS PARA PROMOCIONES COMO PRODUCTOS
  // ================================

  static async getPromocionesComoProductos(sucursalId?: string): Promise<PromocionProductoDto[]> {
    try {
      const params = sucursalId ? { sucursalId } : {};
      const response = await axios.get<PromocionProductoDto[]>(`${this.baseUrl}/productos`, {
        params,
      });
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener promociones como productos';
      console.error(
        'Error al obtener promociones como productos:',
        error.response?.data || error.message
      );
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async calcularDescuento(promocionId: string): Promise<CalculoDescuentoDto> {
    try {
      const response = await axios.get<CalculoDescuentoDto>(
        `${this.baseUrl}/${promocionId}/descuento`
      );
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al calcular descuento de promoción';
      console.error(
        `Error al calcular descuento de promoción ${promocionId}:`,
        error.response?.data || error.message
      );
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async verificarStock(
    promocionId: string,
    cantidad: number = 1
  ): Promise<VerificacionStockDto> {
    try {
      const response = await axios.get<VerificacionStockDto>(
        `${this.baseUrl}/${promocionId}/stock`,
        {
          params: { cantidad },
        }
      );
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al verificar stock de promoción';
      console.error(
        `Error al verificar stock de promoción ${promocionId}:`,
        error.response?.data || error.message
      );
      notify(errorMsg, 'error');
      throw error;
    }
  }
}

export default PromocionService;
