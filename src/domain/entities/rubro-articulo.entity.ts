import { Base } from 'src/common/bases/base.entity';
import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { ArticuloInsumo } from './articulo-insumo.entity';

@Entity('rubro_articulo')
export class RubroArticulo extends Base {

  @ManyToOne(() => RubroArticulo, (rubroPadre) => rubroPadre.subRubros, { nullable: true })
  @JoinColumn({ name: 'id_rubro_padre' })
  rubroPadre: RubroArticulo | undefined;

  @OneToMany(() => RubroArticulo, (subRubro) => subRubro.rubroPadre)
  subRubros: RubroArticulo[];

  @OneToMany(() => ArticuloInsumo, (articulo) => articulo.rubroArticulo)
  articulosInsumo: ArticuloInsumo[];

  @Column({ nullable: false })
  denominacion: string;

  @Column({ default: true })
  activo: boolean;

  constructor(denominacion: string, rubroPadre?: RubroArticulo) {
    super();
    this.denominacion = denominacion;
    this.rubroPadre = rubroPadre;
    this.activo = true;
  }
}