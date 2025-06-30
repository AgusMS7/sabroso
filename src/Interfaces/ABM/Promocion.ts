import { SucursalDto } from './Sucursal'; // Para asociar promociones a sucursales
import { ArticuloManufacturadoDto } from './ArticuloManufacturado'; // Si PromocionDetalleDto lo usa directamente
import { InsumoDto } from './Insumo'; // Si PromocionDetalleDto lo usa directamente

// Enum para el tipo de descuento si se quisiera expandir en el futuro.
// Por ahora, la guía solo menciona "precio promocional", lo que podría ser un descuento total o un precio fijo para el conjunto.
// export enum TipoDescuentoPromocion {
//   PORCENTAJE = 'PORCENTAJE',
//   PRECIO_FIJO_TOTAL = 'PRECIO_FIJO_TOTAL',
//   // Otros tipos como "2x1", "segunda unidad al X%", etc.
// }

export interface PromocionDetalleDto {
  id?: string;
  // tipoArticulo: 'MANUFACTURADO' | 'INSUMO'; // Para diferenciar si el ID es de un producto o insumo
  // articuloId: string; // ID del ArticuloManufacturado o Insumo
  // Por simplicidad inicial y si el backend lo maneja así, podríamos tener campos separados o un DTO genérico de artículo
  articuloManufacturado?: ArticuloManufacturadoDto | null; // O solo el ID: string;
  articuloManufacturadoId?: string | null;
  insumo?: InsumoDto | null; // O solo el ID: string;
  insumoId?: string | null;
  cantidad: number;
  // precioPromocionalUnitario?: number; // Si cada item en la promo tiene un precio especial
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
  tipoPromocion: 'DESCUENTO' | 'PRECIO_FIJO';
  activa: boolean;
  urlImagen?: string;
  sucursal: {
    id: string;
    nombre: string;
  };
  detalles: PromocionDetalleDto[];
  // Mantener para retrocompatibilidad
  articulos?: Array<{
    id: string;
    denominacion: string;
    precioVenta: number;
  }>;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface CreatePromocionDto {
  denominacion: string;
  fechaDesde: string;
  fechaHasta: string;
  horaDesde: string;
  horaHasta: string;
  descripcion?: string;
  precioPromocional?: number;
  tipoPromocion: 'DESCUENTO' | 'PRECIO_FIJO';
  sucursalId?: string;
  detalles?: CreatePromocionDetalleDto[]; // Nuevo formato preferido con cantidades
  // Mantener para retrocompatibilidad
  articulosIds?: string[];
  urlImagen?: string;
}

export interface UpdatePromocionDto extends Partial<CreatePromocionDto> {}

export interface GetPromocionesQueryDto {
  id?: string;
  denominacion?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  activa?: boolean;
  vigentes?: boolean;
  sucursalId?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedPromocionesResponse {
  data: PromocionDto[];
  total: number;
  page: number;
  totalPages: number;
}

// Interface para crear/editar detalles de promoción
export interface CreatePromocionDetalleDto {
  articuloManufacturadoId: string;
  cantidad: number;
}

// Interfaces para promociones vigentes y activas
export interface PromocionVigenteDto extends PromocionDto {
  vigente: boolean;
}

export interface PromocionActivaDto extends PromocionDto {
  activa: true;
}

// ================================
// NUEVAS INTERFACES PARA PROMOCIONES COMO PRODUCTOS
// ================================

export interface DescuentoInfoDto {
  porcentaje: number;
  mensaje: string;
  ahorro: number;
}

export interface StockInfoDto {
  disponible: boolean;
  cantidad: number;
  articulosSinStock: string[];
}

export interface DetallePromocionProductoDto {
  articulo: string;
  cantidad: number;
}

export interface VigenciaPromocionDto {
  fechaDesde: string;
  fechaHasta: string;
  horaDesde: string;
  horaHasta: string;
}

export interface PromocionProductoDto {
  id: string;
  tipo: 'PROMOCION';
  denominacion: string;
  descripcion?: string;
  precio: number;
  precioOriginal: number;
  urlImagen?: string;
  descuento: DescuentoInfoDto;
  stock: StockInfoDto;
  detalles: DetallePromocionProductoDto[];
  vigencia: VigenciaPromocionDto;
}

export interface CalculoDescuentoDto {
  porcentaje: number;
  mensaje: string;
  precioOriginal: number;
  precioPromocional: number;
  ahorro: number;
}

export interface VerificacionStockDto {
  disponible: boolean;
  stockMinimo: number;
  articulosSinStock: string[];
}
