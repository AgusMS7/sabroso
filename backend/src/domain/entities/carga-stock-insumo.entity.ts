import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { ArticuloInsumo } from './articulo-insumo.entity';
import { Sucursal } from './sucursal.entity';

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

  // Relación con sucursal
  @Column({ name: 'id_sucursal', nullable: true })
  idSucursal: string;

  @ManyToOne(() => Sucursal, (sucursal) => sucursal.cargasStock, {
    nullable: true,
  })
  @JoinColumn({ name: 'id_sucursal' })
  sucursal: Sucursal;
}
