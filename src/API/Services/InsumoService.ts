/**
 * Servicio para la gestión de insumos (artículos insumo)
 * ✅ MIGRADO PARA USAR APISERVICE CON HEADERS X-SUCURSAL-ID AUTOMÁTICOS
 */
import { apiService } from './ApiService';
import { notify } from '../../components/Toast/ToastAlert';
import { CreateInsumoDto, InsumoDto, UpdateStockDto } from '../../Interfaces/ABM/Insumo';

export class InsumoService {
  private static instance: InsumoService;
  private endpoint = 'articulos-insumo';

  private constructor() {
    // Constructor privado para patrón singleton
  }

  public static getInstance(): InsumoService {
    if (!InsumoService.instance) {
      InsumoService.instance = new InsumoService();
    }
    return InsumoService.instance;
  }

  /**
   * ✅ MIGRADO - Crear insumo (JSON)
   */
  async createInsumo(insumoData: CreateInsumoDto, token?: string): Promise<InsumoDto> {
    try {
      console.log('🚀 Frontend CREATE INSUMO - Datos:', insumoData);

      const response = await apiService.post<InsumoDto>(
        this.endpoint,
        insumoData,
        { token }
      );

      console.log('✅ Respuesta del backend CREATE INSUMO:', response);
      notify('Insumo creado correctamente', 'success');
      return response;
    } catch (error: any) {
      console.error('❌ Error al crear insumo:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al crear insumo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ MIGRADO - Crear insumo con imagen (FormData)
   */
  async createInsumoConImagen(insumoData: CreateInsumoDto, imagen?: File, token?: string): Promise<InsumoDto> {
    try {
      console.log('🚀 Frontend CREATE INSUMO CON IMAGEN - Datos:', insumoData, 'Imagen:', !!imagen);

      const formData = new FormData();

      // Agregar todos los campos del insumo
      Object.entries(insumoData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (typeof value === 'boolean') {
            formData.append(key, value ? 'true' : 'false');
          } else if (typeof value === 'object' && value !== null) {
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, String(value));
          }
        }
      });

      // Agregar imagen si está presente
      if (imagen) {
        formData.append('imagen', imagen);
      }

      const response = await apiService.postFormData<InsumoDto>(
        this.endpoint,
        formData,
        { token }
      );

      console.log('✅ Respuesta del backend CREATE INSUMO CON IMAGEN:', response);
      notify('Insumo con imagen creado correctamente', 'success');
      return response;
    } catch (error: any) {
      console.error('❌ Error al crear insumo con imagen:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al crear insumo con imagen';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ MIGRADO - Obtener todos los insumos
   */
  async getInsumos(params?: any, token?: string): Promise<InsumoDto[]> {
    try {
      console.log('🔍 Frontend GET INSUMOS - Parámetros:', params);

      const response = await apiService.get<InsumoDto[]>(
        this.endpoint,
        params,
        { token }
      );

      console.log('✅ Insumos obtenidos:', response?.length || 0);
      return response || [];
    } catch (error: any) {
      console.error('❌ Error al obtener insumos:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener insumos';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ NUEVO - Obtener todos los insumos con paginación
   */
  async getInsumosPaginated(params?: {
    page?: number;
    limit?: number;
    search?: string;
    esParaElaborar?: boolean;
  includeDeleted?: boolean;
  onlyDeleted?: boolean;
  }, token?: string): Promise<{
    data: InsumoDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      console.log('🔍 Frontend GET INSUMOS PAGINATED - Parámetros:', params);

      const response = await apiService.get<{
        data: InsumoDto[];
        total: number;
        page: number;
        limit: number;
      }>(
        `${this.endpoint}/paginated`,
        params,
        { token }
      );

      console.log('✅ Insumos paginados obtenidos:', {
        total: response.total,
        page: response.page,
        limit: response.limit,
        count: response.data?.length || 0,
        filtroEsParaElaborar: params?.esParaElaborar
      });
      
      return response;
    } catch (error: any) {
      console.error('❌ Error al obtener insumos paginados:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener insumos';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ MIGRADO - Obtener insumo por ID
   */
  async getInsumoById(id: string, token?: string): Promise<InsumoDto> {
    try {
      console.log('🔍 Frontend GET INSUMO BY ID - ID:', id);

      const response = await apiService.get<InsumoDto>(
        `${this.endpoint}/${id}`,
        undefined,
        { token }
      );

      console.log('✅ Respuesta del backend GET INSUMO BY ID:', response);
      return response;
    } catch (error: any) {
      console.error(`❌ Error al obtener insumo ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener insumo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ MIGRADO - Actualizar insumo (JSON o FormData si hay imagen)
   */
  async updateInsumo(
    id: string, 
    insumoData: Partial<CreateInsumoDto>, 
    imagen?: File, 
    token?: string
  ): Promise<InsumoDto> {
    try {
      console.log('🔄 Frontend UPDATE INSUMO - ID:', id, 'Datos:', insumoData, 'Imagen:', !!imagen);

      let response: InsumoDto;

      if (imagen) {
        // Usar FormData si hay imagen
        const formData = new FormData();

        // Agregar campos del insumo
        Object.entries(insumoData).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            if (typeof value === 'boolean') {
              formData.append(key, value ? 'true' : 'false');
            } else if (typeof value === 'object' && value !== null) {
              formData.append(key, JSON.stringify(value));
            } else {
              formData.append(key, String(value));
            }
          }
        });

        formData.append('imagen', imagen);

        response = await apiService.putFormData<InsumoDto>(
          `${this.endpoint}/${id}`,
          formData,
          { token }
        );
      } else {
        // Usar JSON sin imagen
        response = await apiService.put<InsumoDto>(
          `${this.endpoint}/${id}`,
          insumoData,
          { token }
        );
      }

      console.log('✅ Respuesta del backend UPDATE INSUMO:', response);
      notify('Insumo actualizado correctamente', 'success');
      return response;
    } catch (error: any) {
      console.error(`❌ Error al actualizar insumo ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al actualizar insumo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ MIGRADO - Actualizar stock
   */
  async updateStock(id: string, stockData: UpdateStockDto, token?: string): Promise<InsumoDto> {
    try {
      console.log('📊 Frontend UPDATE STOCK - ID:', id, 'Datos:', stockData);

      const response = await apiService.patch<InsumoDto>(
        `${this.endpoint}/${id}/stock`,
        stockData,
        { token }
      );

      console.log('✅ Respuesta del backend UPDATE STOCK:', response);
      notify('Stock actualizado correctamente', 'success');
      return response;
    } catch (error: any) {
      console.error(`❌ Error al actualizar stock para insumo ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al actualizar stock';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ MIGRADO - Eliminar insumo (soft delete)
   */
  async deleteInsumo(id: string, token?: string): Promise<void> {
    try {
      console.log('🗑️ Frontend DELETE INSUMO (SOFT) - ID:', id);

      await apiService.delete<void>(
        `${this.endpoint}/${id}`,
        { token }
      );

      console.log('✅ Insumo eliminado (soft delete) exitosamente');
      notify('Insumo eliminado (soft delete) correctamente', 'success');
    } catch (error: any) {
      console.error(`❌ Error al eliminar insumo ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al eliminar insumo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener dependencias de un insumo (manufacturados y promociones)
   */
  async getDependencies(id: string, token?: string): Promise<{ manufacturados: any[]; promociones: any[]; }> {
    try {
      const resp = await apiService.get<{ manufacturados: any[]; promociones: any[]; }>(`${this.endpoint}/${id}/dependencies`, undefined, { token });
      return resp;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener dependencias del insumo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Soft delete en cascada (incluye desactivar dependencias)
   */
  async deleteInsumoCascade(id: string, token?: string): Promise<{ deletedInsumoId: string; manufacturados: any[]; promociones: any[]; }> {
    try {
      const resp = await apiService.delete<{ deletedInsumoId: string; manufacturados: any[]; promociones: any[]; }>(`${this.endpoint}/${id}/cascade`, { token });
      notify('Insumo eliminado y dependencias desactivadas', 'success');
      return resp;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al eliminar insumo en cascada';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ MIGRADO - Eliminar insumo definitivamente (hard delete)
   */
  async deleteInsumoHard(id: string, token?: string): Promise<void> {
    try {
      console.log('🗑️ Frontend DELETE INSUMO (HARD) - ID:', id);

      await apiService.delete<void>(
        `${this.endpoint}/${id}/hard`,
        { token }
      );

      console.log('✅ Insumo eliminado permanentemente');
      notify('Insumo eliminado permanentemente', 'success');
    } catch (error: any) {
      console.error(`❌ Error al eliminar permanentemente insumo ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al eliminar permanentemente insumo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ NUEVO - Restaurar insumo (undo soft delete)
   */
  async restoreInsumo(id: string, token?: string): Promise<InsumoDto> {
    try {
      console.log('♻️ Frontend RESTORE INSUMO - ID:', id);
      const response = await apiService.patch<InsumoDto>(`${this.endpoint}/${id}/restore`, {}, { token });
      notify('Insumo restaurado', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al restaurar insumo';
      notify(message, 'error');
      throw error;
    }
  }
}

// Exportar instancia singleton y mantener compatibilidad con la exportación estática
export const insumoService = InsumoService.getInstance();

// Exportar también los métodos estáticos para compatibilidad con código existente
export default class InsumoServiceStatic {
  static async createInsumo(insumoData: CreateInsumoDto): Promise<InsumoDto> {
    return insumoService.createInsumo(insumoData);
  }

  static async createInsumoConImagen(insumoData: CreateInsumoDto, imagen?: File): Promise<InsumoDto> {
    return insumoService.createInsumoConImagen(insumoData, imagen);
  }

  static async getInsumos(): Promise<InsumoDto[]> {
    return insumoService.getInsumos();
  }

  static async getInsumoById(id: string): Promise<InsumoDto> {
    return insumoService.getInsumoById(id);
  }

  static async updateInsumo(id: string, insumoData: Partial<CreateInsumoDto>, imagen?: File): Promise<InsumoDto> {
    return insumoService.updateInsumo(id, insumoData, imagen);
  }

  static async updateStock(id: string, stockData: UpdateStockDto): Promise<InsumoDto> {
    return insumoService.updateStock(id, stockData);
  }

  static async deleteInsumo(id: string): Promise<void> {
    return insumoService.deleteInsumo(id);
  }

  static async deleteInsumoHard(id: string): Promise<void> {
    return insumoService.deleteInsumoHard(id);
  }
}
