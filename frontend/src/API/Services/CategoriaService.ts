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
   * Crear una nueva categoría con imagen
   */
  async createCategoriaWithImage(categoriaData: CreateCategoriaDto, imagen: File, token?: string): Promise<CategoriaDto> {
    try {
      const formData = new FormData();
      formData.append('denominacion', categoriaData.denominacion);
      if (categoriaData.descripcion) {
        formData.append('descripcion', categoriaData.descripcion);
      }
      // idSucursal se maneja automáticamente via headers
      formData.append('imagen', imagen);

      const response = await apiService.postFormData<CategoriaDto>(
        this.endpoint,
        formData,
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
   * Obtener categorías paginadas
   */
  async getCategoriasPaginated(page: number = 1, limit: number = 10, search?: string, token?: string) {
    try {
      const params: any = { page, limit };
      if (search && search.trim() !== '') {
        params.search = search.trim();
      }

      return await apiService.get<{
        data: CategoriaDto[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      }>(`${this.endpoint}/paginated`, params, { token });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener categorías paginadas';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener categorías padre (sin categoría padre)
   */
  async getCategoriasPadre(token?: string): Promise<CategoriaDto[]> {
    try {
      // En el backend actual, no hay relación padre-hijo entre categorías
      // Retornamos todas las categorías
      return await this.getCategorias(undefined, token);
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
    async getCategoriaCompleta(id: string, token?: string): Promise<CategoriaDto & { subcategorias: CategoriaDto[] }> {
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
      // En el backend actual, no hay relación padre-hijo entre categorías
      // Retornamos array vacío
      return [];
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
   * Actualizar categoría con imagen
   */
  async updateCategoriaWithImage(
    id: string,
    categoriaData: UpdateCategoriaDto,
    imagen?: File,
    token?: string
  ): Promise<CategoriaDto> {
    try {
      console.log('🔧 UpdateCategoriaWithImage - Datos recibidos:', {
        id,
        categoriaData,
        hasImage: !!imagen,
        imageName: imagen?.name
      });

      const formData = new FormData();

      // Siempre agregar denominación (requerida)
      if (categoriaData.denominacion) {
        formData.append('denominacion', categoriaData.denominacion);
      }

      // Agregar descripción si está presente
      if (categoriaData.descripcion !== undefined) {
        formData.append('descripcion', categoriaData.descripcion || '');
      }

      // idSucursal se maneja automáticamente via headers X-Sucursal-Id

      // Agregar urlImagen si está presente
      if (categoriaData.urlImagen !== undefined) {
        formData.append('urlImagen', categoriaData.urlImagen || '');
      }

      // Agregar imagen si se seleccionó una nueva
      if (imagen) {
        formData.append('imagen', imagen);
      }

      // Debug: mostrar FormData
      console.log('📨 FormData siendo enviado:');
      for (let [key, value] of formData.entries()) {
        console.log(`  ${key}:`, value);
      }

      const response = await apiService.putFormData<CategoriaDto>(
        `${this.endpoint}/${id}`,
        formData,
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
      const categoria = await this.getCategoriaById(id, token);
      const count = (categoria as any)?.cantidadArticulosManufacturados || 0;
      return count > 0;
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
