import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  ValidateNested,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';

// Enum para el tipo de producto
export enum TipoProducto {
  ARTICULO = 'ARTICULO',
  PROMOCION = 'PROMOCION',
}

// DTO para información de descuento
export class DescuentoInfoDto {
  @ApiProperty({ description: 'Porcentaje de descuento (0-100)' })
  @IsNumber()
  porcentaje: number;

  @ApiProperty({ description: 'Monto total ahorrado' })
  @IsNumber()
  ahorro: number;

  @ApiProperty({ description: 'Mensaje descriptivo del descuento' })
  @IsString()
  mensaje: string;
}

// DTO para información de stock
export class StockInfoDto {
  @ApiProperty({ description: 'Cantidad disponible' })
  @IsNumber()
  disponible: number;

  @ApiProperty({ description: 'Indica si hay stock disponible' })
  @IsString()
  estado: 'DISPONIBLE' | 'AGOTADO' | 'LIMITADO';

  @ApiProperty({ description: 'Mensaje sobre el stock' })
  @IsString()
  mensaje: string;
}

// DTO para vigencia de la promoción
export class VigenciaPromocionDto {
  @ApiProperty({ description: 'Indica si la promoción está vigente ahora' })
  vigente: boolean;

  @ApiProperty({ description: 'Fecha de inicio de la promoción' })
  @IsString()
  fechaDesde: string;

  @ApiProperty({ description: 'Fecha de fin de la promoción' })
  @IsString()
  fechaHasta: string;

  @ApiProperty({ description: 'Hora de inicio' })
  @IsString()
  horaDesde: string;

  @ApiProperty({ description: 'Hora de fin' })
  @IsString()
  horaHasta: string;

  @ApiProperty({ description: 'Días restantes de la promoción' })
  @IsNumber()
  diasRestantes: number;
}

// DTO para detalles de los productos incluidos
export class DetallePromocionProductoDto {
  @ApiProperty({ description: 'Nombre del artículo' })
  @IsString()
  articulo: string;

  @ApiProperty({ description: 'ID del artículo manufacturado' })
  @IsString()
  articuloId: string;

  @ApiProperty({ description: 'Cantidad incluida en la promoción' })
  @IsNumber()
  cantidad: number;

  @ApiProperty({ description: 'Precio unitario del artículo' })
  @IsNumber()
  precioUnitario: number;

  @ApiProperty({ description: 'Subtotal del artículo (cantidad * precio)' })
  @IsNumber()
  subtotal: number;
}

// DTO principal para promoción como producto
export class PromocionProductoDto {
  @ApiProperty({ description: 'ID único de la promoción' })
  @IsString()
  id: string;

  @ApiProperty({ description: 'Tipo de producto (siempre PROMOCION)' })
  @IsEnum(TipoProducto)
  tipo: TipoProducto.PROMOCION;

  @ApiProperty({ description: 'Nombre de la promoción' })
  @IsString()
  denominacion: string;

  @ApiProperty({ description: 'Descripción de la promoción', required: false })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiProperty({ description: 'Precio promocional (precio final)' })
  @IsNumber()
  precio: number;

  @ApiProperty({ description: 'Precio original (sin descuento)' })
  @IsNumber()
  precioOriginal: number;

  @ApiProperty({
    description: 'URL de la imagen de la promoción',
    required: false,
  })
  @IsOptional()
  @IsString()
  urlImagen?: string;

  @ApiProperty({ description: 'Información del descuento aplicado' })
  @ValidateNested()
  @Type(() => DescuentoInfoDto)
  descuento: DescuentoInfoDto;

  @ApiProperty({ description: 'Información de disponibilidad de stock' })
  @ValidateNested()
  @Type(() => StockInfoDto)
  stock: StockInfoDto;

  @ApiProperty({ description: 'Detalles de los productos incluidos' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DetallePromocionProductoDto)
  detalles: DetallePromocionProductoDto[];

  @ApiProperty({ description: 'Información de vigencia de la promoción' })
  @ValidateNested()
  @Type(() => VigenciaPromocionDto)
  vigencia: VigenciaPromocionDto;

  @ApiProperty({ description: 'Información de la sucursal', required: false })
  @IsOptional()
  sucursal?: {
    id: string;
    nombre: string;
  };

  @ApiProperty({ description: 'Indica si la promoción está activa' })
  activa: boolean;

  @ApiProperty({ description: 'Tiempo estimado de preparación (en minutos)' })
  @IsNumber()
  tiempoEstimado: number;
}
