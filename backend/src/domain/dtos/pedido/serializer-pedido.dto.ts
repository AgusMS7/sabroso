import { Expose, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoPedido } from 'src/domain/enums/estado-pedido.enum';
import { TipoEnvio } from 'src/domain/enums/tipo-envio.enum';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';

// DTO para el cliente dentro del pedido serializado
export class ClienteEnPedidoDto {
  @Expose()
  id: string;

  @Expose()
  nombre: string;
}

// DTO para un artículo manufacturado dentro del detalle del pedido serializado
export class ArticuloManufacturadoEnDetalleDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;

  @Expose()
  precioVenta: number;
}

// DTO para un artículo insumo dentro del detalle del pedido serializado
export class ArticuloInsumoEnDetalleDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;

  @Expose()
  precioVenta: number;
}

// DTO para promoción dentro del detalle del pedido serializado
export class PromocionEnDetallePedidoDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;

  @Expose()
  precioPromocional: number;
}

// DTO para un ítem del detalle del pedido, para ser usado dentro de SerializerPedidoDto
export class DetallePedidoItemDto {
  @Expose()
  id: string;

  @Expose()
  cantidad: number;

  @Expose()
  subtotal: number;

  @Expose()
  @Type(() => ArticuloManufacturadoEnDetalleDto)
  articuloManufacturado?: ArticuloManufacturadoEnDetalleDto;

  @Expose()
  @Type(() => ArticuloInsumoEnDetalleDto)
  articuloInsumo?: ArticuloInsumoEnDetalleDto;

  @Expose()
  @Type(() => PromocionEnDetallePedidoDto)
  promocion?: PromocionEnDetallePedidoDto;
}

export class SerializerPedidoDto {
  @Expose()
  @ApiProperty({ description: 'Identificador único del pedido.' })
  id: string;

  @Expose()
  @ApiProperty({ description: 'Fecha del pedido.' })
  fechaPedido: Date;

  @Expose()
  @ApiProperty({ description: 'Hora estimada de finalización del pedido.' })
  horaEstimadaFinalizacion: Date;

  @Expose()
  @ApiProperty({ description: 'Total de la venta.' })
  total: number;

  @Expose()
  @ApiProperty({ description: 'Total del costo.' })
  totalCosto: number;

  @Expose()
  @ApiProperty({ description: 'Estado del pedido.', enum: EstadoPedido })
  estado: EstadoPedido;

  @Expose()
  @ApiProperty({ description: 'Tipo de envío.', enum: TipoEnvio })
  tipoEnvio: TipoEnvio;

  @Expose()
  @ApiProperty({ description: 'Forma de pago.', enum: FormaPago })
  formaPago: FormaPago;

  @Expose()
  @ApiPropertyOptional({
    description: 'Información básica del domicilio de entrega, si existe.',
    example: { id: 'uuid-domicilio', calle: 'Calle Falsa 123' },
  })
  domicilioEntrega?: {
    id: string;
    calle: string;
  };

  @Expose()
  @ApiProperty({
    description: 'Información básica del cliente que realizó el pedido.',
    example: { id: 'uuid-cliente', nombre: 'Juan Pérez' },
  })
  @Type(() => ClienteEnPedidoDto)
  cliente: ClienteEnPedidoDto;

  @Expose()
  @ApiPropertyOptional({
    description: 'Detalles de los artículos del pedido.',
    type: () => [DetallePedidoItemDto],
  })
  @Type(() => DetallePedidoItemDto)
  detalles?: DetallePedidoItemDto[];

  @Expose()
  @ApiProperty({ description: 'Fecha de creación del pedido.' })
  createdAt: Date;

  @Expose()
  @ApiProperty({ description: 'Fecha de la última actualización del pedido.' })
  updatedAt: Date;
}
