import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    ManyToOne,
    JoinColumn,
  } from 'typeorm';
  import { ArticuloInsumo } from './articulo-insumo.entity';
  import { ArticuloManufacturado } from './articulo-manufacturado.entity';
import { Base } from '../../common/bases/base.entity';
  
  /**
   * Representa la relación entre un artículo manufacturado y sus ingredientes (insumos)
   * con sus respectivas cantidades
   */
  @Entity('detalle_articulo_manufacturado')
  export class DetalleArticuloManufacturado extends Base {
  
    @Column({ name: 'cantidad', type: 'decimal', precision: 10, scale: 2, nullable: false })
    cantidad: number;
  
    @ManyToOne(() => ArticuloInsumo, { nullable: false })
    @JoinColumn({ name: 'id_articulo_insumo' })
    articuloInsumo: ArticuloInsumo;
  
    @ManyToOne(() => ArticuloManufacturado, { nullable: false })
    @JoinColumn({ name: 'id_articulo_manufacturado' })
    articuloManufacturado: ArticuloManufacturado;
  }
