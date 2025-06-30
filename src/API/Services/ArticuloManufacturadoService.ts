/**
 * Servicio para la gestión de artículos manufacturados
 * Basado en la documentación de endpoints del backend
 */
import { apiService } from './ApiService';
import { notify } from '../../components/Toast/ToastAlert';
import { ArticuloManufacturadoDto, CreateArticuloManufacturadoDto } from '../Types/articulo.types';

export class ArticuloManufacturadoService {
  private static instance: ArticuloManufacturadoService;
  private endpoint = 'articulos-manufacturados';

  private constructor() {
    // Constructor privado para patrón singleton
  }

  public static getInstance(): ArticuloManufacturadoService {
    if (!ArticuloManufacturadoService.instance) {
      ArticuloManufacturadoService.instance = new ArticuloManufacturadoService();
    }
    return ArticuloManufacturadoService.instance;
  }

  /**
   * Obtener todos los artículos manufacturados con parámetros opcionales
   */
  async getArticulos(
    params?: { limit?: number; nombre?: string; page?: number; [key: string]: any },
    token?: string
  ): Promise<{ data: ArticuloManufacturadoDto[]; total?: number }> {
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

      const url = queryParams.toString()
        ? `${this.endpoint}?${queryParams.toString()}`
        : this.endpoint;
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
      const data = await apiService.get<ArticuloManufacturadoDto>(
        `${this.endpoint}/${id}`,
        undefined,
        { token }
      );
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
  async createArticulo(
    articuloData: CreateArticuloManufacturadoDto,
    token?: string
  ): Promise<ArticuloManufacturadoDto> {
    try {
      const data = await apiService.post<ArticuloManufacturadoDto>(this.endpoint, articuloData, {
        token,
      });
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
  async updateArticulo(
    id: string,
    articuloData: Partial<CreateArticuloManufacturadoDto>,
    token?: string
  ): Promise<ArticuloManufacturadoDto> {
    try {
      const data = await apiService.put<ArticuloManufacturadoDto>(
        `${this.endpoint}/${id}`,
        articuloData,
        { token }
      );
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

  /**
   * Obtener múltiples artículos por sus IDs (para carrito)
   */
  async getArticulosCarrito(
    ids: (string | number)[],
    token?: string
  ): Promise<ArticuloManufacturadoDto[]> {
    try {
      const idsString = ids.map((id) => String(id));
      const productos: ArticuloManufacturadoDto[] = [];

      // Obtener cada producto por ID individualmente
      for (const id of idsString) {
        try {
          const producto = await this.getArticuloById(id, token);
          productos.push(producto);
        } catch (error) {
          console.warn(`No se pudo obtener el producto con ID ${id}:`, error);
          // Continuar con los demás productos
        }
      }

      return productos;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener productos del carrito';
      console.error('Error en getArticulosCarrito:', message);
      throw error;
    }
  }
}

// Mantener compatibilidad con código existente
export const articuloManufacturadoService = ArticuloManufacturadoService.getInstance();
export default articuloManufacturadoService;
