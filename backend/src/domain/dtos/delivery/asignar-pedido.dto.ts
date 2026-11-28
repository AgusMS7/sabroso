import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class AsignarPedidoDeliveryDto {
  @ApiProperty({
    description: 'ID del delivery al que se asignará el pedido',
    example: 'uuid-delivery-id',
  })
  @IsNotEmpty()
  @IsUUID()
  deliveryId: string;

  @ApiProperty({
    description: 'ID del pedido a asignar',
    example: 'uuid-pedido-id',
  })
  @IsNotEmpty()
  @IsUUID()
  pedidoId: string;
}
