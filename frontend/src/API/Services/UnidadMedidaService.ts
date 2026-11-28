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

  async getPaginated(page: number = 1, limit: number = 10, search?: string, token?: string): Promise<PaginatedUnidadMedida> {
    try {
      const params: any = { page, limit };
      if (search && search.trim() !== '') params.search = search.trim();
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
}

export const unidadMedidaService = new UnidadMedidaService();
