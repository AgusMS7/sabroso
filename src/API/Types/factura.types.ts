/**
 * Interfaces para la gestión de facturas
 * Basado en la documentación de endpoints del backend
 */

import { FormaPago } from './pedido.types';

// Enums para facturas
export enum EstadoFactura {
  PENDIENTE = 'PENDIENTE',
  PAGADA = 'PAGADA',
  ANULADA = 'ANULADA',
  CREDITO = 'CREDITO'
}

export enum TipoFactura {
  VENTA = 'VENTA',
  NOTA_CREDITO = 'NOTA_CREDITO',
  NOTA_DEBITO = 'NOTA_DEBITO'
}

// Interfaces para facturas
export interface CreateFacturaDto {
  fechaFacturacion: string; // YYYY-MM-DD
  mpPreferenceId?: string;
  mpMerchantOrderId?: number;
  mpPaymentId?: number;
  mpPaymentType?: string;
  formaPago: FormaPago;
  totalVenta: number;
  pedidoId: string;
  observaciones?: string;
}

export interface FacturaDto {
  id: string;
  fechaFacturacion: Date;
  mpPreferenceId?: string;
  mpMerchantOrderId?: number;
  mpPaymentId?: number;
  mpPaymentType?: string;
  formaPago: FormaPago;
  totalVenta: number;
  estado?: EstadoFactura;
  tipo?: TipoFactura;
  numero?: string;
  observaciones?: string;
  pedidoId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  pedido?: {
    id: string;
    total: number;
    estado: string;
    cliente?: {
      id: string;
      nombre: string;
      apellido: string;
      email: string;
    };
  };
  detalles?: FacturaDetalleDto[];
}

export interface FacturaDetalleDto {
  id: string;
  cantidad: number;
  subtotal: number;
  subtotalCosto: number;
  articuloManufacturadoId?: string;
  articuloInsumoId?: string;
  articuloManufacturado?: {
    id: string;
    denominacion: string;
    precioVenta: number;
  };
  articuloInsumo?: {
    id: string;
    denominacion: string;
    precioVenta: number;
  };
}

// Nuevas interfaces para reportes y estadísticas
export interface EstadisticasFacturacion {
  periodo: {
    desde: Date;
    hasta: Date;
  };
  estadisticasBasicas: {
    totalFacturas: number;
    ingresosTotales: number;
    promedioFactura: number;
    facturaMinima: number;
    facturaMaxima: number;
  };
  facturacionPorFormaPago: Array<{
    formaPago: string;
    cantidad: number;
    total: number;
  }>;
  facturacionPorDia: Array<{
    fecha: string;
    cantidad: number;
    total: number;
  }>;
}

export interface RankingProductoFacturado {
  posicion: number;
  productoId: string;
  nombreProducto: string;
  cantidadFacturada: number;
  ingresosTotales: number;
  precioPromedio: number;
}

export interface ReporteFacturacion {
  facturas: FacturaDto[];
  total: number;
  estadisticas: EstadisticasFacturacion;
}

export interface MetricaPeriodo {
  periodo: string;
  cantidadFacturas: number;
  ingresosTotales: number;
  promedioFactura: number;
}

export interface TopCliente {
  posicion: number;
  clienteId: string;
  nombre: string;
  apellido: string;
  email: string;
  cantidadFacturas: number;
  totalFacturado: number;
  promedioFactura: number;
}

export interface DashboardFacturacion {
  estadisticas: EstadisticasFacturacion;
  rankingProductos: RankingProductoFacturado[];
  topClientes: TopCliente[];
  metricasDiarias: MetricaPeriodo[];
  periodo: {
    desde: Date;
    hasta: Date;
  };
}

// Interfaces para filtros
export interface FiltrosReporteFacturacion {
  fechaDesde?: string;
  fechaHasta?: string;
  formaPago?: FormaPago;
  estado?: EstadoFactura | string;
  clienteId?: string;
  limit?: number;
  offset?: number;
}

export interface FiltrosFecha {
  fechaDesde?: string;
  fechaHasta?: string;
}

// DTOs para solicitudes específicas
export interface AltaPedidoFacturaDto {
  mpPaymentId?: number;
  mpMerchantOrderId?: number;
  mpPreferenceId?: string;
  mpPaymentType?: string;
  formaPago: FormaPago;
}

export interface NotaCreditoDto {
  motivo?: string;
  observaciones?: string;
}

export interface AnularFacturaDto {
  motivo: string;
  observaciones?: string;
}

export interface GetFacturasQueryDto {
  estado?: EstadoFactura;
  fechaDesde?: string;
  fechaHasta?: string;
  clienteId?: string;
  formaPago?: FormaPago;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'ASC' | 'DESC';
}

// Respuestas paginadas - Estructura compatible con backend
export interface PaginatedFacturasResponse {
  data: FacturaDto[];
  meta: {
    totalItems: number;
    itemsPerPage: number;
    currentPage: number;
    totalPages: number;
  };
}

// Interfaces para análisis avanzado
export interface AnalisisFacturacion {
  tendenciaIngresos: 'SUBIENDO' | 'BAJANDO' | 'ESTABLE';
  porcentajeCambio: number;
  comparacionPeriodoAnterior: {
    ingresosPeriodoActual: number;
    ingresosPeriodoAnterior: number;
    diferencia: number;
    porcentajeCambio: number;
  };
  proyeccionMensual: number;
  mejorDiaVentas: {
    fecha: string;
    ingresos: number;
  };
  peorDiaVentas: {
    fecha: string;
    ingresos: number;
  };
}
