import { ApiProperty, PartialType } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsNumber,
  IsString,
  IsNotEmpty,
  IsEnum,
} from 'class-validator';
import { FormaPago } from 'src/domain/enums/forma-pago.enum';

export class CreateFacturaDto {
  @ApiProperty({
    description: 'Fecha de facturación.',
    example: '2025-05-03T12:00:00Z',
  })
  @IsDateString()
  @IsNotEmpty()
  fechaFacturacion: Date;

  @ApiProperty({
    description: 'ID de pago de MercadoPago.',
    example: 123456789,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  mpPaymentId?: number;

  @ApiProperty({
    description: 'ID de orden del comerciante de MercadoPago.',
    example: 987654321,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  mpMerchantOrderId?: number;

  @ApiProperty({
    description: 'ID de preferencia de MercadoPago.',
    required: false,
  })
  @IsOptional()
  @IsString()
  mpPreferenceId?: string;

  @ApiProperty({ description: 'Tipo de pago de MercadoPago.', required: false })
  @IsOptional()
  @IsString()
  mpPaymentType?: string;

  @ApiProperty({ description: 'Forma de pago.', enum: FormaPago })
  @IsEnum(FormaPago)
  @IsNotEmpty()
  formaPago: FormaPago;

  @ApiProperty({ description: 'Total de la venta.', example: 1500.5 })
  @IsNumber()
  @IsNotEmpty()
  totalVenta: number;

  @ApiProperty({
    description: 'ID del pedido asociado.',
    example: 'uuid-pedido',
  })
  @IsString()
  @IsNotEmpty()
  pedidoId: string;

  @ApiProperty({ description: 'Estado de la factura.', example: 'activa' })
  @IsString()
  @IsNotEmpty()
  estado: string;
}

export class UpdateFacturaDto extends PartialType(CreateFacturaDto) {}
