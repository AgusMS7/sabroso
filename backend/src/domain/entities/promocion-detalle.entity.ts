import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { Promocion } from './promocion.entity';
import { ArticuloManufacturado } from './articulo-manufacturado.entity';
import { ArticuloInsumo } from './articulo-insumo.entity';

@Entity('promocion_detalle')
export class PromocionDetalle extends Base {
  @Column({ type: 'int', nullable: false })
  cantidad: number;

  @ManyToOne(() => Promocion, (promocion) => promocion.detalles, {
    nullable: false,
  })
  @JoinColumn({ name: 'id_promocion' })
  promocion: Promocion;

  @ManyToOne(() => ArticuloManufacturado, { nullable: true })
  @JoinColumn({ name: 'id_articulo_manufacturado' })
  articuloManufacturado?: ArticuloManufacturado | null;

  @ManyToOne(() => ArticuloInsumo, { nullable: true })
  @JoinColumn({ name: 'id_articulo_insumo' })
  articuloInsumo?: ArticuloInsumo | null;
}
