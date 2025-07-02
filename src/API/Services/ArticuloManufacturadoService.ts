/**
 * Servicio para la gestión de artículos manufacturados
 * Basado en la documentación de endpoints del backend: /api/articulo-manufacturado
 */
import { apiService } from './ApiService';
import { notify } from '../../components/Toast/ToastAlert';
import { ArticuloManufacturadoDto, CreateArticuloManufacturadoDto } from '../Types/articulo.types';
import axios, { AxiosError } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';

export class ArticuloManufacturadoService {
  private static instance: ArticuloManufacturadoService;
  // Fixed endpoint to match actual backend implementation
  private endpoint = 'articulos-manufacturados';
  private baseUrl = `${backend_url}/${this.endpoint}`;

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
      console.log('🔍 Frontend GET ARTICULOS - Parámetros:', params);

      const response = await axios.get<
        { data: ArticuloManufacturadoDto[] } | ArticuloManufacturadoDto[]
      >(this.baseUrl, {
        params,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      console.log('✅ Respuesta del backend GET ARTICULOS:', {
        rawData: response.data,
        isWrapped: !Array.isArray(response.data),
      });

      // Handle both wrapped ({data: [...]}) and direct array responses
      let articulosData: ArticuloManufacturadoDto[] = [];

      if (Array.isArray(response.data)) {
        // Direct array response
        articulosData = response.data;
      } else if (response.data && typeof response.data === 'object' && 'data' in response.data) {
        // Wrapped response {data: [...]}
        articulosData = (response.data as { data: ArticuloManufacturadoDto[] }).data || [];
      }

      console.log('✅ Artículos procesados:', {
        count: articulosData.length,
        firstItem: articulosData[0]?.denominacion || 'N/A',
      });

      // Return in expected format
      return {
        data: articulosData,
        total: articulosData.length,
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
   */
  async getArticuloById(id: string, token?: string): Promise<ArticuloManufacturadoDto> {
    try {
      console.log('🔍 Frontend GET ARTICULO BY ID - ID:', id);

      const response = await axios.get<ArticuloManufacturadoDto>(`${this.baseUrl}/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      console.log('✅ Respuesta del backend GET BY ID:', response.data);
      return response.data;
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
   */
  async createArticulo(
    articuloData: CreateArticuloManufacturadoDto,
    token?: string
  ): Promise<ArticuloManufacturadoDto> {
    try {
      console.log('🚀 Frontend CREATE ARTICULO - Datos:', articuloData);

      const response = await axios.post<ArticuloManufacturadoDto>(this.baseUrl, articuloData, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      console.log('✅ Respuesta del backend CREATE:', response.data);
      notify('Artículo manufacturado creado exitosamente', 'success');
      return response.data;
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
   */
  async updateArticulo(
    id: string,
    articuloData: Partial<CreateArticuloManufacturadoDto>,
    token?: string
  ): Promise<ArticuloManufacturadoDto> {
    try {
      console.log('🔄 Frontend UPDATE ARTICULO - ID:', id, 'Datos:', articuloData);

      const response = await axios.put<ArticuloManufacturadoDto>(
        `${this.baseUrl}/${id}`,
        articuloData,
        {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      console.log('✅ Respuesta del backend UPDATE:', response.data);
      notify('Artículo manufacturado actualizado exitosamente', 'success');
      return response.data;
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
   */
  async deleteArticulo(id: string, token?: string): Promise<void> {
    try {
      console.log('🗑️ Frontend DELETE ARTICULO - ID:', id);

      await axios.delete(`${this.baseUrl}/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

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
   */
  async getRanking(token?: string): Promise<ArticuloManufacturadoDto[]> {
    try {
      console.log('📊 Frontend GET RANKING ARTICULOS');

      const response = await axios.get<ArticuloManufacturadoDto[]>(`${this.baseUrl}/ranking`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      console.log('✅ Ranking obtenido:', response.data?.length || 0);
      return response.data || [];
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
   */
  async getProductionCapacityAll(token?: string): Promise<any[]> {
    try {
      console.log('🏭 Frontend GET PRODUCTION CAPACITY ALL');

      const response = await axios.get<any[]>(`${this.baseUrl}/production-capacity/all`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      console.log('✅ Capacidad de producción obtenida:', response.data?.length || 0);
      return response.data || [];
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
   * Obtener capacidad de producción de un artículo específico
   */
  async getProductionCapacity(id: string, token?: string): Promise<any> {
    try {
      console.log('🏭 Frontend GET PRODUCTION CAPACITY - ID:', id);

      const response = await axios.get<any>(`${this.baseUrl}/${id}/production-capacity`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      console.log('✅ Capacidad de producción específica obtenida:', response.data);
      return response.data;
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
