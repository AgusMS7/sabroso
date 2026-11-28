import { ApiProperty } from '@nestjs/swagger';

export class SerializerDetalleFacturaDto {
  @ApiProperty({ description: 'Identificador único del detalle de factura.' })
  id: string;

  @ApiProperty({ description: 'Cantidad del detalle de factura.' })
  cantidad: number;

  @ApiProperty({ description: 'Subtotal del detalle de factura.' })
  subtotal: number;

  @ApiProperty({ description: 'Subtotal de costo del detalle de factura.' })
  subtotalCosto: number;

  @ApiProperty({
    description: 'Información básica de la factura asociada.',
    example: { id: 'uuid-factura', fechaFacturacion: '2023-06-15T12:30:45Z' },
  })
  factura: {
    id: string;
    fechaFacturacion: Date;
  };

  @ApiProperty({
    description: 'Información del artículo insumo (si aplica).',
    example: { id: 'uuid-articulo', denominacion: 'Bebida Cola 500ml' },
    required: false,
  })
  articuloInsumo?: {
    id: string;
    denominacion: string;
  };

  @ApiProperty({
    description: 'Información del artículo manufacturado (si aplica).',
    example: { id: 'uuid-articulo', denominacion: 'Pizza Napolitana' },
    required: false,
  })
  articuloManufacturado?: {
    id: string;
    denominacion: string;
  };

  @ApiProperty({ description: 'Fecha de creación del registro.' })
  createdAt: Date;

  @ApiProperty({
    description: 'Fecha de la última actualización del registro.',
  })
  updatedAt: Date;
}
