import { ApiProperty } from '@nestjs/swagger';

export class PreferenceMPDto {
  @ApiProperty({
    description: 'Código de estado HTTP de la respuesta de MercadoPago',
    example: 201,
  })
  statusCode: number;

  @ApiProperty({
    description: 'ID de preferencia generado por MercadoPago',
    example: '1234567890-abcd-efgh-ijkl-1234567890',
  })
  id: string;

  @ApiProperty({
    description: 'URL de inicio de checkout de MercadoPago',
    example:
      'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=1234567890-abcd-efgh-ijkl-1234567890',
  })
  init_point?: string;

  @ApiProperty({
    description: 'URL de inicio de checkout para sandbox',
    example:
      'https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=1234567890-abcd-efgh-ijkl-1234567890',
  })
  sandbox_init_point?: string;
}

export class CreatePreferenceRequestDto {
  @ApiProperty({
    description:
      'ID del pedido (opcional, se generará automáticamente si no se proporciona)',
    required: false,
  })
  id?: number;

  @ApiProperty({
    description: 'Monto total del pedido',
    example: 2500.5,
  })
  montoTotal: number;
}
