import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';
import { Pedido } from './pedido.entity';
import { FormaPago } from '../enums/forma-pago.enum';
import { Base } from '../../common/bases/base.entity';

@Entity('factura')
export class Factura extends Base {
  @Column({ name: 'fecha_facturacion', type: 'timestamp', nullable: false })
  fechaFacturacion: Date;

  @Column({ name: 'mp_payment_id', type: 'bigint', nullable: true })
  mpPaymentId: number;

  @Column({ name: 'mp_merchant_order_id', type: 'bigint', nullable: true })
  mpMerchantOrderId: number;

  @Column({ name: 'mp_preference_id', type: 'varchar', nullable: true })
  mpPreferenceId: string;

  @Column({ name: 'mp_payment_type', type: 'varchar', nullable: true })
  mpPaymentType: string;

  @Column({ type: 'enum', enum: FormaPago })
  formaPago: FormaPago;

  @Column({
    name: 'total_venta',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  totalVenta: number;

  @OneToOne(() => Pedido, { nullable: false })
  @JoinColumn({ name: 'id_pedido' })
  pedido: Pedido;

  @Column({ name: 'estado', type: 'varchar', default: 'activa' })
  estado: string; // 'activa' | 'anulada'
}
