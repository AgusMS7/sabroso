import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Base } from '../../common/bases/base.entity';
import { Empresa } from './empresa.entity';
import { Promocion } from './promocion.entity';
import { DomicilioSucursal } from './domicilio-sucursal.entity';
import { Categoria } from './categoria.entity';
import { RubroArticulo } from './rubro-articulo.entity';
import { ArticuloInsumo } from './articulo-insumo.entity';
import { ArticuloManufacturado } from './articulo-manufacturado.entity';
import { CargaStockInsumo } from './carga-stock-insumo.entity';
import { Pedido } from './pedido.entity';
import { Menu } from './menu.entity';

@Entity('sucursal')
export class Sucursal extends Base {
  @Column({ length: 255, nullable: false })
  nombre: string;

  @Column({ type: 'time', name: 'horario_apertura', nullable: false })
  horarioApertura: string;

  @Column({ type: 'time', name: 'horario_cierre', nullable: false })
  horarioCierre: string;

  @Column({ default: true })
  activa: boolean;

  @Column({ name: 'id_empresa', nullable: false })
  idEmpresa: string;

  @ManyToOne(() => Empresa, (empresa) => empresa.sucursales, {
    nullable: false,
  })
  @JoinColumn({ name: 'id_empresa' })
  empresa: Empresa;

  @OneToMany(() => DomicilioSucursal, (domicilio) => domicilio.sucursal)
  domicilios: DomicilioSucursal[];

  @OneToMany(() => Promocion, (promocion) => promocion.sucursal)
  promociones: Promocion[];

  @OneToMany(() => Menu, (menu) => menu.sucursal)
  menus: Menu[];

  @OneToMany(() => Categoria, (categoria) => categoria.sucursal)
  categorias: Categoria[];

  @OneToMany(() => RubroArticulo, (rubro) => rubro.sucursal)
  rubrosArticulo: RubroArticulo[];

  @OneToMany(() => ArticuloInsumo, (insumo) => insumo.sucursal)
  articulosInsumo: ArticuloInsumo[];

  @OneToMany(
    () => ArticuloManufacturado,
    (manufacturado) => manufacturado.sucursal,
  )
  articulosManufacturados: ArticuloManufacturado[];

  @OneToMany(() => CargaStockInsumo, (carga) => carga.sucursal)
  cargasStock: CargaStockInsumo[];

  @OneToMany(() => Pedido, (pedido) => pedido.sucursal)
  pedidos: Pedido[];
}
