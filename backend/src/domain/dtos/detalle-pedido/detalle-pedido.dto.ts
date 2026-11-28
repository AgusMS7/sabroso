import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsNumber,
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  Min,
  IsPositive,
  IsEnum,
} from 'class-validator';
import { Expose, Type } from 'class-transformer';

// Enum para tipos de productos en el carrito/pedido
export enum TipoProductoPedido {
  ARTICULO_MANUFACTURADO = 'ARTICULO_MANUFACTURADO',
  ARTICULO_INSUMO = 'ARTICULO_INSUMO',
  PROMOCION = 'PROMOCION',
}

// DTO para crear detalle pedido
export class CreateDetallePedidoDto {
  @ApiProperty({ description: 'Cantidad del detalle del pedido.', example: 5 })
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  cantidad: number;

  @ApiPropertyOptional({
    description: 'ID del Artículo Insumo asociado.',
    example: 'uuid-articulo-insumo',
  })
  @IsOptional()
  @IsString()
  @IsUUID('4')
  articuloInsumoId?: string;

  @ApiPropertyOptional({
    description: 'ID del Artículo Manufacturado asociado.',
    example: 'uuid-articulo-manufacturado',
  })
  @IsOptional()
  @IsString()
  @IsUUID('4')
  articuloManufacturadoId?: string;

  @ApiPropertyOptional({
    description: 'ID de la Promoción asociada.',
    example: 'uuid-promocion',
  })
  @IsOptional()
  @IsString()
  @IsUUID('4')
  promocionId?: string;

  @ApiPropertyOptional({
    description: 'Tipo de producto para facilitar el procesamiento',
    enum: TipoProductoPedido,
    example: TipoProductoPedido.ARTICULO_MANUFACTURADO,
  })
  @IsOptional()
  @IsEnum(TipoProductoPedido)
  tipoProducto?: TipoProductoPedido;
}

export class UpdateDetallePedidoDto extends PartialType(
  CreateDetallePedidoDto,
) {}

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
  @ApiPropertyOptional({
    description: 'URL de la imagen del artículo manufacturado',
  })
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

// DTO para detalles específicos de productos dentro de promociones
export class DetalleProductoPromocionDto {
  @Expose()
  @ApiProperty({ description: 'Cantidad del producto en la promoción' })
  cantidad: number;

  @Expose()
  @Type(() => ArticuloEnDetalleSimpleDto)
  @ApiPropertyOptional({
    type: () => ArticuloEnDetalleSimpleDto,
    description: 'Artículo manufacturado en la promoción',
  })
  articuloManufacturado?: ArticuloEnDetalleSimpleDto;

  @Expose()
  @Type(() => InsumoEnDetalleSimpleDto)
  @ApiPropertyOptional({
    type: () => InsumoEnDetalleSimpleDto,
    description: 'Artículo insumo en la promoción',
  })
  articuloInsumo?: InsumoEnDetalleSimpleDto;
}

export class PromocionEnDetalleSimpleDto {
  @Expose()
  @ApiProperty({ description: 'ID de la promoción' })
  id: string;

  @Expose()
  @ApiProperty({ description: 'Denominación de la promoción' })
  denominacion: string;

  @Expose()
  @ApiProperty({ description: 'Precio promocional' })
  precioPromocional: number;

  @Expose()
  @ApiPropertyOptional({ description: 'URL de imagen de la promoción' })
  urlImagen?: string;

  @Expose()
  @Type(() => DetalleProductoPromocionDto)
  @ApiPropertyOptional({
    type: [DetalleProductoPromocionDto],
    description: 'Productos que componen la promoción',
  })
  detalles?: DetalleProductoPromocionDto[];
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
  @ApiPropertyOptional({
    description: 'Subtotal de costo para este detalle (opcional)',
  })
  subtotalCosto?: number;

  @Expose()
  @ApiPropertyOptional({
    description: 'Tipo de producto en este detalle',
    enum: TipoProductoPedido,
  })
  tipoProducto?: TipoProductoPedido;

  @Expose()
  @Type(() => ArticuloEnDetalleSimpleDto)
  @ApiPropertyOptional({
    type: () => ArticuloEnDetalleSimpleDto,
    description: 'Artículo manufacturado asociado',
  })
  articuloManufacturado?: ArticuloEnDetalleSimpleDto;

  @Expose()
  @Type(() => InsumoEnDetalleSimpleDto)
  @ApiPropertyOptional({
    type: () => InsumoEnDetalleSimpleDto,
    description: 'Artículo insumo asociado (si aplica)',
  })
  articuloInsumo?: InsumoEnDetalleSimpleDto;

  @Expose()
  @Type(() => PromocionEnDetalleSimpleDto)
  @ApiPropertyOptional({
    type: () => PromocionEnDetalleSimpleDto,
    description: 'Promoción asociada (si aplica)',
  })
  promocion?: PromocionEnDetalleSimpleDto;

  // Helper computed properties para el frontend
  @Expose()
  @ApiPropertyOptional({ description: 'Nombre del producto (computado)' })
  get nombreProducto(): string {
    if (this.articuloManufacturado)
      return this.articuloManufacturado.denominacion;
    if (this.articuloInsumo) return this.articuloInsumo.denominacion;
    if (this.promocion) return this.promocion.denominacion;
    return 'Producto desconocido';
  }

  @Expose()
  @ApiPropertyOptional({ description: 'Precio unitario (computado)' })
  get precioUnitario(): number {
    if (this.articuloManufacturado)
      return this.articuloManufacturado.precioVenta;
    if (this.articuloInsumo) return this.articuloInsumo.precioCompra;
    if (this.promocion) return this.promocion.precioPromocional;
    return 0;
  }

  @Expose()
  @ApiPropertyOptional({ description: 'URL de imagen (computada)' })
  get imagenUrl(): string | null {
    if (this.articuloManufacturado?.urlImagen)
      return this.articuloManufacturado.urlImagen;
    if (this.promocion?.urlImagen) return this.promocion.urlImagen;
    return null;
  }

  @Expose()
  @ApiPropertyOptional({ description: 'Tipo de producto legible' })
  get tipoProductoLegible(): string {
    switch (this.tipoProducto) {
      case TipoProductoPedido.ARTICULO_MANUFACTURADO:
        return 'Artículo Manufacturado';
      case TipoProductoPedido.ARTICULO_INSUMO:
        return 'Insumo';
      case TipoProductoPedido.PROMOCION:
        return 'Promoción';
      default:
        return 'Producto';
    }
  }
}
