import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ArticuloInsumo } from './articulo-insumo.entity';
import { ArticuloManufacturado } from './articulo-manufacturado.entity';
import { Pedido } from './pedido.entity';
import { Base } from '../../common/bases/base.entity';
import { Promocion } from './promocion.entity';

/**
 * Representa un ítem de un pedido, ya sea un artículo manufacturado o un insumo.
 * Contiene la cantidad, subtotal y costeo de cada ítem.
 */
@Entity('detalle_pedido')
export class DetallePedido extends Base {
  @Column({ nullable: false })
  cantidad: number;

  @Column({
    name: 'subtotal',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  subtotal: number;

  @Column({
    name: 'subtotal_costo',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  subtotalCosto: number;

  @ManyToOne(() => ArticuloInsumo, { nullable: true })
  @JoinColumn({ name: 'id_articulo_insumo' })
  articuloInsumo: ArticuloInsumo;

  @ManyToOne(() => ArticuloManufacturado, { nullable: true })
  @JoinColumn({ name: 'id_articulo_manufacturado' })
  articuloManufacturado: ArticuloManufacturado;

  @ManyToOne(() => Pedido, { nullable: false })
  @JoinColumn({ name: 'id_pedido' })
  pedido: Pedido;

  @ManyToOne(() => Promocion, { nullable: true })
  @JoinColumn({ name: 'id_promocion' })
  promocion: Promocion;
}
