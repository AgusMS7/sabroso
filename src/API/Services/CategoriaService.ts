/**
 * Servicio para la gestión de categorías
 * Basado en la documentación de endpoints del backend
 */
import { apiService } from './ApiService';
import {
  CreateCategoriaDto,
  CategoriaDto,
  UpdateCategoriaDto,
  GetCategoriasQueryDto
} from '../Types/categoria.types';
import { notify } from '../../components/Toast/ToastAlert';

class CategoriaService {
  private endpoint = 'categorias';

  /**
   * Crear una nueva categoría
   */
  async createCategoria(categoriaData: CreateCategoriaDto, token?: string): Promise<CategoriaDto> {
    try {
      const response = await apiService.post<CategoriaDto>(
        this.endpoint,
        categoriaData,
        { token }
      );
      notify('Categoría creada exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear categoría';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener todas las categorías
   */
  async getCategorias(nombre?: string, token?: string): Promise<CategoriaDto[]> {
    try {
      const params = nombre ? { nombre } : undefined;
      return await apiService.get<CategoriaDto[]>(
        this.endpoint,
        params,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener categorías';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener categorías padre (sin categoría padre)
   */
  async getCategoriasPadre(token?: string): Promise<CategoriaDto[]> {
    try {
      // Obtenemos todas las categorías y filtramos las que no tienen padre
      const todasLasCategorias = await this.getCategorias(undefined, token);
      return todasLasCategorias.filter(categoria => !categoria.categoriaId);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener categorías padre';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener categoría por ID
   */
  async getCategoriaById(id: string, token?: string): Promise<CategoriaDto> {
    try {
      return await apiService.get<CategoriaDto>(
        `${this.endpoint}/${id}`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Categoría no encontrada';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener categoría completa (con subcategorías)
   */
  async getCategoriaCompleta(id: string, token?: string): Promise<CategoriaDto> {
    try {
      // Obtenemos la categoría principal
      const categoria = await this.getCategoriaById(id, token);
      
      // Obtenemos las subcategorías
      const subcategorias = await this.getSubcategorias(id, token);
      
      return {
        ...categoria,
        subcategorias
      };
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener categoría completa';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener subcategorías de una categoría padre
   */
  async getSubcategorias(categoriaId: string, token?: string): Promise<CategoriaDto[]> {
    try {
      // Obtenemos todas las categorías y filtramos las que tienen este ID como padre
      const todasLasCategorias = await this.getCategorias(undefined, token);
      return todasLasCategorias.filter(categoria => categoria.categoriaId === categoriaId);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener subcategorías';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Actualizar categoría
   */
  async updateCategoria(
    id: string,
    categoriaData: UpdateCategoriaDto,
    token?: string
  ): Promise<CategoriaDto> {
    try {
      const response = await apiService.put<CategoriaDto>(
        `${this.endpoint}/${id}`,
        categoriaData,
        { token }
      );
      notify('Categoría actualizada exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al actualizar categoría';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Eliminar categoría (soft delete)
   */
  async deleteCategoria(id: string, token?: string): Promise<void> {
    try {
      await apiService.delete<void>(
        `${this.endpoint}/${id}`,
        { token }
      );
      notify('Categoría eliminada exitosamente', 'success');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al eliminar categoría';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Restaurar categoría eliminada
   */
  async restoreCategoria(id: string, token?: string): Promise<CategoriaDto> {
    try {
      // Por ahora retornamos la categoría como si fuera restaurada
      // En un futuro el backend podría implementar este endpoint
      const categoria = await this.getCategoriaById(id, token);
      notify('Función de restauración no disponible actualmente', 'warning');
      return categoria;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al restaurar categoría';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener categorías eliminadas
   */
  async getCategoriasEliminadas(token?: string): Promise<CategoriaDto[]> {
    try {
      // Por ahora retornamos un array vacío ya que el backend no implementa este endpoint
      notify('Función de ver eliminadas no disponible actualmente', 'info');
      return [];
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener categorías eliminadas';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Verificar si una categoría tiene subcategorías
   */
  async tieneSubcategorias(id: string, token?: string): Promise<boolean> {
    try {
      const subcategorias = await this.getSubcategorias(id, token);
      return subcategorias.length > 0;
    } catch (error) {
      return false;
    }
  }

  /**
   * Verificar si una categoría tiene artículos asociados
   */
  async tieneArticulos(id: string, token?: string): Promise<boolean> {
    try {
      // Por ahora retornamos false, en el futuro se podría implementar
      return false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Obtener categorías con conteo de artículos
   */
  async getCategoriasConConteo(token?: string): Promise<(CategoriaDto & { articulosCount: number })[]> {
    try {
      // Obtenemos las categorías y agregamos un conteo de 0 por defecto
      const categorias = await this.getCategorias(undefined, token);
      return categorias.map(categoria => ({
        ...categoria,
        articulosCount: 0
      }));
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener categorías con conteo';
      notify(message, 'error');
      throw error;
    }
  }
}

// Exportar instancia singleton
export const categoriaService = new CategoriaService();
export default categoriaService;
