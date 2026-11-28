import {
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsString,
  Min,
  IsUUID,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { FullBaseDto } from 'src/common/dtos/base-full.dto';
import { Transform } from 'class-transformer';

export class CreateArticuloInsumoDto extends FullBaseDto {
  @ApiProperty({ description: 'Nombre del insumo', example: 'Harina 000' })
  @IsNotEmpty({ message: 'La denominación es requerida' })
  @IsString({ message: 'La denominación debe ser un texto' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  denominacion: string;

  @ApiPropertyOptional({ description: 'URL de la imagen del insumo' })
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  urlImagen?: string;

  @ApiProperty({ description: 'Precio de compra del insumo', example: 250.5 })
  @IsNotEmpty({ message: 'El precio de compra es requerido' })
  @IsNumber({}, { message: 'El precio de compra debe ser un número' })
  @Min(0, { message: 'El precio de compra no puede ser negativo' })
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  precioCompra: number;

  @ApiProperty({ description: 'Stock actual del insumo', example: 100 })
  @IsNotEmpty({ message: 'El stock actual es requerido' })
  @IsNumber({}, { message: 'El stock actual debe ser un número' })
  @Min(0, { message: 'El stock actual no puede ser negativo' })
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  stockActual: number;

  @ApiProperty({ description: 'Stock mínimo del insumo', example: 20 })
  @IsNotEmpty({ message: 'El stock mínimo es requerido' })
  @IsNumber({}, { message: 'El stock mínimo debe ser un número' })
  @Min(0, { message: 'El stock mínimo no puede ser negativo' })
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  stockMinimo: number;

  @ApiPropertyOptional({ description: 'Stock máximo del insumo', example: 500 })
  @IsOptional()
  @IsNumber({}, { message: 'El stock máximo debe ser un número' })
  @Min(0, { message: 'El stock máximo no puede ser negativo' })
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  stockMaximo?: number;

  @ApiPropertyOptional({
    description: 'Indica si es para elaborar',
    example: true,
    default: false,
  })
  @IsOptional()
  @IsBoolean({ message: 'El campo esParaElaborar debe ser un booleano' })
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      return value === 'true';
    }
    return value;
  })
  esParaElaborar?: boolean;

  @ApiPropertyOptional({
    description:
      'Precio de venta para insumos vendibles (cuando esParaElaborar = false)',
    example: 15.5,
  })
  @IsOptional()
  @IsNumber({}, { message: 'El precio de venta debe ser un número' })
  @Min(0, { message: 'El precio de venta no puede ser negativo' })
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  precioVenta?: number;

  @ApiProperty({
    description: 'ID de la unidad de medida',
    example: 'uuid-unidad-medida',
  })
  @IsNotEmpty({ message: 'La unidad de medida es requerida' })
  @IsUUID('4', {
    message: 'El ID de la unidad de medida debe ser un UUID válido',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  unidadMedidaId: string;

  @ApiProperty({
    description: 'ID del rubro del artículo insumo',
    example: 'uuid-rubro-articulo',
  })
  @IsNotEmpty({ message: 'El rubro es requerido' })
  @IsUUID('4', { message: 'El ID del rubro debe ser un UUID válido' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  rubroArticuloId: string;

  @ApiPropertyOptional({
    description: 'ID de la sucursal a la que pertenece el insumo',
    example: 'uuid-sucursal',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de sucursal debe ser un UUID válido' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  idSucursal?: string;
}

export class UpdateArticuloInsumoDto extends PartialType(
  CreateArticuloInsumoDto,
) {}
