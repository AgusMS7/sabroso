import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

export class RubroPadreDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;
}

export class SubRubroDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;
}

export class SerializerRubroArticuloDto {
  @ApiProperty({ description: 'Identificador único del rubro artículo.' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Denominación del rubro artículo.' })
  @Expose()
  denominacion: string;

  @ApiProperty({ description: 'Estado del rubro.' })
  @Expose()
  activo: boolean;

  @ApiPropertyOptional({
    description: 'Información básica del rubro padre, si existe.',
  })
  @Expose()
  @Type(() => RubroPadreDto)
  rubroPadre?: RubroPadreDto;

  @ApiPropertyOptional({
    description: 'Listado de subrubros asociados.',
  })
  @Expose()
  @Type(() => SubRubroDto)
  subRubros?: SubRubroDto[];

  @ApiPropertyOptional({ description: 'Cantidad de artículos asociados.' })
  @Expose()
  cantidadArticulos?: number;

  @ApiProperty({ description: 'Fecha de creación del registro.' })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última actualización del registro.',
  })
  @Expose()
  updatedAt: Date;

  @ApiPropertyOptional({
    description: 'Fecha de eliminación lógica (soft delete)',
  })
  @Expose()
  deletedAt?: Date | null;

  @ApiPropertyOptional({
    description: 'Indica si el rubro está eliminado lógicamente',
  })
  @Expose()
  eliminado?: boolean;
}
