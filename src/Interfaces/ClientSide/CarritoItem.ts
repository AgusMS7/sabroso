import { ArticuloManufacturado } from '../ABM/ArticuloManufacturado';
import { PromocionProductoDto } from '../ABM/Promocion';
import { ArticuloInsumo } from '../ABM/ArticuloInsumo';

export interface ItemCarrito {
  id: string;
  tipo: 'ARTICULO' | 'PROMOCION' | 'INSUMO';
  denominacion: string;
  precio: number;
  cantidad: number;
  imagen?: string;
  observaciones?: string;

  // Para artículos manufacturados
  idArticuloManufacturado?: string;
  producto?: ArticuloManufacturado;

  // Para promociones
  idPromocion?: string;
  promocion?: PromocionProductoDto;
  esPromocion?: boolean;
  descuentoInfo?: {
    porcentaje: number;
    mensaje: string;
    ahorro: number;
  };
  detallesPromocion?: Array<{
    articulo: string;
    cantidad: number;
  }>;

  // Para insumos vendibles
  idArticuloInsumo?: string;
  insumo?: ArticuloInsumo;
}
