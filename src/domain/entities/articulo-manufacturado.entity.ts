import { Base } from 'src/common/bases/base.entity';
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { Articulo } from './articulo.entity';
import { Categoria } from './categoria.entity';

@Entity('articulo_manufacturado')
export class ArticuloManufacturado extends Articulo{

  @Column({ length: 1000, nullable: false })
  descripcion: string;

  @Column({ name: 'tiempo_estimado_cocina', nullable: false })
  tiempoEstimadoCocina: number;
  @Column({ name: 'costo', type: 'decimal', precision: 10, scale: 2, nullable: true })
  costo: number;
  
  @Column({ type: 'varchar', length: 500, name: 'url_imagen', nullable: true })
  urlImagen: string | null;

  @Column({
    name: 'precio_venta',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  precioVenta?: number;

  @ManyToOne(() => Categoria, (categoria) => categoria.articulosManufacturados)
  @JoinColumn({ name: 'id_categoria' })
  categoria: Categoria;
}