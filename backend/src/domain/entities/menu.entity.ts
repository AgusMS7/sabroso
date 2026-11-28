import { Entity, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { Sucursal } from './sucursal.entity';
import { MenuItem } from './menu-item.entity';
import { TipoMenu, EstadoMenu, DiaSemana } from '../enums';

@Entity({ name: 'menus' })
export class Menu extends Base {
  @Column({ type: 'varchar', length: 255 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'enum', enum: TipoMenu })
  tipo: TipoMenu;

  @Column({ type: 'enum', enum: EstadoMenu, default: EstadoMenu.ACTIVO })
  estado: EstadoMenu;

  @Column({ type: 'date' })
  fechaInicio: Date;

  @Column({ type: 'date', nullable: true })
  fechaFin: Date | null;

  @Column({ type: 'time', nullable: true })
  horaInicio: string;

  @Column({ type: 'time', nullable: true })
  horaFin: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  imagen: string;

  @Column({ type: 'json', nullable: true })
  diasSemana: DiaSemana[]; // ['LUNES', 'MARTES', 'MIERCOLES', etc.]

  @Column({ type: 'boolean', default: true })
  disponible: boolean;

  @Column({ type: 'int', default: 0 })
  orden: number;
  // Relaciones
  @Column({ name: 'sucursal_id' })
  sucursalId: string;

  @ManyToOne(() => Sucursal, { nullable: false })
  @JoinColumn({ name: 'sucursal_id' })
  sucursal: Sucursal;

  @OneToMany(() => MenuItem, (menuItem) => menuItem.menu)
  menuItems: MenuItem[];
}
