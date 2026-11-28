export enum EstadoDelivery {
  DISPONIBLE = 'DISPONIBLE',
  OCUPADO = 'OCUPADO',
  INACTIVO = 'INACTIVO',
}

export interface DeliveryDto {
  id: string;
  nombre: string;
  apellido: string;
  telefono: string;
  dni: string;
  email: string;
  estado: EstadoDelivery;
  vehiculo?: string;
  patente?: string;
  fechaInicio: Date | string;
  pedidoActualId?: string;
  usuario: {
    id: string;
    username: string;
    auth0Id: string;
  };
  fechaAlta: Date | string;
  fechaModificacion: Date | string;
}

export interface CreateDeliveryDto {
  nombre: string;
  apellido: string;
  telefono: string;
  dni: string;
  email: string;
  vehiculo?: string;
  patente?: string;
  fechaInicio: string;
  idUsuario: string;
}

export interface UpdateDeliveryDto {
  nombre?: string;
  apellido?: string;
  telefono?: string;
  dni?: string;
  email?: string;
  vehiculo?: string;
  patente?: string;
  fechaInicio?: string;
  estado?: EstadoDelivery;
  pedidoActualId?: string;
  idUsuario?: string;
}

export interface AsignarPedidoDeliveryDto {
  deliveryId: string;
  pedidoId: string;
}

export interface PedidoDeliveryDto {
  id: string;
  fechaPedido: string;
  horaEstimadaFinalizacion: string;
  total: number;
  estado: string;
  tipoEnvio: 'DELIVERY' | 'TAKE_AWAY';
  formaPago: string;
  cliente: {
    id: string;
    nombre: string;
    apellido: string;
    telefono: string;
    email: string;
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
  detalles: {
    id: string;
    cantidad: number;
    subtotal: number;
    articuloManufacturado?: {
      id: string;
      denominacion: string;
      descripcion?: string;
      precioVenta: number;
      urlImagen?: string;
    };
  }[];
  factura?: {
    id: string;
    formaPago: string;
    total: number;
    fechaFacturacion: string;
  };
} 