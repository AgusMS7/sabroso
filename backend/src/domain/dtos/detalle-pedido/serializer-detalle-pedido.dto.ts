import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SerializerDetallePedidoDto {
  @ApiProperty({ description: 'Identificador único del detalle del pedido.' })
  id: string;

  @ApiProperty({ description: 'Cantidad del detalle del pedido.' })
  cantidad: number;

  @ApiProperty({ description: 'Subtotal del detalle del pedido.' })
  subtotal: number;

  @ApiProperty({ description: 'Subtotal de costo del detalle del pedido.' })
  subtotalCosto: number;

  @ApiPropertyOptional({
    description: 'Información básica del Artículo Insumo asociado.',
    example: {
      id: 'uuid-articulo-insumo',
      denominacion: 'Artículo Insumo Ejemplo',
    },
  })
  articuloInsumo?: {
    id: string;
    denominacion: string;
  };

  @ApiPropertyOptional({
    description: 'Información básica del Artículo Manufacturado asociado.',
    example: {
      id: 'uuid-articulo-manufacturado',
      denominacion: 'Artículo Manufacturado Ejemplo',
    },
  })
  articuloManufacturado?: {
    id: string;
    denominacion: string;
  };

  @ApiProperty({
    description: 'Información básica del Pedido asociado.',
    example: { id: 'uuid-pedido', numero: 'N-001' },
  })
  pedido: {
    id: string;
    numero: string;
  };

  @ApiProperty({ description: 'Fecha de creación del detalle del pedido.' })
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de última actualización del detalle del pedido.',
  })
  updatedAt: Date;
}
