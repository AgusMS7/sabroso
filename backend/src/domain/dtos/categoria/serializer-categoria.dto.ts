import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class SerializerCategoriaDto {
  @ApiProperty({ description: 'Identificador único de la categoría.' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Denominación de la categoría.' })
  @Expose()
  denominacion: string;

  @ApiPropertyOptional({ description: 'Descripción de la categoría.' })
  @Expose()
  descripcion?: string;

  @ApiPropertyOptional({ description: 'URL de la imagen de la categoría.' })
  @Expose()
  urlImagen?: string;

  @ApiProperty({ description: 'Fecha de creación de la categoría.' })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última actualización de la categoría.',
  })
  @Expose()
  updatedAt: Date;

  @ApiPropertyOptional({
    description: 'Cantidad de artículos manufacturados asociados',
  })
  @Expose()
  cantidadArticulosManufacturados?: number;

  @ApiPropertyOptional({ description: 'ID de la sucursal asociada' })
  @Expose()
  idSucursal?: string;

  @ApiPropertyOptional({ description: 'Datos de la sucursal asociada' })
  @Expose()
  sucursal?: {
    id: string;
    nombre: string;
  };

  @ApiPropertyOptional({
    description: 'Fecha de eliminación lógica (soft delete)',
  })
  @Expose()
  deletedAt?: Date | null;

  @ApiPropertyOptional({
    description: 'Indica si la categoría está eliminada lógicamente',
  })
  @Expose()
  eliminado?: boolean;
}
