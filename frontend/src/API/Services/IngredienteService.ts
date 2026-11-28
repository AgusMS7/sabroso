/**
 * Servicio para la gestión de ingredientes (artículos insumo)
 * Basado en la documentación de endpoints del backend
 */

import { apiService } from './ApiService';

// Interfaces para ingredientes
export interface CreateIngredienteDto {
  denominacion: string;
  unidadMedidaId: string;
  precioCompra?: number;
  stockActual?: number;
  stockMinimo?: number;
  stockMaximo?: number;
  esParaElaborar?: boolean;
  categoriaId?: string;
  urlImagen?: string;
}

export interface IngredienteDto {
  id: string;
  denominacion: string;
  unidadMedidaId: string;
  precioCompra: number;
  stockActual: number;
  stockMinimo: number;
  stockMaximo: number;
  esParaElaborar: boolean;
  categoriaId?: string;
  urlImagen?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  unidadMedida?: any;
  categoria?: any;
}

export interface UpdateIngredienteDto extends Partial<CreateIngredienteDto> {}

export interface UpdateStockDto {
  stock: number;
  precio?: number;
}

export interface GetIngredientesQueryDto {
  categoria?: string;
  esParaElaborar?: boolean;
  limit?: number;
  page?: number;
  [key: string]: any; // Index signature para compatibilidad con QueryParams
}

export class IngredienteService {
  private static instance: IngredienteService;
  private endpoint = 'articulos-insumo';

  constructor() {}

  public static getInstance(): IngredienteService {
    if (!IngredienteService.instance) {
      IngredienteService.instance = new IngredienteService();
    }
    return IngredienteService.instance;
  }

  // ================================
  // OPERACIONES CRUD BÁSICAS
  // ================================
  /**
   * Crear ingrediente
   */
  async createIngrediente(ingredienteData: CreateIngredienteDto, token?: string): Promise<IngredienteDto> {
    console.log('🥘 Creando ingrediente:', ingredienteData);
    
    try {
      const response = await apiService.post<IngredienteDto>(
        this.endpoint,
        ingredienteData,
        { token }
      );
      console.log('✅ Ingrediente creado exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error al crear ingrediente:', error);
      throw error;
    }
  }

  /**
   * Crear ingrediente con imagen
   */
  async createIngredienteWithImage(ingredienteData: CreateIngredienteDto, imagen: File, token?: string): Promise<IngredienteDto> {
    console.log('🥘 Creando ingrediente con imagen:', ingredienteData);
    
    try {
      const formData = new FormData();
      Object.keys(ingredienteData).forEach(key => {
        if ((ingredienteData as any)[key] !== undefined && (ingredienteData as any)[key] !== null) {
          formData.append(key, (ingredienteData as any)[key].toString());
        }
      });
        if (imagen) {
        formData.append('imagen', imagen);
      }
      
      const response = await apiService.postFormData<IngredienteDto>(
        this.endpoint,
        formData,
        { token }
      );
      console.log('✅ Ingrediente con imagen creado exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error al crear ingrediente con imagen:', error);
      throw error;
    }
  }
  /**
   * Obtener todos los ingredientes con filtros opcionales
   */
  async getIngredientes(filters?: GetIngredientesQueryDto, token?: string): Promise<IngredienteDto[]> {
    console.log('📋 Obteniendo ingredientes con filtros:', filters);
    
    try {
      const response = await apiService.get<IngredienteDto[]>(
        this.endpoint,
        filters,
        { token }
      );
      console.log(`✅ ${response.length} ingredientes obtenidos`);
      return response;
    } catch (error) {
      console.error('❌ Error al obtener ingredientes:', error);
      throw error;
    }
  }
  /**
   * Obtener ingrediente por ID
   */
  async getIngredienteById(id: string, token?: string): Promise<IngredienteDto> {
    console.log('🔍 Obteniendo ingrediente por ID:', id);
    
    try {
      const response = await apiService.get<IngredienteDto>(
        `${this.endpoint}/${id}`,
        undefined,
        { token }
      );
      console.log('✅ Ingrediente obtenido exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error al obtener ingrediente:', error);
      throw error;
    }
  }
  /**
   * Actualizar ingrediente
   */
  async updateIngrediente(id: string, ingredienteData: UpdateIngredienteDto, token?: string): Promise<IngredienteDto> {
    console.log('🔄 Actualizando ingrediente:', id, ingredienteData);
    
    try {
      const response = await apiService.put<IngredienteDto>(
        `${this.endpoint}/${id}`,
        ingredienteData,
        { token }
      );
      console.log('✅ Ingrediente actualizado exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error al actualizar ingrediente:', error);
      throw error;
    }
  }
  /**
   * Actualizar stock de ingrediente
   */
  async updateStock(id: string, stockData: UpdateStockDto, token?: string): Promise<IngredienteDto> {
    console.log('📦 Actualizando stock de ingrediente:', id, stockData);
    
    try {
      const response = await apiService.patch<IngredienteDto>(
        `${this.endpoint}/${id}/stock`,
        stockData,
        { token }
      );
      console.log('✅ Stock actualizado exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error al actualizar stock:', error);
      throw error;
    }
  }

  /**
   * Actualizar imagen de ingrediente
   */
  async actualizarImagen(id: string, imagen: File, token?: string): Promise<IngredienteDto> {
    console.log('🖼️ Actualizando imagen de ingrediente:', id);
    
    try {      const formData = new FormData();
      formData.append('imagen', imagen);
      
      const response = await apiService.putFormData<IngredienteDto>(
        `${this.endpoint}/${id}/imagen`,
        formData,
        { token }
      );
      console.log('✅ Imagen actualizada exitosamente:', response.id);
      return response;
    } catch (error) {
      console.error('❌ Error al actualizar imagen:', error);
      throw error;
    }
  }
  /**
   * Eliminar ingrediente (soft delete)
   */
  async deleteIngrediente(id: string, token?: string): Promise<void> {
    console.log('🗑️ Eliminando ingrediente:', id);
    
    try {
      await apiService.delete<void>(
        `${this.endpoint}/${id}`,
        { token }
      );
      console.log('✅ Ingrediente eliminado exitosamente:', id);
    } catch (error) {
      console.error('❌ Error al eliminar ingrediente:', error);
      throw error;
    }
  }

  // ================================
  // OPERACIONES ESPECIALES
  // ================================

  /**
   * Obtener ingredientes con stock crítico
   */
  async getIngredientesCriticos(token?: string): Promise<IngredienteDto[]> {
    console.log('⚠️ Obteniendo ingredientes con stock crítico');
    
    try {
      const ingredientes = await this.getIngredientes(undefined, token);
      const criticos = ingredientes.filter((ingrediente: IngredienteDto) => {
        return ingrediente.stockActual <= ingrediente.stockMinimo;
      });
      
      console.log(`✅ ${criticos.length} ingredientes críticos encontrados`);
      return criticos;
    } catch (error) {
      console.error('❌ Error al obtener ingredientes críticos:', error);
      throw error;
    }
  }

  /**
   * Verificar disponibilidad de ingrediente para elaboración
   */
  async verificarDisponibilidad(id: string, cantidadRequerida: number, token?: string): Promise<boolean> {
    console.log('🔍 Verificando disponibilidad:', id, cantidadRequerida);
    
    try {
      const ingrediente = await this.getIngredienteById(id, token);
      const disponible = ingrediente.stockActual >= cantidadRequerida;
      
      console.log(`✅ Ingrediente ${disponible ? 'disponible' : 'no disponible'}`);
      return disponible;
    } catch (error) {
      console.error('❌ Error al verificar disponibilidad:', error);
      throw error;
    }  }
}

// Exportar instancia singleton para mantener compatibilidad
export const ingredienteService = IngredienteService.getInstance();
export default ingredienteService;
