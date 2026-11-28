import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FullBaseDto } from 'src/common/dtos/base-full.dto';
import { Expose, Type } from 'class-transformer';

export class UnidadMedidaDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;

  @Expose()
  abreviatura?: string;
}

export class RubroArticuloDto {
  @Expose()
  id: string;

  @Expose()
  denominacion: string;
}

export class SerializerArticuloInsumoDto extends FullBaseDto {
  @ApiProperty({ description: 'Nombre del insumo' })
  @Expose()
  denominacion: string;

  @ApiPropertyOptional({ description: 'URL de la imagen del insumo' })
  @Expose()
  urlImagen?: string;

  @ApiProperty({ description: 'Precio de compra del insumo' })
  @Expose()
  precioCompra: number;

  @ApiProperty({ description: 'Stock actual del insumo' })
  @Expose()
  stockActual: number;

  @ApiProperty({ description: 'Stock mínimo del insumo' })
  @Expose()
  stockMinimo: number;

  @ApiPropertyOptional({ description: 'Stock máximo del insumo' })
  @Expose()
  stockMaximo?: number;

  @ApiPropertyOptional({ description: 'Indica si es para elaborar' })
  @Expose()
  esParaElaborar?: boolean;

  @ApiPropertyOptional({
    description: 'Precio de venta para insumos vendibles',
  })
  @Expose()
  precioVenta?: number;

  @ApiProperty({ description: 'ID de la unidad de medida' })
  @Expose()
  unidadMedidaId: string;

  @ApiProperty({ description: 'ID del rubro del artículo' })
  @Expose()
  rubroArticuloId: string;

  @ApiPropertyOptional({ description: 'Información de la unidad de medida' })
  @Expose()
  @Type(() => UnidadMedidaDto)
  unidadMedida?: UnidadMedidaDto;

  @ApiPropertyOptional({ description: 'Información del rubro' })
  @Expose()
  @Type(() => RubroArticuloDto)
  rubroArticulo?: RubroArticuloDto;
}
