import {
  IsArray,
  IsOptional,
  IsNumber,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateArticuloManufacturadoCompletoDto {
  @ApiProperty({
    description: 'Denominación del artículo manufacturado',
    required: false,
  })
  @IsString()
  @IsOptional()
  denominacion?: string;

  @ApiProperty({
    description: 'Descripción del artículo manufacturado',
    required: false,
  })
  @IsString()
  @IsOptional()
  descripcion?: string;

  @ApiProperty({
    description: 'Tiempo estimado de cocina en minutos',
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  tiempoEstimadoCocina?: number;

  @ApiProperty({ description: 'Precio de venta', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  precioVenta?: number;

  @ApiProperty({
    description: 'Costo del artículo manufacturado',
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  costo?: number;

  @ApiProperty({ description: 'ID de la categoría', required: false })
  @IsUUID()
  @IsOptional()
  categoriaId?: string;

  @ApiProperty({
    description:
      'Lista de insumos con sus cantidades. Si se proporciona, reemplazará completamente los insumos existentes',
    type: 'array',
    required: false,
  })
  @IsArray()
  @IsOptional()
  insumos?: {
    insumoId: string;
    cantidad: number;
  }[];
}
