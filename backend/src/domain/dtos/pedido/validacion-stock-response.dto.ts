import { ApiProperty } from '@nestjs/swagger';

export class ErrorStockDto {
  @ApiProperty({ description: 'ID del producto' })
  idProducto: string;

  @ApiProperty({ description: 'Nombre del producto' })
  nombreProducto: string;

  @ApiProperty({ description: 'Mensaje del error' })
  mensaje: string;

  @ApiProperty({ description: 'Insumos problemáticos', isArray: true })
  insumosProblematicos: {
    idInsumo: string;
    nombreInsumo: string;
    stockActual: number;
    stockNecesario: number;
    deficit: number;
  }[];
}

export class AdvertenciaStockDto {
  @ApiProperty({ description: 'ID del producto' })
  idProducto: string;

  @ApiProperty({ description: 'Nombre del producto' })
  nombreProducto: string;

  @ApiProperty({ description: 'Mensaje de advertencia' })
  mensaje: string;

  @ApiProperty({ description: 'Insumos con advertencia', isArray: true })
  insumosAdvertencia: {
    idInsumo: string;
    nombreInsumo: string;
    stockActual: number;
    stockMinimo: number;
    stockDespuesUso: number;
  }[];
}

export class ValidacionStockResponseDto {
  @ApiProperty({ description: 'Indica si el pedido puede ser confirmado' })
  esValido: boolean;

  @ApiProperty({
    description: 'Lista de errores de stock',
    type: [ErrorStockDto],
  })
  errores: ErrorStockDto[];

  @ApiProperty({
    description: 'Lista de advertencias de stock',
    type: [AdvertenciaStockDto],
  })
  advertencias: AdvertenciaStockDto[];

  @ApiProperty({ description: 'Mensaje general de la validación' })
  mensaje: string;
}
