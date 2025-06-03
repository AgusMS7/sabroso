/**
 * Servicio para la gestión de artículos manufacturados
 * Basado en la documentación de endpoints del backend
 */
import { apiService } from './ApiService';
import { notify } from '../../components/Toast/ToastAlert';
import { ArticuloManufacturadoDto, CreateArticuloManufacturadoDto } from '../Types/articulo.types';

class ArticuloManufacturadoService {
  private endpoint = 'articulos';

  /**
   * Obtener todos los artículos manufacturados
   */  async getArticulos(token?: string): Promise<ArticuloManufacturadoDto[]> {
    try {
      const data = await apiService.get<ArticuloManufacturadoDto[]>(this.endpoint, undefined, { token });
      return data;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener artículos';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener un artículo por ID
   */  async getArticuloById(id: string, token?: string): Promise<ArticuloManufacturadoDto> {
    try {
      const data = await apiService.get<ArticuloManufacturadoDto>(`${this.endpoint}/${id}`, undefined, { token });
      return data;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener artículo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Crear un nuevo artículo
   */  async createArticulo(articuloData: CreateArticuloManufacturadoDto, token?: string): Promise<ArticuloManufacturadoDto> {
    try {
      const data = await apiService.post<ArticuloManufacturadoDto>(this.endpoint, articuloData, { token });
      notify('Artículo creado exitosamente', 'success');
      return data;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear artículo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Actualizar un artículo
   */  async updateArticulo(id: string, articuloData: Partial<CreateArticuloManufacturadoDto>, token?: string): Promise<ArticuloManufacturadoDto> {
    try {
      const data = await apiService.put<ArticuloManufacturadoDto>(`${this.endpoint}/${id}`, articuloData, { token });
      notify('Artículo actualizado exitosamente', 'success');
      return data;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al actualizar artículo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Eliminar un artículo
   */  async deleteArticulo(id: string, token?: string): Promise<void> {
    try {
      await apiService.delete(`${this.endpoint}/${id}`, { token });
      notify('Artículo eliminado exitosamente', 'success');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al eliminar artículo';
      notify(message, 'error');
      throw error;
    }
  }
}

// Exportar instancia singleton
export const articuloManufacturadoService = new ArticuloManufacturadoService();
export default articuloManufacturadoService;