import { ApiProperty, PartialType } from '@nestjs/swagger';
import {
  IsNumber,
  IsNotEmpty,
  IsString,
  IsUUID,
  IsOptional,
  Min,
  IsPositive,
} from 'class-validator';

export class CreateDetalleFacturaDto {
  @ApiProperty({ description: 'Cantidad del detalle de factura.', example: 2 })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  cantidad: number;

  @ApiProperty({
    description: 'Subtotal del detalle de factura.',
    example: 1000,
  })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  subtotal: number;

  @ApiProperty({
    description: 'Subtotal de costo del detalle de factura.',
    example: 500,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  subtotalCosto?: number;

  @ApiProperty({
    description: 'ID de la Factura a la que pertenece el detalle.',
    example: 'uuid-factura',
  })
  @IsString()
  @IsUUID('4')
  @IsNotEmpty()
  facturaId: string;

  @ApiProperty({
    description: 'ID del Artículo Insumo (opcional).',
    example: 'uuid-articulo-insumo',
    required: false,
  })
  @IsString()
  @IsUUID('4')
  @IsOptional()
  articuloInsumoId?: string;

  @ApiProperty({
    description: 'ID del Artículo Manufacturado (opcional).',
    example: 'uuid-articulo-manufacturado',
    required: false,
  })
  @IsString()
  @IsUUID('4')
  @IsOptional()
  articuloManufacturadoId?: string;
}

export class UpdateDetalleFacturaDto extends PartialType(
  CreateDetalleFacturaDto,
) {}
