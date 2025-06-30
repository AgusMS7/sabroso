import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import {
  SucursalDto,
  CreateSucursalDto,
  UpdateSucursalDto,
  GetSucursalesQueryDto,
  PaginatedSucursalesResponse,
} from '../../../Interfaces/ABM/Sucursal';

export class SucursalService {
  // Fixed base URL to match actual backend implementation
  private static baseUrl = `${backend_url}/sucursales`;

  static async createSucursal(data: CreateSucursalDto): Promise<SucursalDto> {
    try {
      console.log('🚀 Frontend CREATE SUCURSAL - Datos:', data);

      const response = await axios.post<SucursalDto>(this.baseUrl, data, {
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('✅ Respuesta del backend CREATE SUCURSAL:', response.data);
      notify('Sucursal creada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al crear sucursal';
      console.error('❌ Error al crear sucursal:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getSucursales(
    filters?: GetSucursalesQueryDto
  ): Promise<PaginatedSucursalesResponse> {
    try {
      console.log('🔍 Frontend GET SUCURSALES - Filtros:', filters);

      const response = await axios.get<{ data: SucursalDto[]; count?: number } | SucursalDto[]>(
        this.baseUrl,
        { params: filters }
      );

      console.log('✅ Respuesta del backend GET SUCURSALES:', response.data);

      // Handle both wrapped ({data: [...], count: n}) and direct array responses
      let sucursalesData: SucursalDto[] = [];
      let total = 0;

      if (Array.isArray(response.data)) {
        // Direct array response
        sucursalesData = response.data;
        total = response.data.length;
      } else if (response.data && typeof response.data === 'object' && 'data' in response.data) {
        // Wrapped response {data: [...], count: n}
        sucursalesData = (response.data as { data: SucursalDto[]; count?: number }).data || [];
        total =
          (response.data as { data: SucursalDto[]; count?: number }).count || sucursalesData.length;
      }

      // Clean up data - handle empty objects in nested properties
      const cleanedData = sucursalesData.map((sucursal) => ({
        ...sucursal,
        empresa: Object.keys(sucursal.empresa || {}).length > 0 ? sucursal.empresa : null,
        domicilio: Object.keys(sucursal.domicilio || {}).length > 0 ? sucursal.domicilio : null,
      }));

      console.log('✅ Sucursales procesadas:', {
        count: cleanedData.length,
        total: total,
        firstItem: cleanedData[0]?.nombre || 'N/A',
      });

      // Return in expected paginated format
      return {
        data: cleanedData,
        total: total,
        page: filters?.page || 1,
        totalPages: Math.ceil(total / (filters?.limit || 10)),
      };
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener sucursales';
      console.error('❌ Error al obtener sucursales:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getSucursalById(id: string): Promise<SucursalDto> {
    try {
      console.log('🔍 Frontend GET SUCURSAL BY ID - ID:', id);

      const response = await axios.get<SucursalDto>(`${this.baseUrl}/${id}`);

      console.log('✅ Respuesta del backend GET SUCURSAL BY ID:', response.data);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener sucursal';
      console.error(`❌ Error al obtener sucursal ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async updateSucursal(id: string, data: UpdateSucursalDto): Promise<SucursalDto> {
    try {
      console.log('🔄 Frontend UPDATE SUCURSAL - ID:', id, 'Datos:', data);

      const response = await axios.put<SucursalDto>(`${this.baseUrl}/${id}`, data, {
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('✅ Respuesta del backend UPDATE SUCURSAL:', response.data);
      notify('Sucursal actualizada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al actualizar sucursal';
      console.error(`❌ Error al actualizar sucursal ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async deactivateSucursal(id: string): Promise<SucursalDto> {
    try {
      console.log('⏸️ Frontend DEACTIVATE SUCURSAL - ID:', id);

      // Use regular PUT endpoint to update activa field
      const response = await axios.put<SucursalDto>(`${this.baseUrl}/${id}`, { activa: false });

      console.log('✅ Respuesta del backend DEACTIVATE SUCURSAL:', response.data);
      notify('Sucursal desactivada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;

      // Better error message extraction
      let errorMsg = 'Error al desactivar sucursal';
      const responseData = error.response?.data;

      if (typeof responseData === 'string') {
        errorMsg = responseData;
      } else if (responseData && typeof responseData === 'object') {
        if ('message' in responseData) {
          errorMsg = responseData.message as string;
        } else if ('error' in responseData) {
          errorMsg = responseData.error as string;
        }
      } else if (error.message) {
        errorMsg = error.message;
      }

      console.error(`❌ Error al desactivar sucursal ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async activateSucursal(id: string): Promise<SucursalDto> {
    try {
      console.log('▶️ Frontend ACTIVATE SUCURSAL - ID:', id);

      // Use regular PUT endpoint to update activa field
      const response = await axios.put<SucursalDto>(`${this.baseUrl}/${id}`, { activa: true });

      console.log('✅ Respuesta del backend ACTIVATE SUCURSAL:', response.data);
      notify('Sucursal activada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;

      // Better error message extraction
      let errorMsg = 'Error al activar sucursal';
      const responseData = error.response?.data;

      if (typeof responseData === 'string') {
        errorMsg = responseData;
      } else if (responseData && typeof responseData === 'object') {
        if ('message' in responseData) {
          errorMsg = responseData.message as string;
        } else if ('error' in responseData) {
          errorMsg = responseData.error as string;
        }
      } else if (error.message) {
        errorMsg = error.message;
      }

      console.error(`❌ Error al activar sucursal ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async deleteSucursal(id: string): Promise<void> {
    try {
      console.log('🗑️ Frontend DELETE SUCURSAL - ID:', id);

      await axios.delete(`${this.baseUrl}/${id}`);

      console.log('✅ Sucursal eliminada exitosamente');
      notify('Sucursal eliminada correctamente', 'success');
    } catch (err) {
      const error = err as AxiosError;

      // Better error message extraction with special handling for foreign key constraints
      let errorMsg = 'Error al eliminar sucursal';
      const responseData = error.response?.data;

      if (typeof responseData === 'string') {
        // Check for foreign key constraint violation
        if (responseData.includes('llave foránea') || responseData.includes('foreign key')) {
          errorMsg =
            'No se puede eliminar la sucursal porque tiene promociones asociadas. Primero elimine o reasigne las promociones.';
        } else {
          errorMsg = responseData;
        }
      } else if (responseData && typeof responseData === 'object') {
        if ('message' in responseData) {
          const message = responseData.message as string;
          // Check for foreign key constraint violation
          if (
            message.includes('llave foránea') ||
            message.includes('foreign key') ||
            message.includes('promocion')
          ) {
            errorMsg =
              'No se puede eliminar la sucursal porque tiene promociones asociadas. Primero elimine o reasigne las promociones.';
          } else {
            errorMsg = message;
          }
        } else if ('error' in responseData) {
          errorMsg = responseData.error as string;
        }
      } else if (error.message) {
        errorMsg = error.message;
      }

      console.error(`❌ Error al eliminar sucursal ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // Método para eliminar permanentemente si el backend lo soporta
  static async deleteSucursalHard(id: string): Promise<void> {
    try {
      console.log('🗑️ Frontend HARD DELETE SUCURSAL - ID:', id);

      await axios.delete(`${this.baseUrl}/${id}/hard`);

      console.log('✅ Sucursal eliminada permanentemente');
      notify('Sucursal eliminada permanentemente', 'success');
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al eliminar sucursal permanentemente';
      console.error(`❌ Error al eliminar sucursal permanentemente ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }
}

export default SucursalService;
