/**
 * Interfaces para la gestión de pedidos
 * Basado en la documentación de endpoints del backend
 */

// Enums para pedidos
export enum FormaPago {
  EFECTIVO = 'EFECTIVO',
  TARJETA = 'TARJETA',
  MERCADO_PAGO = 'MERCADO_PAGO'
}

export enum TipoEnvio {
  DELIVERY = 'DELIVERY',
  RETIRO_EN_LOCAL = 'RETIRO_EN_LOCAL'
}

export interface CreatePedidoDto {
  clienteId: string;
  domicilioId: string;
  tipoEnvio: TipoEnvio;
  formaPago: FormaPago;
  tiempoEstimado?: number;
  detalles: CreateDetallePedidoDto[];
}

export interface CreateDetallePedidoDto {
  cantidad: number;
  articuloManufacturadoId: string;
  subTotal: number;
}

export interface PedidoDto {
  id: string;
  fechaPedido: Date;
  estado: EstadoPedido;
  tipoEnvio: 'DELIVERY' | 'RETIRO_EN_LOCAL';
  formaPago: 'EFECTIVO' | 'TARJETA' | 'MERCADO_PAGO';
  total: number;
  tiempoEstimado: number;
  horaEstimadaFinalizacion?: Date;
  clienteId: string;
  domicilioId: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  detalles?: DetallePedidoDto[];
  cliente?: any;
  domicilio?: any;
}

export interface DetallePedidoDto {
  id: string;
  cantidad: number;
  subTotal: number;
  pedidoId: string;
  articuloManufacturadoId: string;
  articuloManufacturado?: any;
}

export interface AltaPedidoDto {
  clienteData: {
    nombre: string;
    apellido: string;
    telefono: string;
    email: string;
    auth0Id?: string;
  };
  domicilioData: {
    calle: string;
    numero: number;
    codigoPostal: string;
    localidad: string;
    numeroDpto?: number;
    pisoDpto?: number;
  };
  pedidoData: {
    tipoEnvio: 'DELIVERY' | 'RETIRO_EN_LOCAL';
    formaPago: 'EFECTIVO' | 'TARJETA' | 'MERCADO_PAGO';
    detalles: CreateDetallePedidoDto[];
  };
}

export enum EstadoPedido {
  PENDIENTE = 'PENDIENTE',
  PENDIENTE_PAGO = 'PENDIENTE_PAGO', 
  PAGADO = 'PAGADO',
  EN_COCINA = 'EN_COCINA',
  LISTO = 'LISTO',
  PENDIENTE_ENTREGA = 'PENDIENTE_ENTREGA',
  EN_CAMINO = 'EN_CAMINO',
  ENTREGADO = 'ENTREGADO',
  CANCELADO = 'CANCELADO',
  NOTA_CREDITO = 'NOTA_CREDITO'
}

export interface GetPedidosQueryDto {
  estado?: EstadoPedido;
  clienteId?: string;
  auth0Id?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  [key: string]: string | number | boolean | undefined; // Índice de firma para compatibilidad con QueryParams
  tipoEnvio?: 'DELIVERY' | 'RETIRO_EN_LOCAL';
  formaPago?: 'EFECTIVO' | 'TARJETA' | 'MERCADO_PAGO';
}

export interface UpdateEstadoPedidoDto {
  estado: EstadoPedido;
}

export interface UpdatePedidoDto {
  tipoEnvio?: 'DELIVERY' | 'RETIRO_EN_LOCAL';
  formaPago?: 'EFECTIVO' | 'TARJETA' | 'MERCADO_PAGO';
  tiempoEstimado?: number;
}
