import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';

export class SerializerFacturaDto {
  @ApiProperty({ description: 'Identificador único de la factura.' })
  @Expose()
  id: string;

  @ApiProperty({ description: 'Fecha de facturación.' })
  @Expose()
  fechaFacturacion: Date;

  @ApiProperty({ description: 'ID de pago de MercadoPago.', required: false })
  @Expose()
  mpPaymentId?: number;

  @ApiProperty({
    description: 'ID de orden del comerciante de MercadoPago.',
    required: false,
  })
  @Expose()
  mpMerchantOrderId?: number;

  @ApiProperty({
    description: 'ID de preferencia de MercadoPago.',
    required: false,
  })
  @Expose()
  mpPreferenceId?: string;

  @ApiProperty({ description: 'Tipo de pago de MercadoPago.', required: false })
  @Expose()
  mpPaymentType?: string;

  @ApiProperty({ description: 'Forma de pago.', enum: FormaPago })
  @Expose()
  formaPago: FormaPago;

  @ApiProperty({ description: 'Total de la venta.' })
  @Expose()
  totalVenta: number;

  @ApiProperty({
    description: 'Información del pedido asociado con sucursal.',
    example: {
      id: 'uuid-pedido',
      numero: 'Pedido-001',
      sucursal: {
        id: 'uuid-sucursal',
        nombre: 'Sucursal Principal',
        horarioApertura: '08:00:00',
        horarioCierre: '23:00:00',
      },
    },
  })
  @Expose()
  pedido: {
    id: string;
    numero: string;
    sucursal?: {
      id: string;
      nombre: string;
      horarioApertura: string;
      horarioCierre: string;
      domicilio?: {
        calle: string;
        numero: string;
        localidad: string;
        codigoPostal?: string;
      };
      empresa?: {
        nombre: string;
      };
    };
  };

  @ApiProperty({ description: 'Estado de la factura.' })
  @Expose()
  estado: string;

  @ApiProperty({ description: 'Fecha de creación de la factura.' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ description: 'Fecha de última actualización de la factura.' })
  @Expose()
  updatedAt: Date;
}
