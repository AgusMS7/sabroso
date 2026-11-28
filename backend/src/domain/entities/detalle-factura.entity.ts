import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ArticuloInsumo } from './articulo-insumo.entity';
import { ArticuloManufacturado } from './articulo-manufacturado.entity';
import { Factura } from './factura.entity';
import { Base } from '../../common/bases/base.entity';

/**
 * Entidad que representa cada línea de una factura, vinculada a un artículo
 * (manufacturado o insumo) con su cantidad y subtotal
 */
@Entity('detalle_factura')
export class DetalleFactura extends Base {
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
    default: 0,
  })
  subtotalCosto: number;

  @ManyToOne(() => ArticuloInsumo, { nullable: true })
  @JoinColumn({ name: 'id_articulo_insumo' })
  articuloInsumo: ArticuloInsumo;

  @ManyToOne(() => ArticuloManufacturado, { nullable: true })
  @JoinColumn({ name: 'id_articulo_manufacturado' })
  articuloManufacturado: ArticuloManufacturado;

  @ManyToOne(() => Factura, { nullable: false })
  @JoinColumn({ name: 'id_factura' })
  factura: Factura;
}
