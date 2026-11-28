import CartConstants from '../../Utils/Constants/CartConstants';
import { Domicilio } from '../ClientSide/Domicilio';
import { Pedido } from '../ClientSide/Pedido';
import { RubroArticulo } from './RubroArticulo';
import { DetalleProducto } from './DetalleProducto';
import { ArticuloInsumo } from './ArticuloInsumo';
import { ArticuloManufacturado } from './ArticuloManufacturado';
import { UnidadDeMedida } from './UnidadDeMedida';

export const base_category = {
  denominacion: null,
  rubroPadre: null,
  idRubroPadre: null,
  subRubros: null,
} as unknown as RubroArticulo;

export const base_unidad = {
  denominacion: null,
  abreviatura: null,
  activa: true,
} as unknown as UnidadDeMedida;

export const base_detalle_producto = {
  cantidad: null,
  idArticuloInsumo: null,
  idArticuloManufacturado: null,
} as unknown as DetalleProducto;

export const base_product = {
  denominacion: null,
  descripcion: null,
  urlImagen: null,
  precioVenta: null,
  tiempoEstimadoCocina: null,
  categoriaId: null,
} as unknown as ArticuloManufacturado;

export const base_ingredient = {
  denominacion: null,
  urlImagen: null,
  precioCompra: null,
  stockActual: null,
  stockMinimo: null,
  unidadMedida: null,
  rubroArticulo: null,
  idUnidadMedida: null,
  idRubroArticulo: null,
} as unknown as ArticuloInsumo;

export const base_domicilio = {
  id: null,
  calle: null,
  numero: null,
  localidad: null,
  codigoPostal: null,
} as unknown as Domicilio;
export const base_pedido = {
  id: null,
  total: 0,
  tipoEnvio: CartConstants.RETIRO_EN_LOCAL,
  idDomicilioEntrega: 0,
  auth0Id: undefined,
  tiempoEstimadoFinalizacion: 0,
  productos: null,
  medioDePago: CartConstants.EFECTIVO,
  validated: false,
} as unknown as Pedido;
