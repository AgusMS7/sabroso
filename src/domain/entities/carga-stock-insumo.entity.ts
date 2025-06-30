import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Base } from 'src/common/bases/base.entity';
import { ArticuloInsumo } from './articulo-insumo.entity';

@Entity('carga_stock_insumo')
export class CargaStockInsumo extends Base {
  @Column({
    name: 'cantidad',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  cantidad: number;

  @Column({
    name: 'precio_compra_momento',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  precioCompraMomento: number;

  @ManyToOne(() => ArticuloInsumo, { nullable: false, eager: true })
  @JoinColumn({ name: 'articulo_insumo_id' })
  articuloInsumo: ArticuloInsumo;
} 