import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, IsPositive } from 'class-validator';
import { Transform, Expose, Type } from 'class-transformer';

export class CreatePromocionDetalleDto {
  @ApiProperty({ 
    description: 'ID del artículo manufacturado',
    example: 'uuid-articulo-manufacturado'
  })
  @IsString()
  @IsNotEmpty()
  articuloManufacturadoId: string;

  @ApiProperty({ 
    description: 'Cantidad del artículo en la promoción',
    example: 2,
    minimum: 1
  })
  @IsNumber()
  @IsPositive()
  @Transform(({ value }) => {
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
export class SerializerPromocionDetalleDto {
  @ApiProperty({ description: 'ID del detalle de promoción' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Cantidad del artículo en la promoción' })
  @Expose()
  cantidad: number;

  @ApiProperty({ 
    description: 'Información del artículo manufacturado',
    type: ArticuloManufacturadoEnDetalleDto
  })
  @Expose()
  @Type(() => ArticuloManufacturadoEnDetalleDto)
  articuloManufacturado: ArticuloManufacturadoEnDetalleDto;
} 