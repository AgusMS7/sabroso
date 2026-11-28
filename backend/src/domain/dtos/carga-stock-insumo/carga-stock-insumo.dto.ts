import { IsNotEmpty, IsNumber, Min, IsUUID, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateCargaStockInsumoDto {
  @ApiProperty({
    description: 'Cantidad de stock a cargar',
    example: 50,
  })
  @IsNotEmpty({ message: 'La cantidad es requerida' })
  @IsNumber({}, { message: 'La cantidad debe ser un número' })
  @Min(0.01, { message: 'La cantidad debe ser mayor a cero' })
  cantidad: number;

  @ApiProperty({
    description: 'Precio de compra al momento de la carga',
    example: 275.0,
  })
  @IsNotEmpty({ message: 'El precio de compra es requerido' })
  @IsNumber({}, { message: 'El precio de compra debe ser un número' })
  @Min(0, { message: 'El precio de compra no puede ser negativo' })
  precioCompraMomento: number;

  @ApiProperty({
    description: 'ID del artículo insumo al que se carga stock',
    example: 'uuid-articulo-insumo',
  })
  @IsNotEmpty({ message: 'El artículo insumo es requerido' })
  @IsUUID('4', {
    message: 'El ID del artículo insumo debe ser un UUID válido',
  })
  articuloInsumoId: string;

  @ApiPropertyOptional({
    description: 'ID de la sucursal a la que pertenece la carga de stock',
    example: 'uuid-sucursal',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de sucursal debe ser un UUID válido' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  idSucursal?: string;
}

export class UpdateCargaStockInsumoDto extends PartialType(
  CreateCargaStockInsumoDto,
) {}
