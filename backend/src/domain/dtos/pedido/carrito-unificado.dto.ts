import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  Min,
  IsPositive,
  IsEnum,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TipoEnvio } from '../../enums/tipo-envio.enum';
import { AltaPedidoFacturaDto } from '../../../modules/factura/factura.service';

/**
 * Enum para identificar el tipo de ítem en el carrito
 */
export enum TipoItemCarrito {
  ARTICULO_MANUFACTURADO = 'ARTICULO_MANUFACTURADO',
  ARTICULO_INSUMO = 'ARTICULO_INSUMO',
  PROMOCION = 'PROMOCION',
}

/**
 * DTO para un ítem individual del carrito
 * Puede ser un artículo manufacturado, insumo o promoción
 */
export class ItemCarritoDto {
  @ApiProperty({
    description: 'Tipo de ítem en el carrito',
    enum: TipoItemCarrito,
    example: TipoItemCarrito.ARTICULO_MANUFACTURADO,
  })
  @IsEnum(TipoItemCarrito)
  @IsNotEmpty()
  tipo: TipoItemCarrito;

  @ApiProperty({
    description: 'ID del producto (manufacturado, insumo o promoción)',
    example: 'uuid-del-producto',
  })
  @IsString()
  @IsUUID('4')
  @IsNotEmpty()
  idProducto: string;

  @ApiProperty({
    description: 'Cantidad del ítem',
    example: 2,
    minimum: 1,
  })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  cantidad: number;

  @ApiPropertyOptional({
    description:
      'Precio unitario (se calculará automáticamente si no se proporciona)',
    example: 15.5,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  precioUnitario?: number;

  @ApiPropertyOptional({
    description: 'Observaciones especiales para este ítem',
    example: 'Sin cebolla',
  })
  @IsOptional()
  @IsString()
  observaciones?: string;
}

/**
 * DTO para el carrito completo
 */
export class CarritoUnificadoDto {
  @ApiProperty({
    description: 'Lista de ítems en el carrito',
    type: [ItemCarritoDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemCarritoDto)
  items: ItemCarritoDto[];

  @ApiPropertyOptional({
    description: 'Observaciones generales del pedido',
    example: 'Entregar en horario de almuerzo',
  })
  @IsOptional()
  @IsString()
  observacionesGenerales?: string;
}

/**
 * DTO de respuesta para validación de carrito
 */
export class ValidacionCarritoDto {
  @ApiProperty({ description: 'Indica si el carrito es válido' })
  esValido: boolean;

  @ApiProperty({ description: 'Total calculado del carrito' })
  total: number;

  @ApiProperty({ description: 'Total de costo calculado' })
  totalCosto: number;

  @ApiProperty({ description: 'Cantidad total de ítems' })
  cantidadItems: number;

  @ApiProperty({ description: 'Lista de errores encontrados', type: [String] })
  errores: string[];

  @ApiProperty({ description: 'Lista de advertencias', type: [String] })
  advertencias: string[];

  @ApiProperty({ description: 'Detalle de cada ítem validado' })
  itemsDetalle: ItemCarritoDetalleDto[];
}

/**
 * DTO con detalle de cada ítem validado
 */
export class ItemCarritoDetalleDto {
  @ApiProperty({ description: 'Tipo de ítem' })
  tipo: TipoItemCarrito;

  @ApiProperty({ description: 'ID del producto' })
  idProducto: string;

  @ApiProperty({ description: 'Nombre del producto' })
  nombre: string;

  @ApiProperty({ description: 'Cantidad solicitada' })
  cantidad: number;

  @ApiProperty({ description: 'Precio unitario' })
  precioUnitario: number;

  @ApiProperty({ description: 'Subtotal (precio x cantidad)' })
  subtotal: number;

  @ApiProperty({ description: 'Subtotal de costo' })
  subtotalCosto: number;

  @ApiProperty({ description: 'Indica si hay stock disponible' })
  hayStock: boolean;

  @ApiProperty({ description: 'Observaciones del ítem' })
  observaciones?: string;

  @ApiProperty({
    description: 'Errores específicos de este ítem',
    type: [String],
  })
  errores: string[];

  @ApiProperty({
    description: 'Advertencias específicas de este ítem',
    type: [String],
  })
  advertencias: string[];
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

  @ApiProperty({
    description: 'Tipo de envío',
    enum: TipoEnvio,
    example: TipoEnvio.DELIVERY,
  })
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

  @ApiProperty({
    description: 'Datos de facturación',
    type: () => AltaPedidoFacturaDto,
  })
  @ValidateNested()
  @Type(() => AltaPedidoFacturaDto)
  @IsNotEmpty()
  factura: AltaPedidoFacturaDto;

  @ApiProperty({
    description: 'Carrito con todos los productos',
    type: CarritoUnificadoDto,
  })
  @ValidateNested()
  @Type(() => CarritoUnificadoDto)
  @IsNotEmpty()
  carrito: CarritoUnificadoDto;
}
