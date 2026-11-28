import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class SerializerUnidadMedidaDto {
  @ApiProperty({ description: 'Identificador único de la unidad de medida.' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Denominación de la unidad de medida.' })
  @Expose()
  denominacion: string;

  @ApiProperty({ description: 'Abreviatura de la unidad de medida.' })
  @Expose()
  abreviatura: string;

  @ApiProperty({ description: 'Estado de la unidad de medida.' })
  @Expose()
  activa: boolean;

  @ApiPropertyOptional({
    description: 'Cantidad de artículos insumo asociados.',
  })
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
    description: 'Fecha de eliminación lógica (soft delete).',
    nullable: true,
  })
  @Expose()
  deletedAt?: Date | null;

  @ApiPropertyOptional({
    description: 'Indica si la unidad fue eliminada lógicamente.',
  })
  @Expose()
  eliminado?: boolean;
}
