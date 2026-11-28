import { Base } from '../../common/bases/base.entity';
import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { ArticuloInsumo } from './articulo-insumo.entity';
import { Sucursal } from './sucursal.entity';

@Entity('rubro_articulo')
export class RubroArticulo extends Base {
  @ManyToOne(() => RubroArticulo, (rubroPadre) => rubroPadre.subRubros, {
    nullable: true,
  })
  @JoinColumn({ name: 'id_rubro_padre' })
  rubroPadre: RubroArticulo | undefined;

  @OneToMany(() => RubroArticulo, (subRubro) => subRubro.rubroPadre)
  subRubros: RubroArticulo[];

  @OneToMany(() => ArticuloInsumo, (articulo) => articulo.rubroArticulo)
  articulosInsumo: ArticuloInsumo[];

  // Relación con sucursal
  @Column({ name: 'id_sucursal', nullable: true })
  idSucursal: string;

  @ManyToOne(() => Sucursal, (sucursal) => sucursal.rubrosArticulo, {
    nullable: true,
  })
  @JoinColumn({ name: 'id_sucursal' })
  sucursal: Sucursal;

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
