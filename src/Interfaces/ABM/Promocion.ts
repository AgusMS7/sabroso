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
  descripcion?: string;
  fechaDesde: string; // ISO Date string
  fechaHasta: string; // ISO Date string
  horaDesde?: string; // Formato HH:mm, opcional
  horaHasta?: string; // Formato HH:mm, opcional
  // tipoDescuento: TipoDescuentoPromocion; // Si se usa el enum
  // valorDescuento?: number; // Si es porcentaje (ej 20 por 20%) o monto fijo de descuento
  precioPromocional: number; // Precio final de la promoción completa
  activa: boolean;
  promocionDetalles: PromocionDetalleDto[];
  sucursalesAplica?: SucursalDto[]; // Sucursales donde aplica la promoción
  sucursalesIds?: string[]; // Solo IDs para envío al backend en create/update
  imagenUrl?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface CreatePromocionDto {
  denominacion: string;
  descripcion?: string;
  fechaDesde: string;
  fechaHasta: string;
  horaDesde?: string;
  horaHasta?: string;
  precioPromocional: number;
  activa?: boolean;
  promocionDetalles: Array<Omit<PromocionDetalleDto, 'id' | 'articuloManufacturado' | 'insumo'> & { articuloManufacturadoId?: string | null; insumoId?: string | null; }>; // Solo IDs para detalles
  sucursalesIds?: string[];
  imagen?: File | null; // Para carga de imagen
}

export interface UpdatePromocionDto extends Partial<Omit<CreatePromocionDto, 'imagen' | 'promocionDetalles'>> {
  promocionDetalles?: Array<Partial<Omit<PromocionDetalleDto, 'articuloManufacturado' | 'insumo'>> & { id?: string; articuloManufacturadoId?: string | null; insumoId?: string | null; }>; // Detalles pueden tener ID para update, o no tenerlo si son nuevos
  imagen?: File | null; // Para carga de nueva imagen o mantener la existente
  keepExistingImage?: boolean; // Flag para indicar si se debe mantener la imagen actual en el backend
}

export interface GetPromocionesQueryDto {
  denominacion?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  activa?: boolean;
  sucursalId?: string;
  page?: number;
  limit?: number;
  sortBy?: string; 
  order?: 'ASC' | 'DESC';
}

export interface PaginatedPromocionesResponse {
  data: PromocionDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} 