import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  ValidateIf,
} from 'class-validator';
import { Transform, Expose, Type } from 'class-transformer';

export class CreatePromocionDetalleDto {
  @ApiPropertyOptional({
    description:
      'ID del artículo manufacturado (mutuamente excluyente con articuloInsumoId)',
    example: 'uuid-articulo-manufacturado',
  })
  @ValidateIf((o: CreatePromocionDetalleDto) => !o.articuloInsumoId)
  @IsString()
  @IsNotEmpty()
  articuloManufacturadoId?: string;

  @ApiPropertyOptional({
    description:
      'ID del artículo insumo vendible (mutuamente excluyente con articuloManufacturadoId)',
    example: 'uuid-articulo-insumo',
  })
  @ValidateIf((o: CreatePromocionDetalleDto) => !o.articuloManufacturadoId)
  @IsString()
  @IsNotEmpty()
  articuloInsumoId?: string;

  @ApiProperty({
    description: 'Cantidad del artículo en la promoción',
    example: 2,
    minimum: 1,
  })
  @IsNumber()
  @IsPositive()
  @Transform(({ value }: { value: unknown }): unknown => {
    if (typeof value === 'string') {
      return parseInt(value, 10);
    }
    return value;
  })
  cantidad: number;
}

// DTO para artículo manufacturado anidado
export class ArticuloManufacturadoEnDetalleDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;

  @Expose()
  precioVenta: number;

  @Expose()
  urlImagen?: string;
}

// DTO para serialización
export class ArticuloInsumoEnDetalleDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;

  @Expose()
  precioVenta?: number;
}

export class SerializerPromocionDetalleDto {
  @ApiProperty({ description: 'ID del detalle de promoción' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Cantidad del artículo en la promoción' })
  @Expose()
  cantidad: number;

  @ApiPropertyOptional({
    description: 'Información del artículo manufacturado',
    type: ArticuloManufacturadoEnDetalleDto,
  })
  @Expose()
  @Type(() => ArticuloManufacturadoEnDetalleDto)
  articuloManufacturado?: ArticuloManufacturadoEnDetalleDto;

  @ApiPropertyOptional({
    description: 'Información del artículo insumo vendible',
    type: ArticuloInsumoEnDetalleDto,
  })
  @Expose()
  @Type(() => ArticuloInsumoEnDetalleDto)
  articuloInsumo?: ArticuloInsumoEnDetalleDto;
}
