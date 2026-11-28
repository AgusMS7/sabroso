import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { FullBaseDto } from 'src/common/dtos/base-full.dto';
import { SerializerArticuloInsumoDto } from '../articulo-insumo/articulo-insumo-serializer.dto';

export class CargaStockInsumoSerializerDto extends FullBaseDto {
  @ApiProperty({ description: 'Cantidad de stock cargada' })
  @Expose()
  cantidad: number;

  @ApiProperty({
    description: 'Precio de compra al momento de la carga',
  })
  @Expose()
  precioCompraMomento: number;

  @ApiProperty({
    description: 'Artículo insumo al que se cargó stock',
    type: () => SerializerArticuloInsumoDto,
  })
  @Expose()
  @Type(() => SerializerArticuloInsumoDto)
  articuloInsumo: SerializerArticuloInsumoDto;

  @ApiProperty({ description: 'ID del artículo insumo' })
  @Expose()
  articuloInsumoId: string;
} 