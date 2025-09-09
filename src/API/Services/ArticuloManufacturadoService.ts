/**
 * Servicio para la gestión de artículos manufacturados
 * Basado en la documentación de endpoints del backend: /api/articulos-manufacturados
 * ✅ MIGRADO PARA USAR APISERVICE CON HEADERS X-SUCURSAL-ID AUTOMÁTICOS
 */
import { apiService } from './ApiService';
import { notify } from '../../components/Toast/ToastAlert';
import { ArticuloManufacturadoDto, CreateArticuloManufacturadoDto } from '../Types/articulo.types';

export class ArticuloManufacturadoService {
  private static instance: ArticuloManufacturadoService;
  // Fixed endpoint to match actual backend implementation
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
   * ✅ MIGRADO: Ahora usa ApiService con headers X-Sucursal-Id automáticos
   */
  async getArticulos(
    params?: { limit?: number; nombre?: string; page?: number; [key: string]: any },
    token?: string
  ): Promise<{ data: ArticuloManufacturadoDto[]; total?: number; page?: number; limit?: number }> {
    try {
      console.log('🔍 Frontend GET ARTICULOS - Parámetros:', params);

      // La respuesta del backend ya tiene la estructura { data, total, page, limit }
      const response = await apiService.get<{
        data: ArticuloManufacturadoDto[];
        total: number;
        page: number;
        limit: number;
      }>(this.endpoint, params, { token });

      console.log('✅ Respuesta del backend GET ARTICULOS:', response);

      // El backend ya devuelve la estructura correcta
      return {
        data: response.data || [],
        total: response.total || 0,
        page: response.page || 1,
        limit: response.limit || 10,
      };
    } catch (error: any) {
      console.error('❌ Error al obtener artículos manufacturados:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener artículos manufacturados';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener un artículo por ID
   * ✅ MIGRADO: Ahora usa ApiService con headers X-Sucursal-Id automáticos
   */
  async getArticuloById(id: string, token?: string): Promise<ArticuloManufacturadoDto> {
    try {
      console.log('🔍 Frontend GET ARTICULO BY ID - ID:', id);

      const response = await apiService.get<ArticuloManufacturadoDto>(
        `${this.endpoint}/${id}`,
        undefined,
        { token }
      );

      console.log('✅ Respuesta del backend GET BY ID:', response);
      return response;
    } catch (error: any) {
      console.error(`❌ Error al obtener artículo ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener artículo manufacturado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Crear un nuevo artículo manufacturado
   * ✅ MIGRADO: Ahora usa ApiService con headers X-Sucursal-Id automáticos
   */
  async createArticulo(
    articuloData: CreateArticuloManufacturadoDto,
    token?: string
  ): Promise<ArticuloManufacturadoDto> {
    try {
      console.log('🚀 Frontend CREATE ARTICULO - Datos:', articuloData);

      const response = await apiService.post<ArticuloManufacturadoDto>(
        this.endpoint,
        articuloData,
        { token }
      );

      console.log('✅ Respuesta del backend CREATE:', response);
      notify('Artículo manufacturado creado exitosamente', 'success');
      return response;
    } catch (error: any) {
      console.error('❌ Error al crear artículo manufacturado:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al crear artículo manufacturado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Actualizar un artículo manufacturado
   * ✅ MIGRADO: Ahora usa ApiService con headers X-Sucursal-Id automáticos
   */
  async updateArticulo(
    id: string,
    articuloData: Partial<CreateArticuloManufacturadoDto>,
    token?: string
  ): Promise<ArticuloManufacturadoDto> {
    try {
      console.log('🔄 Frontend UPDATE ARTICULO - ID:', id, 'Datos:', articuloData);

      const response = await apiService.put<ArticuloManufacturadoDto>(
        `${this.endpoint}/${id}`,
        articuloData,
        { token }
      );

      console.log('✅ Respuesta del backend UPDATE:', response);
      notify('Artículo manufacturado actualizado exitosamente', 'success');
      return response;
    } catch (error: any) {
      console.error(`❌ Error al actualizar artículo ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al actualizar artículo manufacturado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Eliminar un artículo manufacturado
   * ✅ MIGRADO: Ahora usa ApiService con headers X-Sucursal-Id automáticos
   */
  async deleteArticulo(id: string, token?: string): Promise<void> {
    try {
      console.log('🗑️ Frontend DELETE ARTICULO - ID:', id);

      await apiService.delete<void>(
        `${this.endpoint}/${id}`,
        { token }
      );

      console.log('✅ Artículo eliminado exitosamente');
      notify('Artículo manufacturado eliminado exitosamente', 'success');
    } catch (error: any) {
      console.error(`❌ Error al eliminar artículo ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al eliminar artículo manufacturado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Listado paginado usando el nuevo endpoint /paginated con soporte soft delete
   */
  async getArticulosPaginated(params?: {
    page?: number; limit?: number; search?: string; includeDeleted?: boolean; onlyDeleted?: boolean; [k: string]: any;
  }, token?: string): Promise<{ data: ArticuloManufacturadoDto[]; total: number; page: number; limit: number; totalPages: number; }> {
    try {
      const query: any = {};
      if (params?.page) query.page = params.page;
      if (params?.limit) query.limit = params.limit;
      if (params?.search) query.search = params.search;
      if (params?.includeDeleted) query.includeDeleted = params.includeDeleted;
      if (params?.onlyDeleted) query.onlyDeleted = params.onlyDeleted;

      const response = await apiService.get<{
        data: ArticuloManufacturadoDto[]; total: number; page: number; limit: number; totalPages: number;
      }>(`${this.endpoint}/paginated`, query, { token });

      return {
        data: response.data || [],
        total: response.total || 0,
        page: response.page || query.page || 1,
        limit: response.limit || query.limit || 10,
        totalPages: (response as any).totalPages || Math.ceil((response.total || 0) / (response.limit || 10)) || 1,
      };
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al listar artículos';
      notify(message, 'error');
      throw error;
    }
  }

  /** Obtener sólo eliminados */
  async getArticulosEliminados(params?: { page?: number; limit?: number; search?: string }, token?: string) {
    return this.getArticulosPaginated({ ...params, onlyDeleted: true }, token);
  }

  /** Restaurar */
  async restoreArticulo(id: string, token?: string): Promise<ArticuloManufacturadoDto | void> {
    try {
      const response = await apiService.patch<ArticuloManufacturadoDto>(`${this.endpoint}/${id}/restore`, {}, { token });
      notify('Producto restaurado', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al restaurar artículo';
      notify(message, 'error');
      throw error;
    }
  }

  /** Dependencias (promociones) */
  async getDependencies(id: string, token?: string): Promise<{
    articulo: { id: string; denominacion: string };
    counts: { promociones: number };
    promociones: { id: string; denominacion: string; activa: boolean; deletedAt?: string | null }[];
  }> {
    try {
      return await apiService.get(`${this.endpoint}/${id}/dependencies`, undefined, { token });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener dependencias';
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
      console.log('🛒 Frontend GET ARTICULOS CARRITO - IDs:', ids);

      // Validar y limpiar IDs antes de hacer las peticiones
      const idsValidos = ids
        .map(id => String(id).trim().toLowerCase())
        .filter(id => 
          id !== '' && 
          id !== 'undefined' && 
          id !== 'null' &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)
        );

      if (idsValidos.length === 0) {
        console.warn('⚠️ No hay IDs válidos para consultar');
        return [];
      }

      const productos: ArticuloManufacturadoDto[] = [];
      const errores: { id: string; error: string }[] = [];

      // Obtener cada producto por ID individualmente
      for (const id of idsValidos) {
        try {
          const producto = await this.getArticuloById(id, token);
          if (producto) {
            productos.push(producto);
          }
        } catch (error: any) {
          const mensaje = error.response?.data?.message || `Error al obtener producto ${id}`;
          errores.push({ id, error: mensaje });
          console.warn(`⚠️ No se pudo obtener el producto con ID ${id}:`, mensaje);
          // Continuar con los demás productos
        }
      }

      // Si hay errores pero algunos productos se obtuvieron, notificar como warning
      if (errores.length > 0 && productos.length > 0) {
        const productosNoEncontrados = errores.length;
        notify(
          `${productosNoEncontrados} producto(s) no disponible(s) y fueron removidos del carrito`,
          'warning'
        );
      }
      // Si no se pudo obtener ningún producto, lanzar error
      else if (errores.length > 0 && productos.length === 0) {
        throw new Error('No se pudo obtener ningún producto del carrito');
      }

      console.log('✅ Productos del carrito obtenidos:', productos.length);
      return productos;
    } catch (error: any) {
      console.error('❌ Error en getArticulosCarrito:', error);
      const message = error.response?.data?.message || 'Error al obtener productos del carrito';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener ranking de productos más vendidos
   * ✅ MIGRADO: Ahora usa ApiService con headers X-Sucursal-Id automáticos
   */
  async getRanking(token?: string): Promise<ArticuloManufacturadoDto[]> {
    try {
      console.log('📊 Frontend GET RANKING ARTICULOS');

      const response = await apiService.get<ArticuloManufacturadoDto[]>(
        `${this.endpoint}/ranking`,
        undefined,
        { token }
      );

      console.log('✅ Ranking obtenido:', response?.length || 0);
      return response || [];
    } catch (error: any) {
      console.error('❌ Error al obtener ranking:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener ranking de productos';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener capacidad de producción de todos los artículos
   * ✅ MIGRADO: Ahora usa ApiService con headers X-Sucursal-Id automáticos
   */
  async getProductionCapacityAll(token?: string): Promise<any[]> {
    try {
      console.log('🏭 Frontend GET PRODUCTION CAPACITY ALL');

      const response = await apiService.get<any[]>(
        `${this.endpoint}/production-capacity/all`,
        undefined,
        { token }
      );

      console.log('✅ Capacidad de producción obtenida:', response?.length || 0);
      return response || [];
    } catch (error: any) {
      console.error('❌ Error al obtener capacidad de producción:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener capacidad de producción';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener artículo con detalles completos (insumos)
   * ✅ MIGRADO: Ahora usa ApiService con headers X-Sucursal-Id automáticos
   */
  async getArticuloWithDetails(id: string, token?: string): Promise<ArticuloManufacturadoDto> {
    try {
      console.log('🔍 Frontend GET ARTICULO WITH DETAILS - ID:', id);

      const response = await apiService.get<ArticuloManufacturadoDto>(
        `${this.endpoint}/${id}/details`,
        undefined,
        { token }
      );

      console.log('✅ Artículo con detalles obtenido:', response);
      return response;
    } catch (error: any) {
      console.error(`❌ Error al obtener artículo con detalles ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener detalles del artículo';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener capacidad de producción de un artículo específico
   * ✅ MIGRADO: Ahora usa ApiService con headers X-Sucursal-Id automáticos
   */
  async getProductionCapacity(id: string, token?: string): Promise<any> {
    try {
      console.log('🏭 Frontend GET PRODUCTION CAPACITY - ID:', id);

      const response = await apiService.get<any>(
        `${this.endpoint}/${id}/production-capacity`,
        undefined,
        { token }
      );

      console.log('✅ Capacidad de producción específica obtenida:', response);
      return response;
    } catch (error: any) {
      console.error(`❌ Error al obtener capacidad de producción del artículo ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message =
        error.response?.data?.message || 'Error al obtener capacidad de producción del artículo';
      notify(message, 'error');
      throw error;
    }
  }
}

// Mantener compatibilidad con código existente
export const articuloManufacturadoService = ArticuloManufacturadoService.getInstance();
export default articuloManufacturadoService;
