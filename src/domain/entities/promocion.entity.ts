import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { Sucursal } from './sucursal.entity';
import { TipoPromocion } from '../enums/tipo-promocion.enum';
import { PromocionDetalle } from './promocion-detalle.entity';

@Entity('promocion')
export class Promocion extends Base {
  @Column({ length: 255, nullable: false })
  denominacion: string;

  @Column({ type: 'date', name: 'fecha_desde', nullable: false })
  fechaDesde: string;

  @Column({ type: 'date', name: 'fecha_hasta', nullable: false })
  fechaHasta: string;

  @Column({ type: 'time', name: 'hora_desde', nullable: false })
  horaDesde: string;

  @Column({ type: 'time', name: 'hora_hasta', nullable: false })
  horaHasta: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({
    type: 'double precision',
    name: 'precio_promocional',
    nullable: true,
  })
  precioPromocional: number;

  @Column({ type: 'enum', enum: TipoPromocion, nullable: false })
  tipoPromocion: TipoPromocion;

  @Column({ type: 'boolean', default: true })
  activa: boolean;

  @Column({ name: 'url_imagen', type: 'text', nullable: true })
  urlImagen: string | null;

  @ManyToOne(() => Sucursal, (sucursal) => sucursal.promociones, {
    nullable: true,
  })
  @JoinColumn({ name: 'id_sucursal' })
  sucursal?: Sucursal;

  @OneToMany(() => PromocionDetalle, (detalle) => detalle.promocion, {
    cascade: true,
    eager: false,
  })
  detalles: PromocionDetalle[];
}
