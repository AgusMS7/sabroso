import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsNumber, IsString, IsNotEmpty, IsOptional, IsUUID, Min, IsPositive } from 'class-validator';
import { Expose, Type } from 'class-transformer';

// DTO para crear detalle pedido
export class CreateDetallePedidoDto {
  @ApiProperty({ description: 'Cantidad del detalle del pedido.', example: 5 })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  cantidad: number;

  @ApiProperty({ description: 'Subtotal del detalle del pedido.', example: 100.50 })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  subtotal: number;

  @ApiProperty({ description: 'Subtotal de costo del detalle del pedido.', example: 80.75 })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  subtotalCosto: number;

  @ApiPropertyOptional({ description: 'ID del Artículo Insumo asociado.', example: 'uuid-articulo-insumo' })
  @IsOptional()
  @IsString()
  @IsUUID('4')
  articuloInsumoId?: string;

  @ApiPropertyOptional({ description: 'ID del Artículo Manufacturado asociado.', example: 'uuid-articulo-manufacturado' })
  @IsOptional()
  @IsString()
  @IsUUID('4')
  articuloManufacturadoId?: string;

  @ApiProperty({ description: 'ID del Pedido asociado.', example: 'uuid-pedido' })
  @IsString()
  @IsUUID('4')
  @IsNotEmpty()
  pedidoId: string;
}

export class UpdateDetallePedidoDto extends PartialType(CreateDetallePedidoDto) {}

// DTO para respuestas simplificadas
export class ArticuloEnDetalleSimpleDto {
  @Expose()
  @ApiProperty({ description: 'ID del artículo manufacturado' })
  id: string;

  @Expose()
  @ApiProperty({ description: 'Denominación del artículo manufacturado' })
  denominacion: string;

  @Expose()
  @ApiProperty({ description: 'Precio de venta del artículo manufacturado' })
  precioVenta: number;

  @Expose()
  @ApiPropertyOptional({ description: 'URL de la imagen del artículo manufacturado' })
  urlImagen?: string;
}

export class InsumoEnDetalleSimpleDto {
  @Expose()
  @ApiProperty({ description: 'ID del artículo insumo' })
  id: string;

  @Expose()
  @ApiProperty({ description: 'Denominación del artículo insumo' })
  denominacion: string;

  @Expose()
  @ApiProperty({ description: 'Precio de compra del insumo' })
  precioCompra: number; // O el campo de precio que uses para insumos
}

export class DetallePedidoSimpleDto {
  @Expose()
  @ApiProperty({ description: 'ID del detalle del pedido' })
  id: string;

  @Expose()
  @ApiProperty({ description: 'Cantidad del artículo en este detalle' })
  cantidad: number;

  @Expose()
  @ApiProperty({ description: 'Subtotal para este detalle' })
  subtotal: number;

  @Expose()
  @ApiPropertyOptional({ description: 'Subtotal de costo para este detalle (opcional)' })
  subtotalCosto?: number;

  @Expose()
  @Type(() => ArticuloEnDetalleSimpleDto)
  @ApiPropertyOptional({ type: () => ArticuloEnDetalleSimpleDto, description: 'Artículo manufacturado asociado' })
  articuloManufacturado?: ArticuloEnDetalleSimpleDto;

  @Expose()
  @Type(() => InsumoEnDetalleSimpleDto)
  @ApiPropertyOptional({ type: () => InsumoEnDetalleSimpleDto, description: 'Artículo insumo asociado (si aplica)' })
  articuloInsumo?: InsumoEnDetalleSimpleDto;
}