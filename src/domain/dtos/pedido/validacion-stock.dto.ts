import { ApiProperty } from '@nestjs/swagger';

export class InsumoProblematico {
  @ApiProperty({ description: 'ID del insumo' })
  idInsumo: string;

  @ApiProperty({ description: 'Nombre del insumo' })
  nombreInsumo: string;

  @ApiProperty({ description: 'Stock actual disponible' })
  stockActual: number;

  @ApiProperty({ description: 'Stock necesario para el pedido' })
  stockNecesario: number;

  @ApiProperty({ description: 'Cantidad faltante' })
  deficit: number;
}

export class InsumoAdvertencia {
  @ApiProperty({ description: 'ID del insumo' })
  idInsumo: string;

  @ApiProperty({ description: 'Nombre del insumo' })
  nombreInsumo: string;

  @ApiProperty({ description: 'Stock actual disponible' })
  stockActual: number;

  @ApiProperty({ description: 'Stock mínimo recomendado' })
  stockMinimo: number;

  @ApiProperty({ description: 'Stock que quedará después del uso' })
  stockDespuesUso: number;
}

export class ErrorStockDto {
  @ApiProperty({ description: 'ID del producto' })
  idProducto: string;

  @ApiProperty({ description: 'Nombre del producto' })
  nombreProducto: string;

  @ApiProperty({ description: 'Mensaje descriptivo del error' })
  mensaje: string;

  @ApiProperty({ 
    description: 'Lista de insumos problemáticos', 
    type: [InsumoProblematico] 
  })
  insumosProblematicos: InsumoProblematico[];
}

export class AdvertenciaStockDto {
  @ApiProperty({ description: 'ID del producto' })
  idProducto: string;

  @ApiProperty({ description: 'Nombre del producto' })
  nombreProducto: string;

  @ApiProperty({ description: 'Mensaje descriptivo de la advertencia' })
  mensaje: string;

  @ApiProperty({ 
    description: 'Lista de insumos con advertencia', 
    type: [InsumoAdvertencia] 
  })
  insumosAdvertencia: InsumoAdvertencia[];
}

export class ValidacionStockResponseDto {
  @ApiProperty({ description: 'Indica si la validación fue exitosa' })
  esValido: boolean;

  @ApiProperty({ 
    description: 'Lista de errores de stock', 
    type: [ErrorStockDto] 
  })
  errores: ErrorStockDto[];

  @ApiProperty({ 
    description: 'Lista de advertencias de stock', 
    type: [AdvertenciaStockDto] 
  })
  advertencias: AdvertenciaStockDto[];

  @ApiProperty({ description: 'Mensaje general del resultado' })
  mensaje: string;
} 