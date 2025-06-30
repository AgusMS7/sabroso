import { ApiProperty } from '@nestjs/swagger';
import { EstadoDelivery } from '../../entities/delivery.entity';

export class DeliveryResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  nombre: string;

  @ApiProperty()
  apellido: string;

  @ApiProperty()
  telefono: string;

  @ApiProperty()
  dni: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ enum: EstadoDelivery })
  estado: EstadoDelivery;

  @ApiProperty({ required: false })
  vehiculo?: string;

  @ApiProperty({ required: false })
  patente?: string;

  @ApiProperty()
  fechaInicio: Date;

  @ApiProperty({ required: false })
  pedidoActualId?: string | null;

  @ApiProperty()
  usuario: {
    id: string;
    username: string;
    auth0Id: string;
  };

  @ApiProperty()
  fechaAlta: Date;

  @ApiProperty()
  fechaModificacion: Date;
} 