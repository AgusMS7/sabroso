import { Base } from '../../API/BaseAPIInterface';
import { ArticuloInsumo } from '../ABM/ArticuloInsumo';
import { ArticuloManufacturado } from '../ABM/ArticuloManufacturado';

// Enum para tipos de productos en el carrito
export enum TipoProductoCarrito {
  ARTICULO_MANUFACTURADO = 'ARTICULO_MANUFACTURADO',
  ARTICULO_INSUMO = 'ARTICULO_INSUMO',
  PROMOCION = 'PROMOCION'
}

// Interfaz mejorada para ítems del carrito
export interface ItemCarrito {
  tipo: TipoProductoCarrito;
  idProducto: string;
  cantidad: number;
  precioUnitario?: number;
  observaciones?: string;
}

// Interfaz para carrito unificado
export interface CarritoUnificado {
  items: ItemCarrito[];
  observacionesGenerales?: string;
}

// Interfaz para respuesta de validación de carrito
export interface ValidacionCarrito {
  esValido: boolean;
  total: number;
  totalCosto: number;
  cantidadItems: number;
  errores: string[];
  advertencias: string[];
  itemsDetalle: ItemCarritoDetalle[];
}

// Interfaz para detalle de ítem validado
export interface ItemCarritoDetalle {
  tipo: TipoProductoCarrito;
  idProducto: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  subtotalCosto: number;
  hayStock: boolean;
  observaciones?: string;
  errores: string[];
  advertencias: string[];
}

// Interfaz para crear pedido desde carrito
export interface AltaPedidoDesdeCarrito {
  auth0Id: string;
  tipoEnvio: 'DELIVERY' | 'TAKE_AWAY';
  idDomicilioEntrega?: string;
  tiempoEstimadoFinalizacion: number;
  factura: {
    formaPago: string;
    datosAdicionales?: any;
  };
  carrito: CarritoUnificado;
}

// ================================
// INTERFACES LEGACY (mantener por compatibilidad)
// ================================

export interface DetallePedido {
  tipo?: 'ARTICULO' | 'PROMOCION' | 'INSUMO';
  idArticuloManufacturado?: number | string | null | undefined;
  idPromocion?: string | null | undefined;
  idArticuloInsumo?: string | null | undefined;
  cantidad: number;
  producto?: ArticuloManufacturado; // Producto completo (opcional)
  insumo?: ArticuloInsumo;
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
  tipoProducto?: 'ARTICULO_MANUFACTURADO' | 'ARTICULO_INSUMO' | 'PROMOCION';
  articuloInsumo: ArticuloInsumo | null;
  articuloManufacturado: ArticuloManufacturado | null;
  promocion?: {
    id: string;
    denominacion: string;
    precioPromocional: number;
    urlImagen?: string;
  } | null;
  idPedido: number;
}
