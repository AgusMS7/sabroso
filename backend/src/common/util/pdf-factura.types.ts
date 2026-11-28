/**
 * Tipos compartidos para la generación de PDFs de factura.
 * Describen la factura serializada con sus relaciones (pedido, cliente,
 * sucursal, empresa y detalles). Los campos que la entidad garantiza son
 * requeridos; las relaciones opcionales quedan opcionales.
 */

export interface PdfEmpresa {
  nombre?: string;
  razonSocial?: string;
  descripcion?: string;
  telefono?: string;
  email?: string;
  sitioWeb?: string;
}

export interface PdfDomicilio {
  calle?: string;
  numero?: string | number;
  localidad?: string;
  codigoPostal?: string;
  pisoDpto?: string | number;
  numeroDpto?: string | number;
}

export interface PdfCliente {
  id: string;
  nombre: string;
  apellido?: string;
  email?: string;
  telefono?: string;
}

export interface PdfSucursal {
  id?: string;
  nombre: string;
  horarioApertura: string;
  horarioCierre: string;
  empresa?: PdfEmpresa;
  domicilio?: PdfDomicilio;
  domicilios?: PdfDomicilio[];
}

export interface PdfDetallePedido {
  cantidad: number;
  subtotal: number;
  articuloManufacturado?: {
    denominacion?: string;
    precioVenta?: number;
    descripcion?: string;
  };
  articuloInsumo?: {
    denominacion?: string;
    precioVenta?: number;
    descripcion?: string;
  };
}

export interface PdfDetalleFactura {
  cantidad: number;
  subtotal: number;
  precioUnitario: number;
  descripcionArticulo: string;
}

export interface PdfPedido {
  id: string;
  fechaPedido: string | Date;
  tipoEnvio: string;
  estado: string;
  total?: number;
  cliente?: PdfCliente;
  sucursal?: PdfSucursal;
  domicilioEntrega?: PdfDomicilio;
  detallesPedido?: PdfDetallePedido[];
}

export interface PdfFacturaData {
  id: string;
  fechaFacturacion: string | Date;
  totalVenta: number;
  estado: string;
  formaPago: string;
  mpPaymentId?: string | number;
  mpPaymentType?: string;
  cliente?: PdfCliente;
  sucursal?: PdfSucursal;
  detallesFactura?: PdfDetalleFactura[];
  pedido?: PdfPedido;
}
