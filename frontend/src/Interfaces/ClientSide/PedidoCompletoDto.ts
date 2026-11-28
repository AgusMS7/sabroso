export interface ArticuloManufacturadoEnDetalle {
  id: string;
  denominacion: string;
  precioVenta: number;
  urlImagen?: string;
}

export interface ArticuloInsumoEnDetalle {
  id: string;
  denominacion: string;
  precioCompra: number;
  urlImagen?: string;
}

export interface PromocionEnDetalle {
  id: string;
  denominacion: string;
  precioPromocional: number;
  urlImagen?: string;
}

export interface DetallePedidoEnCompleto {
  id: string;
  cantidad: number;
  subtotal: number;
  articuloManufacturado?: ArticuloManufacturadoEnDetalle;
  articuloInsumo?: ArticuloInsumoEnDetalle;
  promocion?: PromocionEnDetalle;
}

export interface ClienteEnCompleto {
  id: string;
  nombre?: string;
  apellido?: string;
  email?: string;
  telefono?: string;
}

export interface DomicilioEnCompleto {
  id: string;
  calle?: string;
  numero?: number;
  localidad?: string;
  codigoPostal?: string;
  numeroDpto?: number;
  pisoDpto?: number;
  direccionCompleta?: string; // Dirección formateada completa generada por el backend
}

export interface SucursalEnCompleto {
  id: string;
  nombre: string;
  horarioApertura: string;
  horarioCierre: string;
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
}

export interface PedidoCompletoDto {
  id: string;
  estado: string;
  total: number;
  fechaPedido: string;
  horaEstimadaFinalizacion?: string;
  tipoEnvio: string;
  formaPago: string;
  cliente?: ClienteEnCompleto;
  domicilioEntrega?: DomicilioEnCompleto;
  sucursal?: SucursalEnCompleto;
  detalles: DetallePedidoEnCompleto[];
}
