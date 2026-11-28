import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

interface InsumoItem {
  insumoId: string;
  cantidad: number;
}

type TransformValue = { value: unknown };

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
  @Transform(toNumberValue)
  tiempoEstimadoCocina: number;

  @ApiProperty({ description: 'Precio de venta' })
  @IsNumber()
  @Min(0)
  @Transform(toNumberValue)
  precioVenta: number;

  @ApiProperty({ description: 'Costo del artículo manufacturado' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(toNumberValue)
  costo?: number;

  @ApiProperty({ description: 'ID de la categoría' })
  @IsUUID()
  categoriaId: string;

  @ApiPropertyOptional({ description: 'ID de la sucursal' })
  @IsOptional()
  sucursalId?: string;

  @ApiProperty({
    description: 'Lista de insumos con sus cantidades',
    type: 'array',
  })
  @IsArray()
  @Transform(parseInsumosValue)
  insumos: InsumoItem[];
}
