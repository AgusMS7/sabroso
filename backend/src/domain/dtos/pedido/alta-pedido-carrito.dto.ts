import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TipoEnvio } from 'src/domain/enums/tipo-envio.enum';
import { CarritoUnificadoDto } from './carrito-unificado-clean.dto';

// Simplificamos el DTO de factura para evitar dependencias circulares
export class FacturaDataDto {
  @ApiProperty({ description: 'Forma de pago' })
  @IsString()
  @IsNotEmpty()
  formaPago: string;

  @ApiPropertyOptional({ description: 'Datos adicionales de facturación' })
  @IsOptional()
  datosAdicionales?: any;
}

/**
 * DTO para crear pedido desde carrito unificado
 */
export class AltaPedidoDesdeCarritoDto {
  @ApiProperty({
    description: 'ID de Auth0 del cliente',
    example: 'auth0|usuario123',
  })
  @IsString()
  @IsNotEmpty()
  auth0Id: string;

  @ApiProperty({ description: 'Tipo de envío', enum: TipoEnvio })
  @IsEnum(TipoEnvio)
  @IsNotEmpty()
  tipoEnvio: TipoEnvio;

  @ApiPropertyOptional({
    description: 'ID del domicilio de entrega (requerido para delivery)',
    example: 'uuid-domicilio',
  })
  @IsOptional()
  @IsString()
  idDomicilioEntrega?: string;

  @ApiProperty({
    description: 'Tiempo estimado de finalización en minutos',
    example: 30,
  })
  @IsNumber()
  @IsNotEmpty()
  tiempoEstimadoFinalizacion: number;

  @ApiProperty({ description: 'Datos de facturación', type: FacturaDataDto })
  @ValidateNested()
  @Type(() => FacturaDataDto)
  @IsNotEmpty()
  factura: FacturaDataDto;

  @ApiProperty({
    description: 'Carrito con todos los productos',
    type: CarritoUnificadoDto,
  })
  @ValidateNested()
  @Type(() => CarritoUnificadoDto)
  @IsNotEmpty()
  carrito: CarritoUnificadoDto;
}
