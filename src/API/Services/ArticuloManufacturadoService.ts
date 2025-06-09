/**
 * Servicio para la gestión de artículos manufacturados
 * Basado en la documentación de endpoints del backend
 */
import { apiService } from './ApiService';
import { notify } from '../../components/Toast/ToastAlert';
import { ArticuloManufacturadoDto, CreateArticuloManufacturadoDto } from '../Types/articulo.types';

class ArticuloManufacturadoService {
  private endpoint = 'articulos-manufacturados';

  /**
   * Obtener todos los artículos manufacturados con parámetros opcionales
   */
  async getArticulos(params?: { limit?: number; activo?: boolean; [key: string]: any }, token?: string): Promise<{ data: ArticuloManufacturadoDto[]; total?: number }> {
    try {
      // Construir query parameters si existen
      const queryParams = new URLSearchParams();
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            queryParams.append(key, value.toString());
          }
        });
      }
      
      const url = queryParams.toString() ? `${this.endpoint}?${queryParams.toString()}` : this.endpoint;
      const response = await apiService.get<any>(url, undefined, { token });
      
      // Si la respuesta tiene estructura paginada
      if (response.data && Array.isArray(response.data)) {
        return { data: response.data, total: response.total };
      }
      // Si la respuesta es directamente un array
      if (Array.isArray(response)) {
        return { data: response };
      }
      
      return { data: response || [] };
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener artículos manufacturados';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener un artículo por ID
   */
  async getArticuloById(id: string, token?: string): Promise<ArticuloManufacturadoDto> {
    try {
      const data = await apiService.get<ArticuloManufacturadoDto>(`${this.endpoint}/${id}`, undefined, { token });
      return data;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener artículo manufacturado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Crear un nuevo artículo manufacturado
   */
  async createArticulo(articuloData: CreateArticuloManufacturadoDto, token?: string): Promise<ArticuloManufacturadoDto> {
    try {
      const data = await apiService.post<ArticuloManufacturadoDto>(this.endpoint, articuloData, { token });
      notify('Artículo manufacturado creado exitosamente', 'success');
      return data;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear artículo manufacturado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Actualizar un artículo manufacturado
   */
  async updateArticulo(id: string, articuloData: Partial<CreateArticuloManufacturadoDto>, token?: string): Promise<ArticuloManufacturadoDto> {
    try {
      const data = await apiService.put<ArticuloManufacturadoDto>(`${this.endpoint}/${id}`, articuloData, { token });
      notify('Artículo manufacturado actualizado exitosamente', 'success');
      return data;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al actualizar artículo manufacturado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Eliminar un artículo manufacturado
   */
  async deleteArticulo(id: string, token?: string): Promise<void> {
    try {
      await apiService.delete(`${this.endpoint}/${id}`, { token });
      notify('Artículo manufacturado eliminado exitosamente', 'success');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al eliminar artículo manufacturado';
      notify(message, 'error');
      throw error;
    }
  }
}

// Exportar instancia singleton
export const articuloManufacturadoService = new ArticuloManufacturadoService();
export default articuloManufacturadoService;