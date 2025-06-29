import { Entity, Column, OneToMany } from 'typeorm';
import { Base } from 'src/common/bases/base.entity';
import { ArticuloManufacturado } from './articulo-manufacturado.entity';

@Entity('categoria')
export class Categoria extends Base {
  @Column({ length: 255, nullable: false, unique: true })
  denominacion: string;

  @Column({ length: 500, nullable: true })
  descripcion: string;

  @Column({ nullable: true })
  urlImagen: string;

  // Relación con artículos manufacturados
  @OneToMany(() => ArticuloManufacturado, (articulo) => articulo.categoria)
  articulosManufacturados: ArticuloManufacturado[];
}