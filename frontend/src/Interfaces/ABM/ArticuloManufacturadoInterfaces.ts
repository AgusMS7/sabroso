import { ArticuloManufacturado } from './ArticuloManufacturado';

// Interface para la respuesta paginada de la API
export interface ArticulosResponse {
  content: ArticuloManufacturado[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
}

// Interface para los insumos de un artículo
export interface InsumoDetalle {
  id: string;
  nombre: string;
  cantidad: number;
  unidadMedida?: string;
}

// Interface para artículo manufacturado completo con insumos
export interface ArticuloManufacturadoCompleto extends ArticuloManufacturado {
  insumos: InsumoDetalle[];
}

// Interface para el formulario de creación/edición
export interface ArticuloFormData {
  denominacion: string;
  descripcion: string;
  tiempoEstimadoCocina: number;
  precioVenta: number;
  categoriaId: string;
  urlImagen?: string;
  incluirInsumos: boolean;
  insumos: Array<{
    insumoId: string;
    cantidad: number;
  }>;
}

// Interface para el ranking
export interface RankingItem {
  id: string;
  denominacion: string;
  cantidadVendida: number;
  totalIngresos: number;
  urlImagen?: string;
}

// Interface para filtros de búsqueda
export interface ArticulosFilters {
  nombre?: string;
  categoriaId?: string;
  precioMin?: number;
  precioMax?: number;
  soloDisponibles?: boolean;
}

// Interface para opciones de paginación
export interface PaginationOptions {
  page: number;
  size: number;
  sort?: string;
  direction?: 'asc' | 'desc';
}

// Interface para el estado de carga
export interface LoadingState {
  loading: boolean;
  error: string | null;
  success: boolean;
}

// Interface para datos de imagen
export interface ImageData {
  file: File | null;
  url: string | null;
  preview: string | null;
}

// Enum para tipos de operación
export enum OperationType {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  RESTORE = 'RESTORE'
}

// Interface para historial de cambios
export interface ChangeHistory {
  id: string;
  operation: OperationType;
  timestamp: Date;
  user: string;
  changes: Record<string, any>;
}
