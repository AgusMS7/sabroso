import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateArticuloManufacturadoCompletoDto {
  @ApiProperty({ description: 'Denominación del artículo manufacturado' })
  @IsString()
  @IsNotEmpty()
  denominacion: string;

  @ApiProperty({ description: 'Descripción del artículo manufacturado' })
  @IsString()
  @IsOptional()
  descripcion?: string;
  @ApiProperty({ description: 'Tiempo estimado de cocina en minutos' })
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  tiempoEstimadoCocina: number;

  @ApiProperty({ description: 'Precio de venta' })
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  precioVenta: number;

  @ApiProperty({ description: 'Costo del artículo manufacturado' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  costo?: number;

  @ApiProperty({ description: 'ID de la categoría' })
  @IsUUID()
  categoriaId: string;
  @ApiProperty({
    description: 'Lista de insumos con sus cantidades',
    type: 'array',
  })
  @IsArray()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return [];
      }
    }
    return value;
  })
  insumos: {
    insumoId: string;
    cantidad: number;
  }[];
}
