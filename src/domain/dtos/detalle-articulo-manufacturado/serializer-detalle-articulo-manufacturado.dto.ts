import { ApiProperty } from '@nestjs/swagger';

export class SerializerDetalleArticuloManufacturadoDto {
  @ApiProperty({ description: 'Identificador único del detalle.' })
  id: string;

  @ApiProperty({
    description:
      'Cantidad del ingrediente necesaria para el artículo manufacturado.',
  })
  cantidad: number;

  @ApiProperty({
    description: 'Información del Artículo Insumo (ingrediente) asociado.',
    example: {
      id: 'uuid-articulo-insumo',
      denominacion: 'Harina 000',
      precioCompra: 1200.5,
    },
  })
  articuloInsumo: {
    id: string;
    denominacion: string;
    precioCompra?: number;
    unidadMedida?: {
      id: string;
      denominacion: string;
      abreviatura: string;
    };
  };

  @ApiProperty({
    description:
      'Información del Artículo Manufacturado (producto final) asociado.',
    example: {
      id: 'uuid-articulo-manufacturado',
      denominacion: 'Pizza Napolitana',
    },
  })
  articuloManufacturado: {
    id: string;
    denominacion: string;
  };

  @ApiProperty({ description: 'Fecha de creación del registro.' })
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última actualización del registro.',
    required: false,
  })
  updatedAt?: Date;
}
