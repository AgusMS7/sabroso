import { Entity, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { ArticuloManufacturado } from './articulo-manufacturado.entity';
import { Sucursal } from './sucursal.entity';

@Entity('categoria')
export class Categoria extends Base {
  @Column({ length: 255, nullable: false, unique: true })
  denominacion: string;

  @Column({ length: 500, nullable: true })
  descripcion: string;

  @Column({ nullable: true })
  urlImagen: string;

  // Relación con sucursal
  @Column({ name: 'id_sucursal', nullable: true })
  idSucursal: string;

  @ManyToOne(() => Sucursal, (sucursal) => sucursal.categorias, {
    nullable: true,
  })
  @JoinColumn({ name: 'id_sucursal' })
  sucursal: Sucursal;

  // Relación con artículos manufacturados
  @OneToMany(() => ArticuloManufacturado, (articulo) => articulo.categoria)
  articulosManufacturados: ArticuloManufacturado[];
}
