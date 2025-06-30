import { Base } from '../../API/BaseAPIInterface';
import { ArticuloInsumo } from '../ABM/ArticuloInsumo';
import { ArticuloManufacturado } from '../ABM/ArticuloManufacturado';

export interface DetallePedido {
  tipo?: 'ARTICULO' | 'PROMOCION';
  idArticuloManufacturado?: number | string | null | undefined;
  idPromocion?: string | null | undefined;
  cantidad: number;
  producto?: ArticuloManufacturado; // Producto completo (opcional)
  // Campos para promociones
  esPromocion?: boolean;
  promocion?: any; // PromocionProductoDto cuando esté disponible
  precioUnitario?: number;
  observaciones?: string;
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
