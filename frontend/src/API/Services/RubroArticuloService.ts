import { apiService } from './ApiService';

export interface RubroArticuloDto {
  id: string;
  denominacion: string;
  rubroPadreId?: string;
  rubroPadre?: {
    id: string;
    denominacion: string;
  };
  subRubros?: RubroArticuloDto[];
  cantidadArticulos?: number;
  deletedAt?: Date | null;
}

export interface PaginatedRubroArticuloResponse {
  data: RubroArticuloDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export class RubroArticuloService {
  /**
   * Obtiene todos los rubros artículos
   */
  static async getRubrosArticulos(token: string): Promise<RubroArticuloDto[]> {
    return apiService.get<RubroArticuloDto[]>('rubros-articulos', undefined, { token });
  }

  /**
   * Obtiene rubros artículos paginados con búsqueda
   */
  static async getRubrosArticulosPaginated(
    page: number = 1,
    limit: number = 10,
    search: string = '',
  token: string,
  options?: { includeDeleted?: boolean; onlyDeleted?: boolean }
  ): Promise<PaginatedRubroArticuloResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      search: search.trim()
    });
  if (options?.includeDeleted) params.append('includeDeleted', 'true');
  if (options?.onlyDeleted) params.append('onlyDeleted', 'true');

    return apiService.get<PaginatedRubroArticuloResponse>(
      `rubros-articulos/paginated?${params.toString()}`,
      undefined,
      { token }
    );
  }

  /**
   * Obtiene un rubro artículo por ID
   */
  static async getRubroArticuloById(id: string, token: string): Promise<RubroArticuloDto> {
    return apiService.get<RubroArticuloDto>(`rubros-articulos/${id}`, undefined, { token });
  }

  /** Obtener dependencias (insumos y manufacturados) previas a eliminación */
  static async getRubroDependencies(id: string, token: string): Promise<{
    rubro: { id: string; denominacion: string };
    counts: { insumos: number; manufacturados: number };
    insumos: { id: string; denominacion: string }[];
    manufacturados: { id: string; denominacion: string }[];
  }> {
    return apiService.get(`rubros-articulos/${id}/dependencies`, undefined, { token });
  }

  /**
   * Crea un nuevo rubro artículo
   */
  static async createRubroArticulo(
    rubroData: {
      denominacion: string;
      rubroPadreId?: string;
    },
    token: string
  ): Promise<RubroArticuloDto> {
    return apiService.post<RubroArticuloDto>('rubros-articulos', rubroData, { token });
  }

  /**
   * Actualiza un rubro artículo
   */
  static async updateRubroArticulo(
    id: string,
    rubroData: {
      denominacion: string;
      rubroPadreId?: string;
    },
    token: string
  ): Promise<RubroArticuloDto> {
    return apiService.put<RubroArticuloDto>(`rubros-articulos/${id}`, rubroData, { token });
  }

  /**
   * Elimina un rubro artículo (soft delete)
   */
  static async deleteRubroArticulo(id: string, token: string): Promise<boolean> {
    return apiService.delete<boolean>(`rubros-articulos/${id}`, { token });
  }

  /**
   * Restaura un rubro artículo eliminado lógicamente
   */
  static async restoreRubroArticulo(id: string, token: string): Promise<RubroArticuloDto> {
    return apiService.put<RubroArticuloDto>(`rubros-articulos/${id}/restore`, {}, { token });
  }

  /**
   * Obtiene rubros artículos padres
   */
  static async getRubrosArticulosPadres(token: string): Promise<RubroArticuloDto[]> {
    return apiService.get<RubroArticuloDto[]>('rubros-articulos/padres', undefined, { token });
  }
}
