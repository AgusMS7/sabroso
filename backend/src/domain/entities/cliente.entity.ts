import {
  Entity,
  Column,
  OneToOne,
  OneToMany,
  JoinColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { User } from './user.entity';
import { Base } from '../../common/bases/base.entity';
import { Pedido } from './pedido.entity';
import { ArticuloManufacturado } from './articulo-manufacturado.entity';

@Entity('cliente')
export class Cliente extends Base {
  @Column({ nullable: true })
  nombre: string;

  @Column({ nullable: true })
  apellido: string;

  @Column({ nullable: true })
  telefono: string;

  @Column({ nullable: true })
  email: string;

  @Column({ type: 'date', nullable: true })
  fechaNacimiento: Date;

  @OneToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'id_usuario' })
  usuario: User;

  @OneToMany(() => Pedido, (pedido) => pedido.cliente)
  pedidos: Pedido[];

  @ManyToMany(() => ArticuloManufacturado)
  @JoinTable({
    name: 'cliente_favoritos',
    joinColumn: { name: 'cliente_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'articulo_id', referencedColumnName: 'id' },
  })
  productosFavoritos: ArticuloManufacturado[];
}
