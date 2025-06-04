/**
 * Interfaces para la gestión de ingredientes (artículos insumo)
 * Basado en la documentación de endpoints del backend
 */

// Enums para ingredientes
export enum TipoInsumo {
  BEBIDA = 'BEBIDA',
  INGREDIENTE = 'INGREDIENTE',
  ENVASE = 'ENVASE',
  OTRO = 'OTRO'
}

// Interfaces para ingredientes
export interface CreateIngredienteDto {
  denominacion: string;
  precioCompra: number;
  stockActual: number;
  stockMinimo: number;
  stockMaximo?: number;
  esParaElaborar?: boolean;
  urlImagen?: string;
  rubroArticuloId?: string;
  unidadMedidaId?: string;
}

export interface IngredienteDto {
  id: string;
  denominacion: string;
  precioCompra: number;
  stockActual: number;
  stockMinimo: number;
  stockMaximo?: number;
  esParaElaborar: boolean;
  urlImagen?: string;
  rubroArticuloId?: string;
  unidadMedidaId?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  rubroArticulo?: {
    id: string;
    denominacion: string;
  };
  unidadMedida?: {
    id: string;
    denominacion: string;
    abreviatura?: string;
  };
}

export interface UpdateIngredienteDto extends Partial<CreateIngredienteDto> {}

export interface GetIngredientesQueryDto {
  page?: number;
  limit?: number;
  nombre?: string;
  rubroId?: string;
  stockBajo?: boolean;
  esParaElaborar?: boolean;
  [key: string]: any; // Index signature para compatibilidad con QueryParams
}

export interface UpdateStockDto {
  stock: number;
  precio?: number;
}

// Interfaces para rubros de artículos
export interface RubroArticuloDto {
  id: string;
  denominacion: string;
  createdAt: string;
  updatedAt: string;
}

// Interfaces para unidades de medida
export interface UnidadMedidaDto {
  id: string;
  denominacion: string;
  abreviatura: string;
  createdAt: string;
  updatedAt: string;
}
