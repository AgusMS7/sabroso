import { ApiProperty } from '@nestjs/swagger';
import { EstadoPedido } from 'src/domain/enums/estado-pedido.enum';
import { TipoEnvio } from 'src/domain/enums/tipo-envio.enum';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';
import { DetallePedidoSimpleDto } from '../detalle-pedido/detalle-pedido.dto';

export class PedidoCompletoDto {
  @ApiProperty({ description: 'ID del pedido' })
  id: string;

  @ApiProperty({ description: 'Estado actual del pedido', enum: EstadoPedido })
  estado: EstadoPedido;

  @ApiProperty({ description: 'Total del pedido' })
  total: number;

  @ApiProperty({ description: 'Fecha del pedido' })
  fechaPedido: Date;

  @ApiProperty({ description: 'Hora estimada de finalización' })
  horaEstimadaFinalizacion: Date;

  @ApiProperty({ description: 'Tipo de envío', enum: TipoEnvio })
  tipoEnvio: TipoEnvio;

  @ApiProperty({ description: 'Forma de pago', enum: FormaPago })
  formaPago: FormaPago;

  @ApiProperty({ description: 'Datos del cliente' })
  cliente: {
    id: string;
    nombre: string;
    apellido: string;
    email: string;
    telefono: string;
  };

  @ApiProperty({ description: 'Domicilio de entrega', required: false })
  domicilioEntrega?: {
    id: string;
    calle: string;
    numero: number;
    localidad: string;
    codigoPostal: string;
    numeroDpto?: number;
    pisoDpto?: number;
    direccionCompleta?: string; // Dirección formateada para mostrar
  };

  @ApiProperty({
    description: 'Detalles del pedido',
    type: [DetallePedidoSimpleDto],
  })
  detalles: DetallePedidoSimpleDto[];

  @ApiProperty({
    description: 'Información de la sucursal del pedido',
    required: false,
  })
  sucursal?: {
    id: string;
    nombre: string;
    horarioApertura: string;
    horarioCierre: string;
  };
}
