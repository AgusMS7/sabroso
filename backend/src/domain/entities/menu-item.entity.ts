import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { Menu } from './menu.entity';
import { ArticuloManufacturado } from './articulo-manufacturado.entity';

@Entity({ name: 'menu_items' })
export class MenuItem extends Base {
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  precio: number;

  @Column({ type: 'boolean', default: true })
  disponible: boolean;

  @Column({ type: 'int', default: 0 })
  orden: number;

  @Column({ type: 'text', nullable: true })
  descripcionEspecial: string;
  // Relaciones
  @Column({ name: 'menu_id' })
  menuId: string;

  @Column({ name: 'articulo_manufacturado_id' })
  articuloManufacturadoId: string;

  @ManyToOne(() => Menu, (menu) => menu.menuItems, { nullable: false })
  @JoinColumn({ name: 'menu_id' })
  menu: Menu;

  @ManyToOne(() => ArticuloManufacturado, { nullable: false })
  @JoinColumn({ name: 'articulo_manufacturado_id' })
  articuloManufacturado: ArticuloManufacturado;
}
