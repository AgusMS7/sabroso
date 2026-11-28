import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsNotEmpty,
  IsUUID,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateArticuloManufacturadoDto {
  @ApiProperty({ description: 'Denominación del artículo manufacturado.' })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value?.trim())
  denominacion: string;

  @ApiProperty({
    description: 'Descripción del artículo manufacturado.',
    maxLength: 1000,
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value?.trim())
  descripcion: string;

  @ApiProperty({
    description: 'Tiempo estimado en cocina (en minutos).',
    example: 30,
  })
  @IsNumber()
  @IsNotEmpty()
  @Min(0, { message: 'El tiempo estimado debe ser mayor o igual a 0' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  tiempoEstimadoCocina: number;

  @ApiPropertyOptional({
    description: 'Costo del artículo manufacturado.',
    type: Number,
    format: 'decimal',
    example: 12.5,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'El costo debe ser mayor o igual a 0' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  costo?: number;

  @ApiPropertyOptional({
    description: 'URL de la imagen del artículo manufacturado.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  urlImagen?: string;

  @ApiPropertyOptional({
    description: 'Precio de venta del artículo manufacturado.',
    type: Number,
    format: 'decimal',
    example: 25.0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'El precio de venta debe ser mayor o igual a 0' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  precioVenta?: number;

  @ApiProperty({
    description: 'ID de la categoría del artículo manufacturado.',
    example: 'uuid-categoria',
  })
  @IsNotEmpty({ message: 'La categoría es requerida' })
  @IsUUID('4', { message: 'El ID de la categoría debe ser un UUID válido' })
  @Transform(({ value }) => value?.trim())
  categoriaId: string;

  @ApiPropertyOptional({
    description: 'Lista de insumos con sus cantidades',
    type: 'array',
  })
  @IsOptional()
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
  insumos?: {
    insumoId: string;
    cantidad: number;
  }[];

  @ApiPropertyOptional({
    description: 'ID de la sucursal del artículo manufacturado',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de la sucursal debe ser un UUID válido' })
  @Transform(({ value }) => value?.trim())
  sucursalId?: string;
}

export class UpdateArticuloManufacturadoDto extends PartialType(
  CreateArticuloManufacturadoDto,
) {}
