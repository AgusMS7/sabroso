import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { CreateDeliveryDto } from './create-delivery.dto';
import { EstadoDelivery } from '../../entities/delivery.entity';

export class UpdateDeliveryDto extends PartialType(CreateDeliveryDto) {
  @ApiProperty({
    description: 'Estado del delivery',
    enum: EstadoDelivery,
    example: EstadoDelivery.DISPONIBLE,
    required: false,
  })
  @IsOptional()
  @IsEnum(EstadoDelivery)
  estado?: EstadoDelivery;

  @ApiProperty({
    description: 'ID del pedido actual asignado',
    example: 'uuid-string',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  pedidoActualId?: string;
}
