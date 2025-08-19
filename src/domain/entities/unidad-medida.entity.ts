import { Base } from '../../common/bases/base.entity';
import {
  Entity,
  Column,
  OneToMany,
} from 'typeorm';
import { ArticuloInsumo } from './articulo-insumo.entity';

@Entity('unidad_medida')
export class UnidadMedida extends Base {
  @Column({ length: 255, nullable: false })
  denominacion: string;

  @Column({ length: 25, nullable: false })
  abreviatura: string;

  @Column({ default: true })
  activa: boolean;

  @OneToMany(() => ArticuloInsumo, (articulo) => articulo.unidadMedida)
  articulosInsumo: ArticuloInsumo[];
}
