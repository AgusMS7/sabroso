import { ArticuloManufacturado } from '../ABM/ArticuloManufacturado';
import { PromocionProductoDto } from '../ABM/Promocion';

export interface ItemCarrito {
  id: string;
  tipo: 'ARTICULO' | 'PROMOCION';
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
}
