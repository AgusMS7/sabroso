import { ArticuloManufacturadoDto } from './ArticuloManufacturado';
import { InsumoDto } from './Insumo';

// ================================
// TYPES AND ENUMS
// ================================

export type TipoPromocion = 'DESCUENTO' | 'PRECIO_FIJO';

// ================================
// DETALLE PROMOCION INTERFACES
// ================================

export interface PromocionDetalleDto {
  id?: string;
  articuloManufacturado?: ArticuloManufacturadoDto | null;
  articuloManufacturadoId?: string | null;
  articulo?: ArticuloManufacturadoDto | null; // For compatibility with backend response
  articuloId?: string | null; // For compatibility with backend response
  insumo?: InsumoDto | null;
  insumoId?: string | null;
  cantidad: number;
  /** Precio unitario opcional provisto por respuestas legacy/serializadas. */
  precioUnitario?: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface CreatePromocionDetalleDto {
  articuloManufacturadoId: string;
  cantidad: number;
}

// ================================
// MAIN PROMOCION INTERFACES
// ================================

export interface PromocionDto {
  id: string;
  denominacion: string;
  fechaDesde: string;
  fechaHasta: string;
  horaDesde: string;
  horaHasta: string;
  descripcion?: string;
  precioPromocional?: number;
  tipoPromocion: TipoPromocion;
  activa: boolean;
  urlImagen?: string;
  // Sucursal information
  sucursal?: {
    id: string;
    nombre: string;
  } | null;
  idSucursal?: string | null; // For backend compatibility
  // New format with quantities (preferred)
  detalles?: PromocionDetalleDto[];
  // Legacy format for backward compatibility
  articulos?: Array<{
    id: string;
    denominacion: string;
    precioVenta: number;
    urlImagen?: string;
  }>;
  // Timestamps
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
  tipoPromocion: TipoPromocion;
  sucursalId?: string | null; // Optional - can be null for general promotions
  // New format with quantities (preferred)
  detalles?: CreatePromocionDetalleDto[];
  // Legacy format for backward compatibility
  articulosIds?: string[];
  urlImagen?: string;
}

export interface UpdatePromocionDto extends Partial<CreatePromocionDto> {
  id?: string; // Optional for update operations
}

// ================================
// QUERY AND PAGINATION INTERFACES
// ================================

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
  // Additional filters
  tipoPromocion?: TipoPromocion;
  ordenarPor?: 'fechaDesde' | 'fechaHasta' | 'denominacion' | 'createdAt';
  orden?: 'ASC' | 'DESC';
  includeDeleted?: boolean;
  onlyDeleted?: boolean;
  [key: string]: string | number | boolean | undefined;
}

export interface PaginatedPromocionesResponse {
  data: PromocionDto[];
  total: number;
  page: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
}

// ================================
// SPECIALIZED PROMOCION INTERFACES
// ================================

export interface PromocionVigenteDto extends PromocionDto {
  vigente: boolean;
  enHorario?: boolean;
  diasRestantes?: number;
}

export interface PromocionActivaDto extends PromocionDto {
  activa: true;
  vigente?: boolean;
  enHorario?: boolean;
}

// ================================
// PROMOCIONES COMO PRODUCTOS
// ================================

export interface DescuentoInfoDto {
  porcentaje: number;
  mensaje: string;
  ahorro: number;
  precioOriginal: number;
  precioPromocional: number;
}

export interface StockInfoDto {
  disponible: boolean;
  cantidad: number;
  articulosSinStock: string[];
  stockMinimo?: number;
}

export interface DetallePromocionProductoDto {
  articulo: string;
  articuloId: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface VigenciaPromocionDto {
  fechaDesde: string;
  fechaHasta: string;
  horaDesde: string;
  horaHasta: string;
  vigente: boolean;
  enHorario: boolean;
  diasRestantes: number;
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
  sucursal?: {
    id: string;
    nombre: string;
  };
}

// ================================
// CALCULATION AND VALIDATION INTERFACES
// ================================

export interface CalculoDescuentoDto {
  porcentaje: number;
  mensaje: string;
  precioOriginal: number;
  precioPromocional: number;
  ahorro: number;
  tipoPromocion: TipoPromocion;
  esValido: boolean;
  errores?: string[];
}

export interface VerificacionStockDto {
  disponible: boolean;
  stockMinimo: number;
  articulosSinStock: string[];
  mensaje: string;
  advertencias?: string[];
  detallesStock: Array<{
    articuloId: string;
    articulo: string;
    stockDisponible: number;
    cantidadRequerida: number;
    suficiente: boolean;
  }>;
}

// ================================
// VALIDATION RESPONSE INTERFACES
// ================================

export interface ValidacionNombreDto {
  disponible: boolean;
  mensaje: string;
  sugerencias?: string[];
}

export interface ValidacionFechasDto {
  valido: boolean;
  errores: string[];
  advertencias?: string[];
  diasDuracion?: number;
}

// ================================
// ESTADISTICAS Y REPORTES
// ================================

export interface EstadisticasPromocionDto {
  id: string;
  denominacion: string;
  totalUsos: number;
  totalVentas: number;
  ahorroGenerado: number;
  popularidad: number;
  efectividad: number;
  periodo: {
    fechaDesde: string;
    fechaHasta: string;
  };
}

export interface ReportePromocionesDto {
  totalPromociones: number;
  promocionesActivas: number;
  promocionesVigentes: number;
  promocionesVencidas: number;
  ventasTotales: number;
  ahorroTotal: number;
  promocionMasPopular: EstadisticasPromocionDto;
  promocionMasEfectiva: EstadisticasPromocionDto;
  periodo: {
    fechaDesde: string;
    fechaHasta: string;
  };
}

// ================================
// BULK OPERATIONS INTERFACES
// ================================

export interface BulkOperationPromocionDto {
  ids: string[];
  operacion: 'activar' | 'desactivar' | 'eliminar';
  fecha?: string; // For scheduled operations
}

export interface BulkOperationResultDto {
  exitoso: string[];
  fallidos: Array<{
    id: string;
    motivo: string;
  }>;
  resumen: {
    total: number;
    exitosos: number;
    fallidos: number;
  };
}

// ================================
// EXPORT ALL TYPES
// ================================

export type {
  // Main interfaces
  PromocionDto as Promocion,
  CreatePromocionDto as CreatePromocion,
  UpdatePromocionDto as UpdatePromocion,
  PromocionDetalleDto as PromocionDetalle,
  CreatePromocionDetalleDto as CreatePromocionDetalle,
  // Query interfaces
  GetPromocionesQueryDto as GetPromocionesQuery,
  PaginatedPromocionesResponse as PaginatedPromociones,
  // Specialized interfaces
  PromocionVigenteDto as PromocionVigente,
  PromocionActivaDto as PromocionActiva,
  PromocionProductoDto as PromocionProducto,
  // Calculation interfaces
  CalculoDescuentoDto as CalculoDescuento,
  VerificacionStockDto as VerificacionStock,
  DescuentoInfoDto as DescuentoInfo,
  StockInfoDto as StockInfo,
  // Validation interfaces
  ValidacionNombreDto as ValidacionNombre,
  ValidacionFechasDto as ValidacionFechas,
  // Statistics interfaces
  EstadisticasPromocionDto as EstadisticasPromocion,
  ReportePromocionesDto as ReportePromociones,
  // Bulk operation interfaces
  BulkOperationPromocionDto as BulkOperationPromocion,
  BulkOperationResultDto as BulkOperationResult,
};
