import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import {
  EmpresaDto,
  EmpresaSimpleDto,
  CreateEmpresaDto,
  UpdateEmpresaDto,
  GetEmpresasQueryDto,
  PaginatedEmpresasResponse,
} from '../../../Interfaces/ABM/Empresa';

export class EmpresaService {
  private static baseUrl = `${backend_url}/empresa`;

  static async createEmpresa(data: CreateEmpresaDto): Promise<EmpresaDto> {
    try {
      console.log('🚀 Frontend CREATE EMPRESA - Datos:', data);

      const response = await axios.post<EmpresaDto>(this.baseUrl, data, {
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('✅ Respuesta del backend CREATE EMPRESA:', response.data);
      notify('Empresa creada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al crear empresa';
      console.error('❌ Error al crear empresa:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getEmpresas(filters?: GetEmpresasQueryDto): Promise<PaginatedEmpresasResponse> {
    try {
      console.log('🔍 Frontend GET EMPRESAS - Filtros:', filters);
      console.log('🔍 Frontend GET EMPRESAS - URL:', `${this.baseUrl}/management`);

      const response = await axios.get(`${this.baseUrl}/management`, { params: filters });

      console.log('✅ Respuesta del backend GET EMPRESAS (raw):', response.data);

      let empresasData: EmpresaDto[] = [];
      let total = 0;
      let currentPage = filters?.page || 1;
      let totalPages = 1;

      // Manejar diferentes formatos de respuesta del backend
      if (Array.isArray(response.data)) {
        // Respuesta directa como array
        empresasData = response.data;
        total = response.data.length;
        totalPages = Math.ceil(total / (filters?.limit || 10));
      } else if (response.data && typeof response.data === 'object') {
        // Respuesta paginada del BaseController
        if ('data' in response.data && Array.isArray(response.data.data)) {
          empresasData = response.data.data;
          total = response.data.total || response.data.data.length;
          currentPage = response.data.page || currentPage;
          totalPages = response.data.totalPages || Math.ceil(total / (filters?.limit || 10));
        } else if ('items' in response.data && Array.isArray(response.data.items)) {
          // Otro formato posible
          empresasData = response.data.items;
          total = response.data.total || response.data.items.length;
          currentPage = response.data.page || currentPage;
          totalPages = response.data.totalPages || Math.ceil(total / (filters?.limit || 10));
        } else {
          // Si no es un formato reconocido, intentar usar la respuesta directamente
          empresasData = [];
          console.warn('Formato de respuesta no reconocido:', response.data);
        }
      }

      console.log('✅ Empresas procesadas:', {
        count: empresasData.length,
        total: total,
        page: currentPage,
        totalPages: totalPages,
        firstItem: empresasData[0]?.nombre || 'N/A',
        empresasConSucursales: empresasData.map((e) => ({
          nombre: e.nombre,
          cantidadSucursales: e.cantidadSucursales,
        })),
      });

      return {
        data: empresasData,
        total: total,
        page: currentPage,
        totalPages: totalPages,
      };
    } catch (err) {
      const error = err as AxiosError;

      console.error('❌ Error completo al obtener empresas:', {
        url: this.baseUrl,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message,
      });

      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener empresas';

      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getEmpresaById(id: string): Promise<EmpresaDto> {
    try {
      console.log('🔍 Frontend GET EMPRESA BY ID - ID:', id);

      const response = await axios.get<EmpresaDto>(`${this.baseUrl}/${id}`);

      console.log('✅ Respuesta del backend GET EMPRESA BY ID:', response.data);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener empresa';
      console.error(`❌ Error al obtener empresa ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getEmpresaPrincipal(): Promise<EmpresaDto> {
    try {
      console.log('🔍 Frontend GET EMPRESA PRINCIPAL - URL:', `${this.baseUrl}/principal`);

      const response = await axios.get<EmpresaDto>(`${this.baseUrl}/principal`);

      console.log('✅ Respuesta del backend GET EMPRESA PRINCIPAL:', response.data);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;

      console.error('❌ Error completo al obtener empresa principal:', {
        url: `${this.baseUrl}/principal`,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message,
        baseUrl: this.baseUrl,
      });

      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener empresa principal';

      // No mostrar notify aquí para que el dashboard maneje el error silenciosamente
      // notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getEmpresaInfo(): Promise<EmpresaSimpleDto> {
    try {
      console.log('🔍 Frontend GET EMPRESA INFO');

      const response = await axios.get<EmpresaSimpleDto>(`${this.baseUrl}/info`);

      console.log('✅ Respuesta del backend GET EMPRESA INFO:', response.data);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener información de empresa';
      console.error('❌ Error al obtener información de empresa:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async updateEmpresa(id: string, data: UpdateEmpresaDto): Promise<EmpresaDto> {
    try {
      console.log('🔄 Frontend UPDATE EMPRESA - ID:', id, 'Datos:', data);

      const response = await axios.put<EmpresaDto>(`${this.baseUrl}/${id}`, data, {
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('✅ Respuesta del backend UPDATE EMPRESA:', response.data);
      notify('Empresa actualizada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al actualizar empresa';
      console.error(`❌ Error al actualizar empresa ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async updateConfiguracion(id: string, data: UpdateEmpresaDto): Promise<EmpresaDto> {
    try {
      console.log('🔄 Frontend UPDATE CONFIGURACION EMPRESA - ID:', id, 'Datos:', data);

      const response = await axios.put<EmpresaDto>(`${this.baseUrl}/${id}/configuracion`, data, {
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('✅ Respuesta del backend UPDATE CONFIGURACION:', response.data);
      notify('Configuración de empresa actualizada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al actualizar configuración de empresa';
      console.error(`❌ Error al actualizar configuración de empresa ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async deleteEmpresa(id: string): Promise<void> {
    try {
      console.log('🗑️ Frontend DELETE EMPRESA - ID:', id);

      await axios.delete(`${this.baseUrl}/${id}`);

      console.log('✅ Empresa eliminada exitosamente');
      notify('Empresa eliminada correctamente', 'success');
    } catch (err) {
      const error = err as AxiosError;

      let errorMsg = 'Error al eliminar empresa';
      const responseData = error.response?.data;

      if (typeof responseData === 'string') {
        if (responseData.includes('llave foránea') || responseData.includes('foreign key')) {
          errorMsg =
            'No se puede eliminar la empresa porque tiene sucursales asociadas. Primero elimine todas las sucursales.';
        } else {
          errorMsg = responseData;
        }
      } else if (responseData && typeof responseData === 'object') {
        if ('message' in responseData) {
          const message = responseData.message as string;
          if (
            message.includes('llave foránea') ||
            message.includes('foreign key') ||
            message.includes('sucursal')
          ) {
            errorMsg =
              'No se puede eliminar la empresa porque tiene sucursales asociadas. Primero elimine todas las sucursales.';
          } else {
            errorMsg = message;
          }
        }
      }

      console.error(`❌ Error al eliminar empresa ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async getEmpresaWithSucursales(id: string): Promise<EmpresaDto> {
    try {
      console.log('🔍 Frontend GET EMPRESA WITH SUCURSALES - ID:', id);

      const response = await axios.get<EmpresaDto>(`${this.baseUrl}/${id}/sucursales`);

      console.log('✅ Respuesta del backend GET EMPRESA WITH SUCURSALES:', response.data);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener empresa con sucursales';
      console.error(`❌ Error al obtener empresa con sucursales ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }
}

export default EmpresaService;
