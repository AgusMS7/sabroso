import { ApiProperty, PartialType } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsEnum,
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { EstadoPedido } from 'src/domain/enums/estado-pedido.enum';
import { TipoEnvio } from 'src/domain/enums/tipo-envio.enum';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';
import { CreateDetallePedidoDto } from '../detalle-pedido/detalle-pedido.dto';
import { Type } from 'class-transformer';

export class CreatePedidoDto {
  @ApiProperty({
    description: 'Fecha del pedido.',
    example: '2025-05-03T12:00:00Z',
  })
  @IsDateString()
  @IsNotEmpty()
  fechaPedido: Date;

  @ApiProperty({
    description: 'Hora estimada de finalización del pedido.',
    example: '2025-05-03T13:30:00Z',
  })
  @IsDateString()
  @IsNotEmpty()
  horaEstimadaFinalizacion: Date;

  @ApiProperty({ description: 'Total de la venta.', example: 250.75 })
  @IsNumber()
  @IsNotEmpty()
  total: number;

  @ApiProperty({
    description: 'Detalles del pedido',
    type: [CreateDetallePedidoDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDetallePedidoDto)
  detalles: CreateDetallePedidoDto[];

  @ApiProperty({ description: 'Total del costo.', example: 200.5 })
  @IsNumber()
  @IsNotEmpty()
  totalCosto: number;

  @ApiProperty({ description: 'Estado del pedido.', enum: EstadoPedido })
  @IsEnum(EstadoPedido)
  @IsNotEmpty()
  estado: EstadoPedido;

  @ApiProperty({ description: 'Tipo de envío.', enum: TipoEnvio })
  @IsEnum(TipoEnvio)
  @IsNotEmpty()
  tipoEnvio: TipoEnvio;

  @ApiProperty({ description: 'Forma de pago.', enum: FormaPago })
  @IsEnum(FormaPago)
  @IsNotEmpty()
  formaPago: FormaPago;

  @ApiProperty({
    description: 'ID del domicilio de entrega (opcional).',
    example: 'uuid-domicilio',
  })
  @IsOptional()
  @IsString()
  domicilioEntregaId?: string;

  @ApiProperty({
    description: 'ID del cliente que realiza el pedido.',
    example: 'uuid-cliente',
  })
  @IsString()
  @IsNotEmpty()
  clienteId: string;

  @ApiProperty({ description: 'Observaciones del pedido', required: false })
  @IsOptional()
  @IsString()
  observaciones?: string;

  @ApiProperty({ description: 'Código de promoción', required: false })
  @IsOptional()
  @IsString()
  codigoPromocion?: string;
}

export class UpdatePedidoDto extends PartialType(CreatePedidoDto) {}
