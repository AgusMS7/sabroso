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
  OneToOne,
} from 'typeorm';
import { EstadoPedido } from '../enums/estado-pedido.enum';
import { TipoEnvio } from '../enums/tipo-envio.enum';
import { FormaPago } from '../enums/forma-pago.enum';
import { Domicilio } from './domicilio.entity';
import { Cliente } from './cliente.entity';
import { Base } from '../../common/bases/base.entity';
import { DetallePedido } from './detalle-pedido.entity';
import { Factura } from './factura.entity';
import { Delivery } from './delivery.entity';
import { Sucursal } from './sucursal.entity';

@Entity('pedido')
export class Pedido extends Base {
  @Column({ name: 'fecha_pedido', type: 'timestamp', nullable: false })
  fechaPedido: Date;

  @Column({
    name: 'hora_estimada_finalizacion',
    type: 'timestamp',
    nullable: false,
  })
  horaEstimadaFinalizacion: Date;

  @Column({
    name: 'total',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  total: number;

  @Column({
    name: 'total_costo',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  totalCosto: number;

  @Column({ name: 'estado', type: 'enum', enum: EstadoPedido, nullable: false })
  estado: EstadoPedido;

  @Column({
    name: 'tipo_envio',
    type: 'enum',
    enum: TipoEnvio,
    nullable: false,
  })
  tipoEnvio: TipoEnvio;

  @Column({
    name: 'forma_pago',
    type: 'enum',
    enum: FormaPago,
    nullable: false,
  })
  formaPago: FormaPago;

  @ManyToOne(() => Domicilio, { nullable: true })
  @JoinColumn({ name: 'id_domicilio_entrega' })
  domicilioEntrega: Domicilio;

  @ManyToOne(() => Cliente, { nullable: false })
  @JoinColumn({ name: 'id_cliente' })
  cliente: Cliente;

  @OneToMany(() => DetallePedido, (detallePedido) => detallePedido.pedido)
  detallesPedido: DetallePedido[];

  @OneToOne(() => Factura, (factura) => factura.pedido)
  factura: Factura;

  @ManyToOne(() => Delivery, { nullable: true })
  @JoinColumn({ name: 'id_delivery' })
  delivery: Delivery;

  // Relación con sucursal
  @Column({ name: 'id_sucursal', nullable: true })
  idSucursal: string;

  @ManyToOne(() => Sucursal, (sucursal) => sucursal.pedidos, { nullable: true })
  @JoinColumn({ name: 'id_sucursal' })
  sucursal: Sucursal;
}
