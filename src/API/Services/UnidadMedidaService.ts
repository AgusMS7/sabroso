import { apiService } from './ApiService';
import { UnidadDeMedida } from '../../Interfaces/ABM/UnidadDeMedida';
import { notify } from '../../components/Toast/ToastAlert';

export interface PaginatedUnidadMedida {
  data: UnidadDeMedida[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class UnidadMedidaService {
  private endpoint = 'unidades-medida';

  async getPaginated(
    page: number = 1,
    limit: number = 10,
    search?: string,
    token?: string,
    options?: { includeDeleted?: boolean; onlyDeleted?: boolean }
  ): Promise<PaginatedUnidadMedida> {
    try {
      const params: any = { page, limit };
      if (search && search.trim() !== '') params.search = search.trim();
      if (options?.includeDeleted) params.includeDeleted = true;
      if (options?.onlyDeleted) params.onlyDeleted = true;
      return await apiService.get<PaginatedUnidadMedida>(`${this.endpoint}/paginated`, params, { token, skipSucursalHeader: true });
    } catch (error: any) {
      notify(error.response?.data?.message || 'Error al obtener unidades paginadas', 'error');
      throw error;
    }
  }

  async delete(id: string, token?: string) {
    try {
      await apiService.delete<void>(`${this.endpoint}/${id}`, { token, skipSucursalHeader: true });
      notify('Unidad de medida eliminada correctamente', 'success');
    } catch (error: any) {
      notify(error.response?.data?.message || 'Error al eliminar unidad de medida', 'error');
      throw error;
    }
  }

  async restore(id: string, token?: string) {
    try {
      const resp = await apiService.patch<UnidadDeMedida>(`${this.endpoint}/${id}/restore`, {}, { token, skipSucursalHeader: true });
      notify('Unidad de medida restaurada correctamente', 'success');
      return resp;
    } catch (error: any) {
      notify(error.response?.data?.message || 'Error al restaurar unidad de medida', 'error');
      throw error;
    }
  }

  async getDependencies(id: string, token?: string) {
    try {
      return await apiService.get(`${this.endpoint}/${id}/dependencies`, undefined, { token, skipSucursalHeader: true });
    } catch (error: any) {
      notify(error.response?.data?.message || 'Error al obtener dependencias de la unidad de medida', 'error');
      throw error;
    }
  }
}

export const unidadMedidaService = new UnidadMedidaService();
