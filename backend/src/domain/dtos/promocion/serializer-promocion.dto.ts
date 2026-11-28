import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { TipoPromocion } from 'src/domain/enums/tipo-promocion.enum';
import { SerializerPromocionDetalleDto } from './promocion-detalle.dto';

// DTOs para objetos anidados
export class SucursalEnPromocionDto {
  @Expose()
  id: string;

  @Expose()
  nombre: string;
}

export class ArticuloEnPromocionDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;

  @Expose()
  precioVenta: number;
}

export class SerializerPromocionDto {
  @ApiProperty({ description: 'Identificador único de la promoción.' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Denominación de la promoción.' })
  @Expose()
  denominacion: string;

  @ApiProperty({ description: 'Fecha desde de la promoción.' })
  @Expose()
  fechaDesde: string;

  @ApiProperty({ description: 'Fecha hasta de la promoción.' })
  @Expose()
  fechaHasta: string;

  @ApiProperty({ description: 'Hora desde de la promoción.' })
  @Expose()
  horaDesde: string;

  @ApiProperty({ description: 'Hora hasta de la promoción.' })
  @Expose()
  horaHasta: string;

  @ApiPropertyOptional({ description: 'Descripción de la promoción.' })
  @Expose()
  descripcion?: string;

  @ApiPropertyOptional({
    description: 'Precio promocional.',
    type: Number,
    format: 'double',
  })
  @Expose()
  precioPromocional?: number;

  @ApiProperty({ description: 'Tipo de promoción.', enum: TipoPromocion })
  @Expose()
  tipoPromocion: TipoPromocion;

  @ApiProperty({ description: 'Estado de la promoción.' })
  @Expose()
  activa: boolean;

  @ApiPropertyOptional({
    description:
      'Indica si la promoción está soft-deleted (deletedAt no nulo).',
    default: false,
  })
  @Expose()
  eliminado?: boolean;

  @ApiPropertyOptional({ description: 'URL de la imagen de la promoción.' })
  @Expose()
  urlImagen?: string;

  @ApiPropertyOptional({
    description: 'Información básica de la sucursal asociada.',
    type: SucursalEnPromocionDto,
  })
  @Expose()
  @Type(() => SucursalEnPromocionDto)
  sucursal?: SucursalEnPromocionDto;

  @ApiPropertyOptional({
    description:
      'Detalles de artículos asociados a la promoción (con cantidades).',
    type: [SerializerPromocionDetalleDto],
  })
  @Expose()
  @Type(() => SerializerPromocionDetalleDto)
  detalles?: SerializerPromocionDetalleDto[];

  // Mantener articulos para retrocompatibilidad
  @ApiPropertyOptional({
    description:
      'DEPRECADO: Use detalles en su lugar. Artículos asociados a la promoción (sin cantidad).',
    type: [ArticuloEnPromocionDto],
    deprecated: true,
  })
  @Expose()
  @Type(() => ArticuloEnPromocionDto)
  articulos?: ArticuloEnPromocionDto[];

  @ApiProperty({ description: 'Fecha de creación del registro.' })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última actualización del registro.',
  })
  @Expose()
  updatedAt: Date;
}
