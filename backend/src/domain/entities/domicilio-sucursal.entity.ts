import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { Sucursal } from './sucursal.entity';

/**
 * Entidad que representa un domicilio específico para sucursales.
 * Almacena información de ubicación como calle, número, código postal, etc.
 */
@Entity('domicilio_sucursal')
export class DomicilioSucursal extends Base {
  @Column({ nullable: false })
  calle: string;

  @Column({ nullable: false })
  numero: string;

  @Column({ nullable: false })
  localidad: string;

  @Column({ name: 'id_sucursal', nullable: false })
  idSucursal: string;

  @ManyToOne(() => Sucursal, (sucursal) => sucursal.domicilios, {
    nullable: false,
  })
  @JoinColumn({ name: 'id_sucursal' })
  sucursal: Sucursal;

  @Column({
    type: 'varchar',
    length: 4,
    name: 'codigo_postal',
    nullable: false,
  })
  codigoPostal: string;

  @Column({
    type: 'int',
    name: 'numero_vivienda',
    nullable: true,
  })
  numeroDpto?: number;

  @Column({
    type: 'int',
    name: 'piso_vivienda',
    nullable: true,
  })
  pisoDpto?: number;
}
