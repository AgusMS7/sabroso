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
  TAKE_AWAY = 'TAKE_AWAY'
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
  tipoEnvio: 'DELIVERY' | 'TAKE_AWAY';
  formaPago: 'EFECTIVO' | 'TARJETA' | 'MERCADO_PAGO';
  total: number;
  tiempoEstimado: number;
  horaEstimadaFinalizacion?: Date;
  clienteId: string;
  domicilioId: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  deletedAt?: Date | string;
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
    tipoEnvio: 'DELIVERY' | 'TAKE_AWAY';
    formaPago: 'EFECTIVO' | 'TARJETA' | 'MERCADO_PAGO';
    detalles: CreateDetallePedidoDto[];
  };
}

export enum EstadoPedido {
  PENDIENTE_PAGO = 'PENDIENTE_PAGO', 
  PAGADO = 'PAGADO',
  PREPARACION = 'PREPARACION',
  PENDIENTE_ENTREGA = 'PENDIENTE_ENTREGA',
  EN_CAMINO = 'EN_CAMINO',
  CANCELADO = 'CANCELADO',
  NOTA_CREDITO = 'NOTA_CREDITO',
  COMPLETADO = 'COMPLETADO'
}

export interface GetPedidosQueryDto {
  estado?: EstadoPedido;
  clienteId?: string;
  auth0Id?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  [key: string]: string | number | boolean | undefined; // Índice de firma para compatibilidad con QueryParams
  tipoEnvio?: 'DELIVERY' | 'TAKE_AWAY';
  formaPago?: 'EFECTIVO' | 'TARJETA' | 'MERCADO_PAGO';
}

export interface UpdateEstadoPedidoDto {
  estado: EstadoPedido;
}

export interface UpdatePedidoDto {
  tipoEnvio?: 'DELIVERY' | 'TAKE_AWAY';
  formaPago?: 'EFECTIVO' | 'TARJETA' | 'MERCADO_PAGO';
  tiempoEstimado?: number;
}

// Interfaces para el sistema de cajero
export interface PedidoCompleto {
  id: string;
  fechaPedido: string;
  estado: string;
  tipoEnvio: 'DELIVERY' | 'TAKE_AWAY';
  formaPago: string;
  total: number | string;
  tiempoEstimadoFinalizacion?: number;
  horaEstimadaFinalizacion: string;
  cliente: {
    id: string;
    nombre: string;
    apellido: string;
    email: string;
    telefono: string;
  };
  domicilioEntrega?: {
    id: string;
    calle: string;
    numero: number;
    localidad: string;
    codigoPostal: string;
    pisoDpto?: number;
    numeroDpto?: number;
  };
  factura?: {
    id: string;
    formaPago: string;
    total: number;
    fechaFacturacion: string;
  };
  detalles: {
    id: string;
    cantidad: number;
    subtotal: number | string;
    subtotalCosto: number | string;
    tipoProducto?: 'ARTICULO_MANUFACTURADO' | 'ARTICULO_INSUMO' | 'PROMOCION';
    articuloManufacturado?: {
      id: string;
      denominacion: string;
      descripcion?: string;
      precioVenta: number | string;
      urlImagen?: string;
    };
    articuloInsumo?: {
      id: string;
      denominacion: string;
      precioCompra: number | string;
      precioVenta?: number | string;
      urlImagen?: string;
    };
    promocion?: {
      id: string;
      denominacion: string;
      precioPromocional: number | string;
      urlImagen?: string;
    };
  }[];
  // Información de la sucursal asociada al pedido (relación del backend)
  sucursal?: {
    id: string;
    nombre: string;
    horarioApertura?: string;
    horarioCierre?: string;
    empresa?: {
      id?: string;
      nombre?: string;
    };
    domicilio?: {
      calle?: string;
      numero?: number;
      localidad?: string;
      codigoPostal?: string;
    };
  };
}
