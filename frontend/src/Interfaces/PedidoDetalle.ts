/**
 * Interfaces para el sistema de visualización de detalles de pedido
 * Soporte completo para artículos manufacturados, insumos y promociones
 */

export enum TipoProductoPedido {
  ARTICULO_MANUFACTURADO = 'ARTICULO_MANUFACTURADO',
  ARTICULO_INSUMO = 'ARTICULO_INSUMO',
  PROMOCION = 'PROMOCION'
}

// Interfaces base para cada tipo de producto en detalle
export interface ArticuloEnDetalle {
  id: string;
  denominacion: string;
  precioVenta: number;
  urlImagen?: string;
}

export interface InsumoEnDetalle {
  id: string;
  denominacion: string;
  precioCompra: number;
  unidadMedida?: string;
}

export interface PromocionEnDetalle {
  id: string;
  denominacion: string;
  precioPromocional: number;
  urlImagen?: string;
  descripcion?: string;
  detalles?: DetalleProductoPromocion[];
}

export interface DetalleProductoPromocion {
  cantidad: number;
  articuloManufacturado?: {
    id: string;
    denominacion: string;
    precioVenta: string;
  };
  articuloInsumo?: {
    id: string;
    denominacion: string;
    precioCompra: string;
  };
}

// Interface principal para detalle de pedido
export interface DetallePedidoCompleto {
  id: string;
  cantidad: number;
  subtotal: number;
  subtotalCosto?: number;
  tipoProducto?: TipoProductoPedido;
  
  // Productos asociados (solo uno será definido)
  articuloManufacturado?: ArticuloEnDetalle;
  articuloInsumo?: InsumoEnDetalle;
  promocion?: PromocionEnDetalle;
  
  // Propiedades computadas para facilitar el uso
  nombreProducto: string;
  precioUnitario: number;
  imagenUrl: string | null;
  tipoProductoLegible: string;
}

// Interface para filtros de búsqueda
export interface FiltrosDetallePedido {
  tipoProducto?: TipoProductoPedido[];
  nombreProducto?: string;
  rangoPrecios?: {
    min: number;
    max: number;
  };
  cantidadMinima?: number;
}

// Interface para estadísticas de pedido
export interface EstadisticasPedido {
  totalArticulosManufacturados: number;
  totalInsumos: number;
  totalPromociones: number;
  totalItems: number;
  totalValor: number;
  promedioPrecios: number;
  productoMasCaro: DetallePedidoCompleto | null;
  productoMasBarato: DetallePedidoCompleto | null;
}

// Interface para el resumen del pedido
export interface ResumenPedido {
  id: string;
  fechaPedido: string;
  total: number;
  estado: string;
  tipoEnvio: string;
  cantidadItems: number;
  detalles: DetallePedidoCompleto[];
  estadisticas: EstadisticasPedido;
}
