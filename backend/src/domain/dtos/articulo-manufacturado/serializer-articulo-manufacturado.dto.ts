import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Expose, Type } from 'class-transformer';

export class CategoriaDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;
}

export class SerializerArticuloManufacturadoDto {
    @ApiProperty({ description: 'Identificador único del artículo manufacturado.' })
    @Expose()
    id: string;
  
    @ApiProperty({ description: 'Denominación del artículo manufacturado.' })
    @Expose()
    denominacion: string;
  
    @ApiProperty({ description: 'Descripción del artículo manufacturado.', maxLength: 1000 })
    @Expose()
    descripcion: string;
  
    @ApiProperty({ description: 'Tiempo estimado en cocina (en minutos).', example: 30 })
    @Expose()
    tiempoEstimadoCocina: number;
  
    @ApiPropertyOptional({ description: 'Costo del artículo manufacturado.', type: Number, format: 'decimal', example: 12.50 })
    @Expose()
    costo?: number;
  
    @ApiPropertyOptional({ description: 'URL de la imagen del artículo manufacturado.', maxLength: 500 })
    @Expose()
    urlImagen?: string;
  
    @ApiPropertyOptional({ description: 'Precio de venta del artículo manufacturado.', type: Number, format: 'decimal', example: 25.00 })
    @Expose()
    precioVenta?: number;

    @ApiProperty({ description: 'ID de la categoría del artículo manufacturado.' })
    @Expose()
    categoriaId: string;
  
    @ApiPropertyOptional({
      description: 'Información de la categoría del artículo manufacturado.',
      type: CategoriaDto
    })
    @Expose()
    @Type(() => CategoriaDto)
    categoria?: CategoriaDto;
  
    @ApiPropertyOptional({
      description: 'Detalles/insumos del artículo manufacturado',
      type: 'array',
      isArray: true,
    })
    @Expose()
    detalles: any[] = [];
  
    @ApiProperty({ description: 'Fecha de creación del registro.' })
    @Expose()
    createdAt: Date;
  
    @ApiProperty({ description: 'Fecha de la última actualización del registro.' })
    @Expose()
    updatedAt: Date;
  }