import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Transform, TransformFnParams, Type } from 'class-transformer';
import { TipoPromocion } from 'src/domain/enums/tipo-promocion.enum';
import { CreatePromocionDetalleDto } from './promocion-detalle.dto';

export class CreatePromocionDto {
  @ApiProperty({ description: 'Denominación de la promoción.', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: TransformFnParams): string | undefined =>
    (value as string | undefined)?.trim(),
  )
  denominacion: string;

  @ApiProperty({
    description: 'Fecha desde de la promoción (YYYY-MM-DD).',
    example: '2025-05-03',
  })
  @IsDateString()
  @IsNotEmpty()
  fechaDesde: string;

  @ApiProperty({
    description: 'Fecha hasta de la promoción (YYYY-MM-DD).',
    example: '2025-05-10',
  })
  @IsDateString()
  @IsNotEmpty()
  fechaHasta: string;

  @ApiProperty({
    description: 'Hora desde de la promoción (HH:mm:ss).',
    example: '10:00:00',
  })
  @IsString()
  @IsNotEmpty()
  horaDesde: string;

  @ApiProperty({
    description: 'Hora hasta de la promoción (HH:mm:ss).',
    example: '18:00:00',
  })
  @IsString()
  @IsNotEmpty()
  horaHasta: string;

  @ApiPropertyOptional({ description: 'Descripción de la promoción.' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({
    description: 'Precio promocional.',
    type: Number,
    format: 'double',
    example: 99.99,
  })
  @IsOptional()
  @IsNumber()
  @Transform(({ value }: TransformFnParams): number | undefined => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value as number | undefined;
  })
  precioPromocional?: number;

  @ApiPropertyOptional({ description: 'URL de la imagen de la promoción' })
  @IsOptional()
  @IsString()
  @Transform(({ value }: TransformFnParams): string | undefined =>
    (value as string | undefined)?.trim(),
  )
  urlImagen?: string;

  @ApiProperty({ description: 'Tipo de promoción.', enum: TipoPromocion })
  @IsEnum(TipoPromocion)
  @IsNotEmpty()
  tipoPromocion: TipoPromocion;

  @ApiPropertyOptional({
    description: 'ID de la sucursal asociada (opcional).',
    example: 'uuid-sucursal',
  })
  @IsOptional()
  @IsString()
  sucursalId?: string;

  @ApiPropertyOptional({
    description:
      'Detalles de los artículos manufacturados asociados a la promoción (incluye cantidades)',
    type: [CreatePromocionDetalleDto],
    example: [
      { articuloManufacturadoId: 'uuid-articulo-1', cantidad: 2 },
      { articuloManufacturadoId: 'uuid-articulo-2', cantidad: 1 },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePromocionDetalleDto)
  @Transform(({ value }: TransformFnParams): CreatePromocionDetalleDto[] => {
    console.log(
      '🔍 Transform detalles - valor recibido:',
      value,
      'tipo:',
      typeof value,
    );

    // Si es null/undefined, devolver array vacío
    if (value === null || value === undefined || value === '') {
      console.log('✅ Transform detalles - devolviendo array vacío');
      return [];
    }

    // Si es un string, intentar parsearlo como JSON
    if (typeof value === 'string') {
      const trimmedValue = value.trim();

      if (trimmedValue === '') {
        console.log(
          '✅ Transform detalles - string vacío, devolviendo array vacío',
        );
        return [];
      }

      try {
        const parsed: unknown = JSON.parse(trimmedValue);
        if (Array.isArray(parsed)) {
          console.log(
            '✅ Transform detalles - JSON parseado exitosamente:',
            parsed,
          );
          return parsed as CreatePromocionDetalleDto[];
        } else {
          console.log(
            '⚠️ Transform detalles - JSON parseado no es array, convirtiendo a array:',
            [parsed],
          );
          return [parsed as CreatePromocionDetalleDto];
        }
      } catch (error) {
        console.log('⚠️ Transform detalles - error parseando JSON:', error);
        return [];
      }
    }

    // Si ya es array, devolverlo tal como está
    if (Array.isArray(value)) {
      console.log('✅ Transform detalles - ya es array:', value);
      return value as CreatePromocionDetalleDto[];
    }

    // Para cualquier otro tipo, devolver array vacío
    console.log(
      '⚠️ Transform detalles - tipo desconocido, devolviendo array vacío',
    );
    return [];
  })
  detalles?: CreatePromocionDetalleDto[];

  // Mantener articulosIds para retrocompatibilidad (será ignorado si detalles está presente)
  @ApiPropertyOptional({
    description:
      'DEPRECADO: Use detalles en su lugar. IDs de los artículos manufacturados (sin cantidad)',
    type: [String],
    example: ['uuid-articulo-1', 'uuid-articulo-2'],
    deprecated: true,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  articulosIds?: string[];
}

export class UpdatePromocionDto extends PartialType(CreatePromocionDto) {}
