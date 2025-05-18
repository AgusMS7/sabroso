import { Base } from '../../API/BaseAPIInterface';
import { ArticuloInsumo } from '../ABM/ArticuloInsumo';
import { ArticuloManufacturado } from '../ABM/ArticuloManufacturado';

export interface DetallePedido {
  idArticuloManufacturado: number | string | null | undefined;
  cantidad: number;
  producto?: ArticuloManufacturado; // Producto completo (opcional)
}

export interface DetallePedidoComplete extends Base {
  denominacion: any;
  cantidad: number;
  subtotal: number;
  subtotalCosto: number;
  articuloInsumo: ArticuloInsumo | null;
  articuloManufacturado: ArticuloManufacturado | null;
  idPedido: number;
}
