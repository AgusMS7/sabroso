import { DomicilioDto } from './Domicilio'; // Asumiendo que existe esta interfaz
import { ClienteDto } from './Cliente'; // Asumiendo que existe esta interfaz
import { ArticuloManufacturadoDto } from './ArticuloManufacturado'; // Asumiendo que existe
import { InsumoDto } from './Insumo'; // Asumiendo que existe
import { MenuDto } from './Menu'; // Asumiendo que existe

export enum EstadoPedido {
  PENDIENTE_PAGO = 'PENDIENTE_PAGO',
  PAGADO = 'PAGADO',
  PREPARACION = 'PREPARACION',
  PENDIENTE_ENTREGA = 'PENDIENTE_ENTREGA',
  EN_CAMINO = 'EN_CAMINO',
  ENTREGADO = 'ENTREGADO',
  CANCELADO = 'CANCELADO',
  RECHAZADO = 'RECHAZADO', // Añadido por si el local rechaza el pedido
}

export enum TipoEnvio {
  DELIVERY = 'DELIVERY',
  TAKE_AWAY = 'TAKE_AWAY',
}

export enum FormaPago {
  EFECTIVO = 'EFECTIVO',
  MERCADO_PAGO = 'MERCADO_PAGO',
  // Otros métodos de pago podrían ir aquí
}

export interface DetallePedidoDto {
  id: string;
  cantidad: number;
  subtotal: number;
  subtotalCosto?: number; // Campo adicional para el endpoint completo
  articuloManufacturadoId?: string; 
  articuloManufacturado?: ArticuloManufacturadoDto; // O solo nombre/precio
  insumoId?: string;
  insumo?: InsumoDto; // Para casos donde se venda un insumo directamente (raro pero posible)
  menuId?: string;
  menu?: MenuDto; // Si un menú completo se añade como un item
  // Podría tener campos adicionales como precioUnitarioOriginal, descuentosAplicados, etc.
  pedidoId?: string; // Opcional para compatibilidad
}

export interface PedidoDto {
  id: string;
  fechaPedido: string; // ISO Date string
  horaEstimadaFinalizacion?: string; // ISO Date string o solo hora HH:mm
  total: number;
  totalCosto: number;
  estado: EstadoPedido;
  tipoEnvio: TipoEnvio;
  formaPago: FormaPago;
  domicilioId?: string;
  domicilio?: DomicilioDto;
  clienteId: string;
  cliente?: ClienteDto;
  // empleadoId?: string; // Quién tomó/procesó el pedido en el local
  // empleado?: EmpleadoDto;
  facturaId?: string;
  // factura?: FacturaDto; 
  detallesPedido?: DetallePedidoDto[];
  detalles?: DetallePedidoDto[]; // Propiedad alternativa para el endpoint completo
  createdAt: string; // ISO Date string
  updatedAt: string; // ISO Date string
  deletedAt?: string; // ISO Date string (para soft delete)
  // Campos adicionales según el backend:
  // nroPedido?: string; // Número de pedido visible para el cliente/local
  // notas?: string; // Notas del cliente para el pedido
  // auth0Id?: string; // Si se relaciona directamente con el usuario de Auth0
}

export interface CreateDetallePedidoDto {
  cantidad: number;
  articuloManufacturadoId?: string;
  insumoId?: string;
  menuId?: string;
  // No se envía subtotal, se calcula en backend
}

export interface CreatePedidoDto {
  // auth0Id?: string; // O se obtiene del token en backend
  clienteId?: string; // Si el cliente ya existe
  // Si el cliente no existe o es anónimo, se pueden pasar datos del cliente aquí
  // nombreCliente?: string;
  // telefonoCliente?: string;
  // emailCliente?: string;
  tipoEnvio: TipoEnvio;
  formaPago: FormaPago;
  domicilioId?: string; // Requerido si tipoEnvio es DELIVERY y el cliente tiene domicilios
  // O se pueden pasar datos del domicilio aquí si es nuevo o no está asociado al cliente
  // calle?: string;
  // numero?: string;
  // localidad?: string;
  detalles: CreateDetallePedidoDto[];
  // total y totalCosto se calculan en backend
  // estado inicial se define en backend (ej: PENDIENTE_PAGO o PREPARACION)
  // fechaPedido y horaEstimadaFinalizacion se pueden generar en backend
  notas?: string;
}

export interface UpdatePedidoDto {
  estado?: EstadoPedido;
  horaEstimadaFinalizacion?: string; // ISO Date string o HH:mm
  domicilioId?: string;
  tipoEnvio?: TipoEnvio;
  formaPago?: FormaPago;
  // No se deberían poder modificar los detalles, total, cliente, etc. fácilmente.
  // Para modificar detalles, se cancelarían items y se añadirían nuevos (más complejo)
  // o se cancela el pedido y se crea uno nuevo.
}

export interface UpdateEstadoPedidoDto {
  estado: EstadoPedido;
  // Podría incluir hora de cambio de estado o empleado que lo realizó
}

export interface GetPedidosQueryDto {
  clienteId?: string;
  estado?: EstadoPedido;
  fechaDesde?: string; // YYYY-MM-DD
  fechaHasta?: string; // YYYY-MM-DD
  tipoEnvio?: TipoEnvio;
  formaPago?: FormaPago;
  page?: number;
  limit?: number;
  sortBy?: string; // ej: 'fechaPedido', 'total'
  order?: 'ASC' | 'DESC';
} 