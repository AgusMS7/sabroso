import { Entity, Column, OneToMany } from 'typeorm';
import { Base } from 'src/common/bases/base.entity';
import { Sucursal } from './sucursal.entity';

/**
 * Entidad que representa la empresa propietaria del restaurante.
 * Contiene información fiscal y administrativa, y se relaciona con sus sucursales.
 */
@Entity('empresa')
export class Empresa extends Base {
  @Column({ length: 255, nullable: false })
  nombre: string;

  @Column({ length: 255, nullable: false })
  razonSocial: string;

  @Column({ length: 11, nullable: false, unique: true })
  cuil: string;
  
  @Column({ length: 255, nullable: true })
  email: string;
  
  @Column({ length: 20, nullable: true })
  telefono: string;
  
  @Column({ length: 255, nullable: true })
  sitioWeb: string;
  
  @Column({ type: 'text', nullable: true })
  descripcion: string;
  
  @Column({ length: 255, nullable: true })
  logoUrl: string;

  @OneToMany(() => Sucursal, (sucursal) => sucursal.empresa)
  sucursales: Sucursal[];
}