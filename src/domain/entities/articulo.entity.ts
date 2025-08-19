import { Entity, Column } from 'typeorm';
import { Base } from '../../common/bases/base.entity';

@Entity('articulo')           
export class Articulo extends Base {
  @Column({ nullable: false })
  denominacion: string;
}
