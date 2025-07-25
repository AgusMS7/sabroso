import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { Empresa } from './empresa.entity';
import { Promocion } from './promocion.entity';
import { DomicilioSucursal } from './domicilio-sucursal.entity';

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

  @Column({ name: 'id_empresa', nullable: false })
  idEmpresa: string;

  @ManyToOne(() => Empresa, (empresa) => empresa.sucursales, {
    nullable: false,
  })
  @JoinColumn({ name: 'id_empresa' })
  empresa: Empresa;

  @OneToMany(() => DomicilioSucursal, (domicilio) => domicilio.sucursal)
  domicilios: DomicilioSucursal[];

  @OneToMany(() => Promocion, (promocion) => promocion.sucursal)
  promociones: Promocion[];
}
