import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsBoolean,
  IsUUID,
  IsNotEmpty,
  IsOptional,
  ValidateIf,
} from 'class-validator';

export class CreateRubroArticuloDto {
  @ApiProperty({ description: 'Denominación del rubro artículo.' })
  @IsString()
  @IsNotEmpty()
  denominacion: string;

  @ApiPropertyOptional({
    description: 'Estado del rubro artículo (activo/inactivo).',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional({
    description: 'ID del rubro padre, si es un subrubro.',
    example: 'uuid-rubro-padre',
  })
  @IsOptional()
  @ValidateIf(
    (o: { rubroPadreId?: string | null }) =>
      o.rubroPadreId !== null && o.rubroPadreId !== undefined,
  )
  @IsUUID('4', { message: 'El ID del rubro padre debe ser un UUID válido' })
  rubroPadreId?: string | null;

  @ApiPropertyOptional({
    description: 'ID de la sucursal a la que pertenece el rubro.',
    example: 'uuid-sucursal',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de sucursal debe ser un UUID válido' })
  idSucursal?: string;
}

export class UpdateRubroArticuloDto extends PartialType(
  CreateRubroArticuloDto,
) {}
