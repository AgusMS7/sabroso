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
  A = 'A',
  B = 'B',
  C = 'C',
  NOTA_CREDITO = 'NOTA_CREDITO'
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
  precioUnitario: number;
  subtotal: number;
  descripcion: string;
  facturaId: string;
  articuloManufacturadoId?: string;
}

export interface UpdateFacturaDto extends Partial<CreateFacturaDto> {
  estado?: EstadoFactura;
}

export interface GetFacturasQueryDto {
  page?: number;
  limit?: number;
  estado?: EstadoFactura;
  formaPago?: FormaPago;
  fechaDesde?: string;
  fechaHasta?: string;
  clienteId?: string;
  pedidoId?: string;
  [key: string]: string | number | boolean | undefined; // Índice de firma para compatibilidad con QueryParams
}

export interface AltaPedidoFacturaDto {
  formaPago: FormaPago;
  observaciones?: string;
  pedidoId: string; // ID del pedido para el que se está generando la factura
}

export interface MercadoPagoDto {
  preferenceId: string;
  merchantOrderId?: number;
  paymentId?: number;
  paymentType?: string;
  status?: string;
}

export interface NotaCreditoDto {
  motivo: string;
  monto?: number;
  observaciones?: string;
}

export interface AnularFacturaDto {
  motivo: string;
  observaciones?: string;
}
