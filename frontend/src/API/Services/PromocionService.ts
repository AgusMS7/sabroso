/**
 * Servicio para la gestión de promociones
 * Basado en la documentación de endpoints del backend
 */

import { Observable, from } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import apiService from './ApiService';

// Interfaces básicas para promociones
export interface CreatePromocionDetalleDto {
  articuloManufacturadoId: string;
  cantidad: number;
}

export interface CreatePromocionDto {
  denominacion: string;
  fechaDesde: string;
  fechaHasta: string;
  horaDesde: string;
  horaHasta: string;
  descripcion?: string;
  precioPromocional?: number;
  tipoPromocion: string;
  sucursalId: string;
  detalles?: CreatePromocionDetalleDto[];
  articulosIds?: string[]; // Mantener para retrocompatibilidad
  urlImagen?: string;
  [key: string]: any; // Índice de firma para permitir acceso dinámico
}

export interface PromocionDto {
  id: string;
  denominacion: string;
  fechaDesde: string;
  fechaHasta: string;
  horaDesde: string;
  horaHasta: string;
  descripcion?: string;
  precioPromocional?: number;
  tipoPromocion: string;
  sucursalId: string;
  urlImagen?: string;
  activa: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  sucursal?: any;
  // Estructura nueva con cantidades específicas
  detalles?: Array<{
    id?: string;
    cantidad: number;
    // El backend puede enviar cualquiera de estas dos propiedades
    articuloManufacturado?: {
      id: string;
      denominacion: string;
      precioVenta: number;
      urlImagen?: string;
    };
    articulo?: {
      id: string;
      denominacion: string;
      precioVenta: number;
      urlImagen?: string;
    };
  }>;
  // Mantener para retrocompatibilidad
  articulos?: Array<{
    id: string;
    denominacion: string;
    precioVenta: number;
    urlImagen?: string;
  }>;
}

export interface UpdatePromocionDto extends Partial<CreatePromocionDto> {
  detalles?: CreatePromocionDetalleDto[];
  articulosIds?: string[]; // Mantener para retrocompatibilidad
  [key: string]: any; // Índice de firma para permitir acceso dinámico
}

export interface GetPromocionesQueryDto {
  activas?: boolean;
  vigentes?: boolean;
  sucursalId?: string;
  page?: number;
  limit?: number;
  [key: string]: any; // Índice de firma para permitir acceso dinámico
}

export interface PaginatedPromocionesResponse {
  data: PromocionDto[];
  total: number;
  page: number;
  totalPages: number;
}

export class PromocionService {
  private static instance: PromocionService;
  private endpoint = 'promocion';

  constructor() {}

  public static getInstance(): PromocionService {
    if (!PromocionService.instance) {
      PromocionService.instance = new PromocionService();
    }
    return PromocionService.instance;
  }

  // ================================
  // OPERACIONES CRUD BÁSICAS
  // ================================

  /**
   * Crear promoción
   */
  createPromocion(promocionData: CreatePromocionDto, token?: string): Observable<PromocionDto> {
    console.log('🎯 Creando promoción:', promocionData);
    
    return from(apiService.post<PromocionDto>(
      this.endpoint,
      promocionData,
      { token }
    )).pipe(
      map(response => {
        console.log('✅ Promoción creada exitosamente:', response.id);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al crear promoción:', error);
        throw error;
      })
    );
  }

  /**
   * Crear promoción con imagen
   */
  createPromocionWithImage(promocionData: CreatePromocionDto, imagen: File, token?: string): Observable<PromocionDto> {
    console.log('🚀 Frontend - Datos a enviar:', promocionData);
    
    const formData = new FormData();
    
    // Procesar cada campo del objeto
    Object.keys(promocionData).forEach(key => {
      const value = promocionData[key];
      
      if (value !== undefined && value !== null) {
        // Log detallado de cada campo
        console.log(`📝 Frontend - ${key}:`, value, `(tipo: ${typeof value})`);
        
        if (key === 'detalles' && Array.isArray(value)) {
          // Nuevo formato con cantidades
          console.log('📝 Frontend - detalles:', JSON.stringify(value), `(tipo: ${typeof JSON.stringify(value)})`);
          formData.append(key, JSON.stringify(value));
        } else if (key === 'articulosIds' && Array.isArray(value)) {
          // Formato legacy
          console.log('📝 Frontend - articulosIds:', JSON.stringify(value), `(tipo: ${typeof JSON.stringify(value)})`);
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, String(value));
        }
      }
    });
    
    if (imagen) {
      formData.append('imagen', imagen);
    }
    
    // Debug: mostrar FormData
    console.log('📨 Frontend - FormData siendo enviado:');
    for (let [key, value] of formData.entries()) {
      console.log(`  ${key}:`, value);
    }
    
    return from(apiService.postFormData<PromocionDto>(
      this.endpoint,
      formData,
      { token }
    )).pipe(
      map(response => {
        console.log('✅ Promoción con imagen creada exitosamente:', response.id);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error completo:', error);
        console.error('❌ Response data:', error.response?.data);
        console.error('❌ Response status:', error.response?.status);
        throw error;
      })
    );
  }

  /**
   * Obtener todas las promociones con filtros opcionales
   */
  getPromociones(filters?: GetPromocionesQueryDto, token?: string): Observable<PromocionDto[]> {
    console.log('📋 Obteniendo promociones con filtros:', filters);
    
    return from(apiService.get<PromocionDto[]>(
      this.endpoint,
      filters,
      { token }
    )).pipe(
      map(response => {
        console.log(`✅ ${response.length} promociones obtenidas`);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al obtener promociones:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener promociones activas
   */
  getPromocionesActivas(token?: string): Observable<PromocionDto[]> {
    console.log('📋 Obteniendo promociones activas');
    
    return from(apiService.get<PromocionDto[]>(
      `${this.endpoint}/activas`,
      undefined,
      { token }
    )).pipe(
      map(response => {
        console.log(`✅ ${response.length} promociones activas obtenidas`);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al obtener promociones activas:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener promociones vigentes
   */
  getPromocionesVigentes(token?: string): Observable<PromocionDto[]> {
    console.log('📋 Obteniendo promociones vigentes');
    
    return from(apiService.get<PromocionDto[]>(
      `${this.endpoint}/vigentes`,
      undefined,
      { token }
    )).pipe(
      map(response => {
        console.log(`✅ ${response.length} promociones vigentes obtenidas`);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al obtener promociones vigentes:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener promociones activas y vigentes para el apartado de productos
   */
  getPromocionesParaProductos(sucursalId?: string, token?: string): Observable<PromocionDto[]> {
    console.log('🛒 Obteniendo promociones para productos:', { sucursalId });
    
    const params = sucursalId ? { sucursalId } : undefined;
    
    return from(apiService.get<PromocionDto[]>(
      `${this.endpoint}/productos`,
      params,
      { token }
    )).pipe(
      map(response => {
        console.log(`✅ ${response.length} promociones para productos obtenidas`);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al obtener promociones para productos:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener promociones por sucursal
   */
  getPromocionesBySucursal(sucursalId: string, token?: string): Observable<PromocionDto[]> {
    console.log('📋 Obteniendo promociones por sucursal:', sucursalId);
    
    return from(apiService.get<PromocionDto[]>(
      `${this.endpoint}/sucursal/${sucursalId}`,
      undefined,
      { token }
    )).pipe(
      map(response => {
        console.log(`✅ ${response.length} promociones de la sucursal obtenidas`);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al obtener promociones por sucursal:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener promoción por ID
   */
  getPromocionById(id: string, token?: string): Observable<PromocionDto> {
    console.log('🔍 Obteniendo promoción por ID:', id);
    
    return from(apiService.get<PromocionDto>(
      `${this.endpoint}/${id}`,
      undefined,
      { token }
    )).pipe(
      map(response => {
        console.log('✅ Promoción obtenida exitosamente:', response.id);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al obtener promoción:', error);
        throw error;
      })
    );
  }

  /**
   * Actualizar promoción
   */
  updatePromocion(id: string, promocionData: UpdatePromocionDto, token?: string): Observable<PromocionDto> {
    console.log('🔄 Actualizando promoción:', id, promocionData);
    
    return from(apiService.put<PromocionDto>(
      `${this.endpoint}/${id}`,
      promocionData,
      { token }
    )).pipe(
      map(response => {
        console.log('✅ Promoción actualizada exitosamente:', response.id);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al actualizar promoción:', error);
        throw error;
      })
    );
  }

  /**
   * Actualizar promoción con imagen
   */
  updatePromocionWithImage(id: string, promocionData: UpdatePromocionDto, imagen?: File, token?: string): Observable<PromocionDto> {
    console.log('🔄 Frontend - Actualizando promoción con imagen:', id, promocionData);
    
    const formData = new FormData();
    
    // Procesar cada campo del objeto
    Object.keys(promocionData).forEach(key => {
      const value = promocionData[key];
      
      if (value !== undefined && value !== null) {
        if (key === 'detalles' && Array.isArray(value)) {
          // Nuevo formato con cantidades
          formData.append(key, JSON.stringify(value));
        } else if (key === 'articulosIds' && Array.isArray(value)) {
          // Formato legacy
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, String(value));
        }
      }
    });
    
    if (imagen) {
      formData.append('imagen', imagen);
    }
    
    return from(apiService.putFormData<PromocionDto>(
      `${this.endpoint}/${id}`,
      formData,
      { token }
    )).pipe(
      map(response => {
        console.log('✅ Promoción con imagen actualizada exitosamente:', response.id);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al actualizar promoción con imagen:', error);
        throw error;
      })
    );
  }

  /**
   * Activar promoción
   */
  activarPromocion(id: string, token?: string): Observable<PromocionDto> {
    console.log('▶️ Activando promoción:', id);
    
    return from(apiService.put<PromocionDto>(
      `${this.endpoint}/${id}/activar`,
      {},
      { token }
    )).pipe(
      map(response => {
        console.log('✅ Promoción activada exitosamente:', response.id);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al activar promoción:', error);
        throw error;
      })
    );
  }

  /**
   * Desactivar promoción
   */
  desactivarPromocion(id: string, token?: string): Observable<PromocionDto> {
    console.log('⏸️ Desactivando promoción:', id);
    
    return from(apiService.put<PromocionDto>(
      `${this.endpoint}/${id}/desactivar`,
      {},
      { token }
    )).pipe(
      map(response => {
        console.log('✅ Promoción desactivada exitosamente:', response.id);
        return response;
      }),
      catchError(error => {
        console.error('❌ Error al desactivar promoción:', error);
        throw error;
      })
    );
  }

  /**
   * Eliminar promoción (soft delete)
   */
  deletePromocion(id: string, token?: string): Observable<void> {
    console.log('🗑️ Eliminando promoción:', id);
    
    return from(apiService.delete<void>(
      `${this.endpoint}/${id}`,
      { token }
    )).pipe(
      map(() => {
        console.log('✅ Promoción eliminada exitosamente:', id);
      }),
      catchError(error => {
        console.error('❌ Error al eliminar promoción:', error);
        throw error;
      })
    );
  }
}

// Crear y exportar instancia singleton
export const promocionService = PromocionService.getInstance();
export default promocionService;
