import { Base } from '../../API/BaseAPIInterface';
import { Pedido } from '../ClientSide/Pedido';
import { PedidoDto } from './Pedido';
import { ClienteDto } from '../../API/Types/cliente.types';
import { DomicilioDto } from '../../API/Types/domicilio.types'; // El domicilio del cliente en el momento de la factura

export interface Factura extends Base {
  fechaFacturacion: string;
  mpPaymentId: string | null;
  mpMerchantOrderId: string | null;
  mpPreferenceId: string | null;
  mpPaymentType: string | null;
  formaPago: string;
  totalVenta: number;
  pedido: Pedido;
  numeroFactura: number | null;
  medioDePago: string | null;
  fechaAlta: string;
  fechaModificacion: string | null;
  fechaBaja?: string | null;
}

// Estado de la factura, aunque muchas veces la factura se genera solo si el pago está confirmado.
export enum EstadoFactura {
  PENDIENTE = 'PENDIENTE', // Si se genera antes de confirmar el pago total
  PAGADA = 'PAGADA',
  ANULADA = 'ANULADA',
}

// Podría coincidir con FormaPago de Pedido, o ser más específico si la factura maneja otros detalles de pago.
export enum FormaPagoFactura {
  EFECTIVO = 'EFECTIVO',
  MERCADO_PAGO = 'MERCADO_PAGO',
  TARJETA_CREDITO = 'TARJETA_CREDITO', // Ejemplo
  TARJETA_DEBITO = 'TARJETA_DEBITO',   // Ejemplo
  TRANSFERENCIA = 'TRANSFERENCIA', // Ejemplo
}

// Similar a DetallePedidoDto, pero puede tener precios finales de factura y menos detalles de producto (solo lo necesario para la factura)
export interface DetalleFacturaDto {
  id: string;
  cantidad: number;
  subtotal: number; // Precio final en factura
  descripcionArticulo: string; // Denominación del artículo/menú en el momento de la factura
  precioUnitario: number; // Precio unitario en el momento de la factura
  // Podría incluir impuestos específicos por item si aplica
  articuloManufacturadoId?: string;
  menuId?: string;
  insumoId?: string;
  facturaId: string;
}

export interface FacturaDto {
  id: string;
  fechaFacturacion: string; // ISO Date string
  fechaAnulacion?: string; // ISO Date string, si se anula
  estado: EstadoFactura;
  totalVenta: number; // Monto final facturado
  formaPago: FormaPagoFactura; 
  pedidoId: string;
  pedido?: PedidoDto; // Información resumida del pedido o completa
  clienteId: string; // Para referencia y búsqueda
  cliente?: ClienteDto; // Datos del cliente en el momento de la factura
  domicilioCliente?: DomicilioDto; // Domicilio fiscal o de envío del cliente en el momento de la factura
  detallesFactura: DetalleFacturaDto[];
  
  // Datos fiscales y de la transacción (pueden variar mucho según el país/sistema)
  nroFactura?: string; // Número legal de la factura (ej: 0001-00001234)
  cae?: string; // Código de Autorización Electrónica (Argentina)
  fechaVencimientoCae?: string; // (Argentina)
  tipoFactura?: 'A' | 'B' | 'C' | 'E' | 'M'; // (Argentina)
  puntoVenta?: string;
  razonSocialComprador?: string;
  cuitComprador?: string;
  condicionIvaComprador?: string;
  
  // Información de pago de MercadoPago u otra pasarela
  mpPaymentId?: string;
  mpPreferenceId?: string;
  mpMerchantOrderId?: string;
  mpPaymentStatus?: string; // 'approved', 'pending', etc.
  mpPaymentStatusDetail?: string;

  createdAt: string;
  updatedAt: string;
}

// Generalmente, la creación de una factura está ligada a un pedidoId.
// El backend se encargaría de copiar/transformar los datos del pedido.
export interface CreateFacturaDto {
  pedidoId: string;
  formaPago: FormaPagoFactura; // Puede ser la misma del pedido o confirmarse/cambiarse al facturar
  // Otros campos podrían ser necesarios si la facturación requiere datos adicionales
  // que no están en el pedido o si se permiten ajustes.
  // Por ejemplo, si la dirección fiscal del cliente para la factura es diferente a la de envío.
  // clienteIdFactura?: string; // Si se permite facturar a un cliente diferente al del pedido (raro)
  // domicilioFiscal?: Partial<DomicilioDto>;
  // notasFactura?: string;
}

export interface AnularFacturaDto {
  motivoAnulacion: string;
  // Podría requerir confirmación o datos adicionales
}

export interface GetFacturasQueryDto {
  clienteId?: string;
  pedidoId?: string;
  estado?: EstadoFactura;
  fechaDesde?: string; // YYYY-MM-DD
  fechaHasta?: string; // YYYY-MM-DD
  formaPago?: FormaPagoFactura;
  nroFactura?: string;
  page?: number;
  limit?: number;
  sortBy?: string; // ej: 'fechaFacturacion', 'totalVenta'
  order?: 'ASC' | 'DESC';
}
