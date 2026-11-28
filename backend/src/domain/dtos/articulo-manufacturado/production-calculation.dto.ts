import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class ProductionIngredientDto {
  @ApiProperty({ description: 'ID del artículo insumo requerido' })
  @IsString()
  articuloInsumoId: string;

  @ApiProperty({ description: 'Nombre del artículo insumo' })
  @IsString()
  nombre: string;

  @ApiProperty({ description: 'Cantidad requerida por unidad del producto' })
  @IsNumber()
  cantidadRequerida: number;

  @ApiProperty({ description: 'Cantidad disponible en stock' })
  @IsNumber()
  cantidadDisponible: number;

  @ApiProperty({ description: 'Unidad de medida' })
  @IsString()
  unidadMedida: string;

  @ApiProperty({
    description: 'Máximo de productos que se pueden hacer con este insumo',
  })
  @IsNumber()
  maxProduccionPorInsumo: number;

  @ApiProperty({
    description: 'Si este insumo es el limitante de la producción',
  })
  esLimitante: boolean;
}

export class ProductionCalculationDto {
  @ApiProperty({ description: 'ID del artículo manufacturado' })
  @IsString()
  articuloManufacturadoId: string;

  @ApiProperty({ description: 'Nombre del artículo manufacturado' })
  @IsString()
  nombre: string;

  @ApiProperty({ description: 'Máximo de unidades que se pueden producir' })
  @IsNumber()
  maxProduccion: number;

  @ApiProperty({
    description: 'Si el producto puede ser fabricado (tiene todos los insumos)',
  })
  puedeSerFabricado: boolean;

  @ApiProperty({
    description: 'Lista de insumos necesarios con sus restricciones',
    type: [ProductionIngredientDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductionIngredientDto)
  insumos: ProductionIngredientDto[];

  @ApiProperty({
    description: 'Insumos que están limitando la producción',
    type: [ProductionIngredientDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductionIngredientDto)
  insumosLimitantes: ProductionIngredientDto[];
}

export class BatchProductionCalculationDto {
  @ApiProperty({
    description: 'Lista de cálculos de producción por producto',
    type: [ProductionCalculationDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductionCalculationDto)
  productos: ProductionCalculationDto[];

  @ApiProperty({ description: 'Resumen de producción total' })
  resumen: {
    totalProductos: number;
    productosProducibles: number;
    productosNoProducibles: number;
    totalUnidadesProducibles: number;
  };
}

export class ProductionRequestDto {
  @ApiProperty({
    description: 'IDs de los artículos manufacturados a evaluar',
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  articulosManufacturadosIds: string[];
}
