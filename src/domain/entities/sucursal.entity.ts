import { Entity, Column, ManyToOne, OneToMany, JoinColumn, OneToOne } from 'typeorm';
import { Base } from 'src/common/bases/base.entity';
import { Empresa } from './empresa.entity';
import { Promocion } from './promocion.entity';
import { Domicilio } from './domicilio.entity';

@Entity('sucursal')
export class Sucursal extends Base {
  @Column({ length: 255, nullable: false })
  nombre: string;

  @Column({ type: 'time', name: 'horario_apertura', nullable: false })
  horarioApertura: string;

  @Column({ type: 'time', name: 'horario_cierre', nullable: false })
  horarioCierre: string;

  @Column({ default: true })
  activa: boolean;

  @ManyToOne(() => Empresa, (empresa) => empresa.sucursales, { nullable: false })
  @JoinColumn({ name: 'id_empresa' })
  empresa: Empresa;

  @OneToOne(() => Domicilio, { nullable: false })
  @JoinColumn({ name: 'id_domicilio' })
  domicilio: Domicilio;

  @OneToMany(() => Promocion, (promocion) => promocion.sucursal)
  promociones: Promocion[];
}