import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { RubroArticulo } from './rubro-articulo.entity';
import { UnidadMedida } from './unidad-medida.entity';
import { Base } from '../../common/bases/base.entity';
import { Articulo } from './articulo.entity';
import { DetalleArticuloManufacturado } from './detalle-articulo-manufacturado.entity';
import { Sucursal } from './sucursal.entity';

@Entity('articulo_insumo')
export class ArticuloInsumo extends Articulo {
  @Column({ name: 'url_imagen', type: 'text', nullable: true })
  urlImagen: string | null;

  @Column({
    name: 'precio_compra',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  precioCompra: number;

  @Column({
    name: 'stock_actual',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  stockActual: number;

  @Column({
    name: 'stock_minimo',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  stockMinimo: number;

  @Column({
    name: 'stock_maximo',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  stockMaximo?: number;

  @Column({ name: 'es_para_elaborar', type: 'boolean', default: false })
  esParaElaborar?: boolean;

  @Column({
    name: 'precio_venta',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  precioVenta?: number;

  @ManyToOne(() => UnidadMedida, { eager: true })
  @JoinColumn({ name: 'unidad_medida_id' })
  unidadMedida: UnidadMedida;

  @ManyToOne(() => RubroArticulo, { nullable: false, eager: true })
  @JoinColumn({ name: 'id_rubro_articulo' })
  rubroArticulo: RubroArticulo;

  @OneToMany(
    () => DetalleArticuloManufacturado,
    (detalle) => detalle.articuloInsumo,
  )
  detallesManufacturados: DetalleArticuloManufacturado[];

  // Relación con sucursal
  @Column({ name: 'id_sucursal', nullable: true })
  idSucursal: string;

  @ManyToOne(() => Sucursal, (sucursal) => sucursal.articulosInsumo, {
    nullable: true,
  })
  @JoinColumn({ name: 'id_sucursal' })
  sucursal: Sucursal;
}
