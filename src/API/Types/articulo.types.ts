/**
 * Interfaces para la gestión de artículos manufacturados
 * Basado en la documentación de endpoints del backend
 */

export interface CreateArticuloManufacturadoDto {
  denominacion: string;
  descripcion?: string;
  tiempoEstimadoCocina: number;
  precioVenta: number;
  categoriaId: string;
  urlImagen?: string;
  costo?: number;
  insumos?: CreateDetalleArticuloDto[];
}

export interface CreateDetalleArticuloDto {
  cantidad: number;
  unidadMedidaId: string;
  articuloInsumoId: string;
}

export interface ArticuloManufacturadoDto {
  id: string;
  denominacion: string;
  descripcion?: string;
  tiempoEstimadoCocina: number;
  precioVenta: number;
  urlImagen?: string;
  categoriaId: string;
  categoria?: any;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  eliminado?: boolean;
  detalles?: DetalleArticuloDto[];
  costoEstimado?: number;
  costo?: number;
}

export interface DetalleArticuloDto {
  id: string;
  cantidad: number;
  unidadMedidaId: string;
  articuloInsumoId: string;
  articuloManufacturadoId: string;
  unidadMedida?: any;
  articuloInsumo?: any;
}

export interface UpdateArticuloManufacturadoDto {
  denominacion?: string;
  descripcion?: string;
  tiempoEstimadoCocina?: number;
  precioVenta?: number;
  categoriaId?: string;
  urlImagen?: string;
}

export interface GetArticulosQueryDto {
  denominacion?: string;
  categoriaId?: string;
  precioMin?: number;
  precioMax?: number;
  page?: number;
  limit?: number;
}

export interface RankingArticuloDto {
  articuloId: string;
  denominacion: string;
  totalVendido: number;
  ingresos: number;
  categoria?: string;
}

export interface GetRankingQueryDto {
  desde: string; // fecha en formato YYYY-MM-DD
  hasta: string; // fecha en formato YYYY-MM-DD
}
