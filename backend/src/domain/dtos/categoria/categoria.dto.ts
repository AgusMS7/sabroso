import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  IsUUID,
} from 'class-validator';

export class CreateCategoriaDto {
  @ApiProperty({
    description: 'Denominación de la categoría',
    maxLength: 255,
    example: 'Bebidas',
  })
  @IsString({ message: 'La denominación debe ser texto' })
  @IsNotEmpty({ message: 'La denominación es requerida' })
  @MaxLength(255, {
    message: 'La denominación no puede exceder 255 caracteres',
  })
  denominacion: string;

  @ApiPropertyOptional({
    description: 'Descripción de la categoría',
    maxLength: 500,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500, { message: 'La descripción no puede exceder 500 caracteres' })
  descripcion?: string;

  @ApiPropertyOptional({ description: 'URL de la imagen de la categoría' })
  @IsString()
  @IsOptional()
  urlImagen?: string;

  @ApiPropertyOptional({ description: 'ID de la sucursal asociada' })
  @IsUUID('4', { message: 'El ID de sucursal debe ser un UUID válido' })
  @IsOptional()
  idSucursal?: string;
}

export class UpdateCategoriaDto extends PartialType(CreateCategoriaDto) {}
