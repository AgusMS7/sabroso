// src/modules/domicilio.entity.ts
import {
    Entity,
    Column,
    ManyToOne,
    JoinColumn,
  } from 'typeorm';
  import { Base } from 'src/common/bases/base.entity';
  import { Cliente } from './cliente.entity';
  import { Pedido } from './pedido.entity';
  
  /**
   * Entidad que representa un domicilio, ya sea de un cliente o una sucursal.
   * Almacena información de ubicación como calle, número, código postal, etc.
   */
  @Entity('domicilio')
  export class Domicilio extends Base {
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
  
    @ManyToOne(() => Cliente, { nullable: false })
    @JoinColumn({ name: 'id_cliente' })
    cliente: Cliente;
  
    // Relación opcional para establecer domicilios predeterminados en pedidos
    @ManyToOne(() => Pedido, pedido => pedido.domicilioEntrega, { nullable: true })
    pedidos: Pedido[];
  }
  