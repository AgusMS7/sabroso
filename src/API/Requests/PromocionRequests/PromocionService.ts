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
  // Fixed base URL to match backend documentation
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

      // Clean data before sending - only include defined, non-null, non-empty values
      const cleanedData = Object.keys(data).reduce((acc, key) => {
        const value = (data as any)[key];

        // Include the field only if it has a valid value
        if (value !== undefined && value !== null && value !== '') {
          // For arrays, include even if empty to allow clearing
          if (Array.isArray(value) || value !== 0) {
            console.log(`✅ Including field ${key}:`, value);
            acc[key] = value;
          }
        } else {
          console.log(`❌ Excluding field ${key}:`, { value, reason: 'undefined/null/empty' });
        }
        return acc;
      }, {} as any);

      const response = await axios.post<PromocionDto>(this.baseUrl, cleanedData, {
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
      console.error('��� Error al crear promoción:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async createPromocionWithImage(
    data: CreatePromocionDto,
    imagen?: File
  ): Promise<PromocionDto> {
    try {
      console.log('🚀 Frontend CREATE WITH IMAGE - Datos enviados:', {
        data,
        tieneImagen: !!imagen,
        detallesCount: data.detalles?.length || 0,
      });

      // Clean data before sending - only include defined, non-null, non-empty values
      const cleanedData = Object.keys(data).reduce((acc, key) => {
        const value = (data as any)[key];

        // Include the field only if it has a valid value
        if (value !== undefined && value !== null && value !== '') {
          // For arrays, include even if empty to allow clearing
          if (Array.isArray(value) || value !== 0) {
            console.log(`✅ Including field ${key}:`, value);
            acc[key] = value;
          }
        } else {
          console.log(`❌ Excluding field ${key}:`, { value, reason: 'undefined/null/empty' });
        }
        return acc;
      }, {} as any);

      const formData = new FormData();

      // Add form data
      Object.keys(cleanedData).forEach((key) => {
        const value = cleanedData[key];
        if (value !== undefined && value !== null && value !== '') {
          if (key === 'detalles' && Array.isArray(value)) {
            formData.append('detalles', JSON.stringify(value));
          } else if (key === 'articulosIds' && Array.isArray(value)) {
            formData.append('articulosIds', JSON.stringify(value));
          } else {
            formData.append(key, value.toString());
          }
        }
      });

      // Add image if exists
      if (imagen) {
        formData.append('imagen', imagen);
      }

      const response = await axios.post<PromocionDto>(this.baseUrl, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      console.log('✅ Respuesta del backend CREATE WITH IMAGE:', response.data);
      notify('Promoción creada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('❌ Error completo:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al crear promoción';
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getPromociones(
    filters?: GetPromocionesQueryDto
  ): Promise<PaginatedPromocionesResponse> {
    try {
      console.log('🔍 Frontend GET PROMOCIONES - Filtros:', filters);

      const response = await axios.get<PromocionDto[]>(this.baseUrl, { params: filters });
      console.log('✅ Respuesta del backend GET:', response.data);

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
      console.error('❌ Error al obtener promociones:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getPromocionesActivas(
    filters?: Omit<GetPromocionesQueryDto, 'activa'>
  ): Promise<PromocionActivaDto[]> {
    try {
      console.log('🔍 Frontend GET PROMOCIONES ACTIVAS - Filtros:', filters);

      const response = await axios.get<PromocionActivaDto[]>(`${this.baseUrl}/activas`, {
        params: filters,
      });

      console.log('✅ Respuesta del backend GET ACTIVAS:', response.data);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener promociones activas';
      console.error('❌ Error al obtener promociones activas:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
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
      console.error('❌ Error al obtener promociones vigentes:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getPromocionById(id: string): Promise<PromocionDto> {
    try {
      console.log('🔍 Frontend GET BY ID - ID:', id);

      const response = await axios.get<PromocionDto>(`${this.baseUrl}/${id}`);
      console.log('✅ Respuesta del backend GET BY ID:', response.data);

      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener promoción';
      console.error(`❌ Error al obtener promoción ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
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

      // Clean data before sending - handle sucursalId specially
      const cleanedData = Object.keys(data).reduce((acc, key) => {
        const value = (data as any)[key];

        // Special handling for sucursalId
        if (key === 'sucursalId') {
          if (
            value &&
            typeof value === 'string' &&
            value !== 'null' &&
            value !== '' &&
            value.length === 36 && // Basic UUID length check
            value.includes('-') // Basic UUID format check
          ) {
            console.log('✅ Including sucursalId:', value);
            acc[key] = value;
          } else {
            console.log('❌ Excluding sucursalId:', {
              value,
              type: typeof value,
              reason: 'invalid format',
            });
          }
          // Skip if null, undefined, empty string, or invalid format
          return acc;
        }

        if (value !== undefined && value !== null && value !== '') {
          acc[key] = value;
        }
        return acc;
      }, {} as any);

      const response = await axios.put<PromocionDto>(`${this.baseUrl}/${id}`, cleanedData, {
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('✅ Respuesta del backend UPDATE:', response.data);
      notify('Promoción actualizada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;

      // Better error message extraction
      let errorMsg = 'Error al actualizar promoción';
      const responseData = error.response?.data;

      if (typeof responseData === 'string') {
        errorMsg = responseData;
      } else if (responseData && typeof responseData === 'object') {
        if ('message' in responseData) {
          errorMsg = responseData.message as string;
        } else if ('error' in responseData) {
          errorMsg = responseData.error as string;
        } else {
          errorMsg = JSON.stringify(responseData);
        }
      } else if (error.message) {
        errorMsg = error.message;
      }

      console.error(`❌ Error al actualizar promoción ${id}:`, {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message,
        fullError: error,
      });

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
      console.log('🔄 Frontend UPDATE WITH IMAGE - Datos enviados:', {
        id,
        data,
        tieneImagen: !!imagen,
        detallesCount: data.detalles?.length || 0,
      });

      // Clean data before sending - only include defined, non-null values
      const cleanedData = Object.keys(data).reduce((acc, key) => {
        const value = (data as any)[key];

        // Include the field only if it has a valid value
        if (value !== undefined && value !== null) {
          // For arrays, include even if empty to allow clearing
          if (Array.isArray(value) || (value !== '' && value !== 0)) {
            console.log(`✅ Including field ${key}:`, value);
            acc[key] = value;
          }
        } else {
          console.log(`❌ Excluding field ${key}:`, { value, reason: 'undefined/null' });
        }
        return acc;
      }, {} as any);
      const formData = new FormData();

      // Add form data
      Object.keys(cleanedData).forEach((key) => {
        const value = cleanedData[key];
        if (value !== undefined && value !== null && value !== '') {
          if (key === 'detalles' && Array.isArray(value)) {
            formData.append('detalles', JSON.stringify(value));
          } else if (key === 'articulosIds' && Array.isArray(value)) {
            formData.append('articulosIds', JSON.stringify(value));
          } else {
            formData.append(key, value.toString());
          }
        }
      });

      // Add image if exists
      if (imagen) {
        formData.append('imagen', imagen);
      }

      const response = await axios.put<PromocionDto>(`${this.baseUrl}/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      console.log('✅ Respuesta del backend UPDATE WITH IMAGE:', response.data);
      notify('Promoción actualizada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al actualizar promoción';
      console.error(`❌ Error al actualizar promoción ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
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
      console.error(`❌ Error al activar promoción ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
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
      console.error(`❌ Error al desactivar promoción ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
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
      console.error(`❌ Error al eliminar promoción ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // ================================
  // MÉTODOS PARA PROMOCIONES COMO PRODUCTOS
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
      console.error('❌ Error al obtener promociones como productos:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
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
      console.error(`❌ Error al calcular descuento de promoción ${promocionId}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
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
      console.error(`❌ Error al verificar stock de promoción ${promocionId}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // ================================
  // VALIDATION METHODS
  // ================================

  static async checkNameAvailability(
    nombre: string
  ): Promise<{ disponible: boolean; mensaje: string }> {
    try {
      const response = await axios.get<{ disponible: boolean; mensaje: string }>(
        `${this.baseUrl}/check-name/${encodeURIComponent(nombre)}`
      );
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al verificar disponibilidad del nombre';
      console.error(`❌ Error al verificar nombre ${nombre}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      // If the endpoint doesn't exist, assume the name is available
      if (error.response?.status === 404) {
        return { disponible: true, mensaje: 'Nombre disponible' };
      }

      throw error;
    }
  }

  static async validateDates(
    fechaDesde: string,
    fechaHasta: string
  ): Promise<{ valido: boolean; errores: string[] }> {
    try {
      const response = await axios.get<{ valido: boolean; errores: string[] }>(
        `${this.baseUrl}/validate-dates`,
        {
          params: { fechaDesde, fechaHasta },
        }
      );
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al validar fechas';
      console.error('❌ Error al validar fechas:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      // If the endpoint doesn't exist, do basic validation
      if (error.response?.status === 404) {
        const desde = new Date(fechaDesde);
        const hasta = new Date(fechaHasta);
        const errores: string[] = [];

        if (desde > hasta) {
          errores.push('La fecha desde debe ser anterior o igual a la fecha hasta');
        }

        return { valido: errores.length === 0, errores };
      }

      throw error;
    }
  }
}

export default PromocionService;
