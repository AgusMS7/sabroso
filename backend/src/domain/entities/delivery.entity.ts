import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
} from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { User } from './user.entity';

export enum EstadoDelivery {
  DISPONIBLE = 'DISPONIBLE',
  OCUPADO = 'OCUPADO',
  INACTIVO = 'INACTIVO',
}

@Entity('delivery')
export class Delivery extends Base {
  @Column({ name: 'nombre', type: 'varchar', length: 100, nullable: false })
  nombre: string;

  @Column({ name: 'apellido', type: 'varchar', length: 100, nullable: false })
  apellido: string;

  @Column({ name: 'telefono', type: 'varchar', length: 20, nullable: false })
  telefono: string;

  @Column({
    name: 'dni',
    type: 'varchar',
    length: 20,
    nullable: false,
    unique: true,
  })
  dni: string;

  @Column({
    name: 'email',
    type: 'varchar',
    length: 100,
    nullable: false,
    unique: true,
  })
  email: string;

  @Column({
    name: 'estado',
    type: 'enum',
    enum: EstadoDelivery,
    nullable: false,
    default: EstadoDelivery.DISPONIBLE,
  })
  estado: EstadoDelivery;

  @Column({ name: 'vehiculo', type: 'varchar', length: 50, nullable: true })
  vehiculo: string;

  @Column({ name: 'patente', type: 'varchar', length: 10, nullable: true })
  patente: string;

  @Column({ name: 'fecha_inicio', type: 'date', nullable: false })
  fechaInicio: Date;

  @Column({ name: 'pedido_actual_id', type: 'uuid', nullable: true })
  pedidoActualId: string | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'id_usuario' })
  usuario: User;
}
