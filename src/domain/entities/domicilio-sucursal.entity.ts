import { Entity, Column } from 'typeorm';
import { Base } from 'src/common/bases/base.entity';

/**
 * Entidad que representa un domicilio específico para sucursales.
 * Almacena información de ubicación como calle, número, código postal, etc.
 */
@Entity('domicilio_sucursal')
export class DomicilioSucursal extends Base {
  @Column({ length: 500, nullable: false })
  calle: string;

  @Column({ type: 'int', nullable: false })
  numero: number;

  @Column({
    type: 'varchar',
    length: 4,
    name: 'codigo_postal',
    nullable: false,
  })
  codigoPostal: string;

  @Column({ nullable: false })
  localidad: string;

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
