import axios from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';

// Interfaces para los parámetros de la API
export interface ListArticulosParams {
  page?: number;
  limit?: number;
  nombre?: string;
}

export interface RankingParams {
  desde: string; // YYYY-MM-DD
  hasta: string; // YYYY-MM-DD
}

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

  // 4. Crear artículo simple (multipart/form-data)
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

  // 5. Crear artículo completo con insumos (multipart/form-data)
  static async createCompleto(data: CreateArticuloData, imageFile?: File) {
    const formData = new FormData();
    
    // Agregar campos básicos
    formData.append('denominacion', data.denominacion);
    if (data.descripcion) formData.append('descripcion', data.descripcion);
    formData.append('tiempoEstimadoCocina', data.tiempoEstimadoCocina.toString());
    formData.append('precioVenta', data.precioVenta.toString());
    formData.append('categoriaId', data.categoriaId);
    
    // Agregar insumos como JSON
    if (data.insumos && data.insumos.length > 0) {
      formData.append('insumos', JSON.stringify(data.insumos));
    }
    
    // Agregar imagen si existe
    if (imageFile) {
      formData.append('imagen', imageFile);
    }

    return axios.post(`${this.baseUrl}/completo`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  // 6. Crear artículo con URL de imagen (JSON)
  static async createWithUrl(data: CreateArticuloData) {
    return axios.post(`${this.baseUrl}/with-url`, data, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  // 7. Crear artículo completo con URL de imagen (JSON)
  static async createCompletoWithUrl(data: CreateArticuloData) {
    return axios.post(`${this.baseUrl}/completo/with-url`, data, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  // 8. Actualizar artículo (multipart/form-data)
  static async update(id: string, data: Partial<CreateArticuloData>, imageFile?: File) {
    const formData = new FormData();
    
    // Solo agregar campos que existen
    if (data.denominacion) formData.append('denominacion', data.denominacion);
    if (data.descripcion) formData.append('descripcion', data.descripcion);
    if (data.tiempoEstimadoCocina) formData.append('tiempoEstimadoCocina', data.tiempoEstimadoCocina.toString());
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

  // 9. Actualizar artículo con URL de imagen (JSON)
  static async updateWithUrl(id: string, data: Partial<CreateArticuloData>) {
    return axios.put(`${this.baseUrl}/${id}/with-url`, data, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  // 10. Actualizar solo imagen (archivo)
  static async updateImage(id: string, imageFile: File) {
    const formData = new FormData();
    formData.append('imagen', imageFile);

    return axios.put(`${this.baseUrl}/upload/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  // 11. Actualizar solo imagen (URL)
  static async updateImageUrl(id: string, urlImagen: string) {
    return axios.put(`${this.baseUrl}/upload-url/${id}`, { urlImagen }, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  // 12. Eliminar artículo (soft delete)
  static async softDelete(id: string) {
    return axios.delete(`${this.baseUrl}/${id}`);
  }

  // 13. Eliminar artículo definitivamente (hard delete)
  static async hardDelete(id: string) {
    return axios.delete(`${this.baseUrl}/${id}/hard`);
  }

  // 14. Restaurar artículo eliminado
  static async restore(id: string) {
    return axios.patch(`${this.baseUrl}/${id}/restore`);
  }

  // 15. Ranking de productos más vendidos
  static async ranking(params: RankingParams) {
    const queryParams = new URLSearchParams();
    queryParams.append('desde', params.desde);
    queryParams.append('hasta', params.hasta);

    return axios.get(`${this.baseUrl}/ranking?${queryParams.toString()}`);
  }

  // 16. Obtener artículos eliminados
  static async getDeleted(params: ListArticulosParams = {}) {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.nombre) queryParams.append('nombre', params.nombre);

    return axios.get(`${this.baseUrl}/deleted?${queryParams.toString()}`);
  }
}

export default ArticulosManufacturadosService;
