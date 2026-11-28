import { ApiProperty, PartialType } from '@nestjs/swagger';
import {
  IsNumber,
  IsNotEmpty,
  IsString,
  IsPositive,
  IsUUID,
} from 'class-validator';

export class CreateDetalleArticuloManufacturadoDto {
  @ApiProperty({
    description: 'Cantidad del ingrediente para el artículo manufacturado',
    example: 5,
  })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  cantidad: number;

  @ApiProperty({
    description: 'ID del Artículo Insumo (ingrediente)',
    example: 'uuid-articulo-insumo',
  })
  @IsString()
  @IsUUID('4')
  @IsNotEmpty()
  articuloInsumoId: string;

  @ApiProperty({
    description: 'ID del Artículo Manufacturado (producto final)',
    example: 'uuid-articulo-manufacturado',
  })
  @IsString()
  @IsUUID('4')
  @IsNotEmpty()
  articuloManufacturadoId: string;
}

export class UpdateDetalleArticuloManufacturadoDto extends PartialType(
  CreateDetalleArticuloManufacturadoDto,
) {}
