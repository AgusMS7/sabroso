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

interface InsumoItem {
  insumoId: string;
  cantidad: number;
}

type TransformValue = { value: unknown };

function trimValue({ value }: TransformValue): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function toNumberValue({ value }: TransformValue): unknown {
  if (typeof value === 'string') {
    return parseFloat(value);
  }
  return value;
}

function parseInsumosValue({ value }: TransformValue): unknown {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as InsumoItem[];
    } catch {
      return [];
    }
  }
  return value;
}

export class CreateArticuloManufacturadoDto {
  @ApiProperty({ description: 'Denominación del artículo manufacturado.' })
  @IsString()
  @IsNotEmpty()
  @Transform(trimValue)
  denominacion: string;

  @ApiProperty({
    description: 'Descripción del artículo manufacturado.',
    maxLength: 1000,
  })
  @IsString()
  @IsNotEmpty()
  @Transform(trimValue)
  descripcion: string;

  @ApiProperty({
    description: 'Tiempo estimado en cocina (en minutos).',
    example: 30,
  })
  @IsNumber()
  @IsNotEmpty()
  @Min(0, { message: 'El tiempo estimado debe ser mayor o igual a 0' })
  @Transform(toNumberValue)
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
  @Transform(toNumberValue)
  costo?: number;

  @ApiPropertyOptional({
    description: 'URL de la imagen del artículo manufacturado.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @Transform(trimValue)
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
  @Transform(toNumberValue)
  precioVenta?: number;

  @ApiProperty({
    description: 'ID de la categoría del artículo manufacturado.',
    example: 'uuid-categoria',
  })
  @IsNotEmpty({ message: 'La categoría es requerida' })
  @IsUUID('4', { message: 'El ID de la categoría debe ser un UUID válido' })
  @Transform(trimValue)
  categoriaId: string;

  @ApiPropertyOptional({
    description: 'Lista de insumos con sus cantidades',
    type: 'array',
  })
  @IsOptional()
  @Transform(parseInsumosValue)
  insumos?: InsumoItem[];

  @ApiPropertyOptional({
    description: 'ID de la sucursal del artículo manufacturado',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de la sucursal debe ser un UUID válido' })
  @Transform(trimValue)
  sucursalId?: string;
}

export class UpdateArticuloManufacturadoDto extends PartialType(
  CreateArticuloManufacturadoDto,
) {}
