import axios from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';

// Interfaces para los parámetros de la API
export interface ListArticulosParams {
  page?: number;
  limit?: number;
  nombre?: string;
  [key: string]: string | number | boolean | undefined;
}

// Importamos RankingParams desde el archivo types correspondiente
import { RankingParams } from '../../Types/ranking.types';

export interface ArticuloManufacturadoCompleto extends ArticuloManufacturado {
  insumos?: Array<{
    id: string;
    nombre: string;
    cantidad: number;
  }>;
}

export interface CreateArticuloData {
  denominacion: string;
  descripcion?: string;
  tiempoEstimadoCocina: number;
  precioVenta: number;
  categoriaId: string;
  costo?: number;
  urlImagen?: string;
  insumos?: Array<{
    insumoId: string;
    cantidad: number;
  }>;
}

export interface UpdateArticuloData extends Partial<CreateArticuloData> {
  id: string;
}

export interface RankingItem {
  id: string;
  denominacion: string;
  cantidadVendida: number;
  totalIngresos: number;
}

// Servicio centralizado para todas las operaciones de artículos manufacturados
export class ArticulosManufacturadosService {
  private static baseUrl = `${backend_url}/articulos-manufacturados`;

  // 1. Listado con paginación y búsqueda
  static async list(params: ListArticulosParams = {}) {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.nombre) queryParams.append('nombre', params.nombre);

    const url = `${this.baseUrl}?${queryParams.toString()}`;
    return axios.get(url);
  }

  // 2. Detalle de un artículo específico
  static async detail(id: string) {
    return axios.get(`${this.baseUrl}/${id}`);
  }

  // 3. Detalle completo con insumos
  static async detailCompleto(id: string) {
    return axios.get(`${this.baseUrl}/${id}/completo`);
  }

  // 4. Detalle completo con insumos usando el nuevo endpoint /details
  static async detailCompletoV2(id: string) {
    return axios.get(`${this.baseUrl}/${id}/details`);
  }

  // 5. Crear artículo simple (multipart/form-data)
  static async create(data: CreateArticuloData, imageFile?: File) {
    const formData = new FormData();

    // Agregar campos básicos
    formData.append('denominacion', data.denominacion);
    if (data.descripcion) formData.append('descripcion', data.descripcion);
    formData.append('tiempoEstimadoCocina', data.tiempoEstimadoCocina.toString());
    formData.append('precioVenta', data.precioVenta.toString());
    formData.append('categoriaId', data.categoriaId);

    // Agregar imagen si existe
    if (imageFile) {
      formData.append('imagen', imageFile);
    }

    return axios.post(this.baseUrl, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  // 6. Crear artículo completo con insumos (multipart/form-data) - CORREGIDO
  static async createCompleto(data: CreateArticuloData, imageFile?: File, extraHeaders: Record<string, string> = {}) {
    const formData = new FormData();
    // Convertir y agregar campos básicos
    if (data.denominacion) formData.append('denominacion', data.denominacion);
    if (data.descripcion) formData.append('descripcion', data.descripcion);
    if (data.tiempoEstimadoCocina !== undefined && data.tiempoEstimadoCocina !== null)
      formData.append('tiempoEstimadoCocina', String(data.tiempoEstimadoCocina));
    if (data.precioVenta !== undefined && data.precioVenta !== null)
      formData.append('precioVenta', String(data.precioVenta));
    if (data.costo !== undefined && data.costo !== null)
      formData.append('costo', String(data.costo));
    if (data.categoriaId) formData.append('categoriaId', data.categoriaId);
    // Agregar insumos como JSON si existen
    if (data.insumos && data.insumos.length > 0) {
      formData.append('insumos', JSON.stringify(data.insumos));
    }
    // Agregar imagen si existe
    if (imageFile) {
      formData.append('imagen', imageFile);
    }
    // Usar solo el endpoint base (POST único)
    return axios.post(this.baseUrl, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...extraHeaders,
      },
    });
  }
  // 7. Crear artículo con URL de imagen (JSON)
  static async createWithUrl(data: CreateArticuloData & { imageUrl: string }) {
    return axios.post(`${this.baseUrl}/with-url`, data, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }
  // 8. Crear artículo completo con URL de imagen (JSON)
  static async createCompletoWithUrl(data: CreateArticuloData & { imageUrl: string }) {
    return axios.post(`${this.baseUrl}/completo/with-url`, data, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  // 9. Actualizar artículo (multipart/form-data)
  static async update(id: string, data: Partial<CreateArticuloData>, imageFile?: File) {
    const formData = new FormData();

    // Solo agregar campos que existen
    if (data.denominacion) formData.append('denominacion', data.denominacion);
    if (data.descripcion) formData.append('descripcion', data.descripcion);
    if (data.tiempoEstimadoCocina)
      formData.append('tiempoEstimadoCocina', data.tiempoEstimadoCocina.toString());
    if (data.precioVenta) formData.append('precioVenta', data.precioVenta.toString());
    if (data.categoriaId) formData.append('categoriaId', data.categoriaId);

    // Agregar imagen si existe
    if (imageFile) {
      formData.append('imagen', imageFile);
    }

    return axios.put(`${this.baseUrl}/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  // 10. Actualizar artículo con URL de imagen (JSON)
  static async updateWithUrl(id: string, data: Partial<CreateArticuloData>) {
    return axios.put(`${this.baseUrl}/${id}/with-url`, data, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  // 10.5. Actualizar artículo completo con insumos (multipart/form-data)
  static async updateCompleto(id: string, data: Partial<CreateArticuloData>, imageFile?: File, extraHeaders: Record<string, string> = {}) {
    console.log('=== UPDATE COMPLETO - FRONTEND ===');
    console.log('ID del producto:', id);
    console.log('Datos recibidos:', data);
    console.log('Archivo de imagen:', imageFile);

    // Validaciones previas
    if (!id || !id.trim()) {
      throw new Error('ID del producto es requerido para la actualización');
    }

    const formData = new FormData();

    // Convertir y agregar campos básicos con validación
    if (data.denominacion?.trim()) {
      formData.append('denominacion', data.denominacion.trim());
    }
    if (data.descripcion !== undefined) {
      formData.append('descripcion', (data.descripcion || '').trim());
    }
    if (data.tiempoEstimadoCocina !== undefined && data.tiempoEstimadoCocina !== null) {
      const tiempo = Number(data.tiempoEstimadoCocina);
      if (isNaN(tiempo) || tiempo < 0) {
        throw new Error('El tiempo estimado de cocina debe ser un número válido');
      }
      formData.append('tiempoEstimadoCocina', String(tiempo));
    }
    if (data.precioVenta !== undefined && data.precioVenta !== null) {
      const precio = Number(data.precioVenta);
      if (isNaN(precio) || precio <= 0) {
        throw new Error('El precio de venta debe ser un número mayor a 0');
      }
      formData.append('precioVenta', String(precio));
    }
    if (data.costo !== undefined && data.costo !== null) {
      const costo = Number(data.costo);
      if (isNaN(costo) || costo < 0) {
        throw new Error('El costo debe ser un número mayor o igual a 0');
      }
      formData.append('costo', String(costo));
    }
    if (data.categoriaId?.trim()) {
      formData.append('categoriaId', data.categoriaId.trim());
    }

    // Agregar insumos como JSON si existen
    if (data.insumos && Array.isArray(data.insumos) && data.insumos.length > 0) {
      console.log('Validando insumos antes del envío:', data.insumos);

      // Validar cada insumo antes del envío
      const insumosValidos = data.insumos
        .filter((insumo, index) => {
          if (!insumo || typeof insumo !== 'object') {
            console.warn(`Insumo ${index + 1} no es un objeto válido:`, insumo);
            return false;
          }
          if (!insumo.insumoId || typeof insumo.insumoId !== 'string' || !insumo.insumoId.trim()) {
            console.warn(`Insumo ${index + 1} no tiene insumoId válido:`, insumo);
            return false;
          }
          const cantidad = Number(insumo.cantidad);
          if (isNaN(cantidad) || cantidad <= 0) {
            console.warn(`Insumo ${index + 1} no tiene cantidad válida:`, insumo);
            return false;
          }
          return true;
        })
        .map((insumo) => ({
          insumoId: insumo.insumoId.trim(),
          cantidad: Number(insumo.cantidad),
        }));

      if (insumosValidos.length > 0) {
        console.log('Insumos válidos a enviar:', insumosValidos);
        formData.append('insumos', JSON.stringify(insumosValidos));
      } else {
        console.log('No hay insumos válidos después de la validación');
      }
    } else {
      console.log('NO se enviaron insumos - array vacío o undefined');
    }

    // Agregar imagen si existe
    if (imageFile) {
      formData.append('imagen', imageFile);
    }

    console.log('FormData preparado. Haciendo PUT a:', `${this.baseUrl}/${id}`);

    // Log del contenido del FormData
    for (let [key, value] of formData.entries()) {
      console.log(`FormData - ${key}:`, value);
    }

    return axios.put(`${this.baseUrl}/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...extraHeaders,
      },
    });
  }

  // 11. Actualizar solo imagen (archivo)
  static async updateImage(id: string, imageFile: File) {
    const formData = new FormData();
    formData.append('imagen', imageFile);

    return axios.put(`${this.baseUrl}/upload/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  // 12. Actualizar solo imagen (URL)
  static async updateImageUrl(id: string, urlImagen: string) {
    return axios.put(
      `${this.baseUrl}/upload-url/${id}`,
      { urlImagen },
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }

  // 13. Eliminar artículo (soft delete)
  static async softDelete(id: string) {
    return axios.delete(`${this.baseUrl}/${id}`);
  }

  // 14. Eliminar artículo definitivamente (hard delete)
  static async hardDelete(id: string) {
    return axios.delete(`${this.baseUrl}/${id}/hard`);
  }

  // 15. Restaurar artículo eliminado
  static async restore(id: string) {
    return axios.patch(`${this.baseUrl}/${id}/restore`);
  } // 16. Ranking de productos más vendidos
  static async ranking(params: RankingParams) {
    const queryParams = new URLSearchParams();

    // Usar fechaDesde/fechaHasta como valores principales, con fechaInicio/fechaFin y desde/hasta como fallback
    if (params.fechaDesde || params.fechaInicio || params.desde) {
      queryParams.append(
        'desde',
        (params.fechaDesde || params.fechaInicio || params.desde || '').toString()
      );
    }

    if (params.fechaHasta || params.fechaFin || params.hasta) {
      queryParams.append(
        'hasta',
        (params.fechaHasta || params.fechaFin || params.hasta || '').toString()
      );
    }

    // Añadir el resto de parámetros disponibles
    if (params.limit || params.top) {
      queryParams.append('top', (params.limit || params.top || 10).toString());
    }

    if (params.categoria) {
      queryParams.append('categoria', params.categoria);
    }

    if (params.incluirInactivos !== undefined) {
      queryParams.append('incluirInactivos', params.incluirInactivos.toString());
    }

    if (params.orderBy) {
      queryParams.append('orderBy', params.orderBy);
    }

    if (params.orderDirection) {
      queryParams.append('orderDirection', params.orderDirection);
    }

    return axios.get(`${this.baseUrl}/ranking?${queryParams.toString()}`);
  }
  // 17. Obtener artículos eliminados
  static async getDeleted(params: ListArticulosParams = {}) {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.nombre) queryParams.append('nombre', params.nombre);

    return axios.get(`${this.baseUrl}/deleted?${queryParams.toString()}`);
  }

  // 18. Crear artículo simple con archivo (alias para create)
  static async createWithFile(
    denominacion: string,
    descripcion: string,
    tiempoEstimadoCocina: number,
    precioVenta: number,
    categoriaId: string,
    imageFile: File
  ) {
    return this.create(
      {
        denominacion,
        descripcion,
        tiempoEstimadoCocina,
        precioVenta,
        categoriaId,
      },
      imageFile
    );
  }

  // 19. Crear artículo completo con archivo (alias para createCompleto)
  static async createCompleteWithFile(
    denominacion: string,
    descripcion: string,
    tiempoEstimadoCocina: number,
    precioVenta: number,
    categoriaId: string,
    imageFile: File,
    insumos: Array<{ insumoId: string; cantidad: number }>
  ) {
    return this.createCompleto(
      {
        denominacion,
        descripcion,
        tiempoEstimadoCocina,
        precioVenta,
        categoriaId,
        insumos,
      },
      imageFile
    );
  } // 20. Obtener detalle completo (alias para compatibilidad)
  static async getCompleteDetail(id: string) {
    return this.detailCompleto(id);
  }
}

export default ArticulosManufacturadosService;
