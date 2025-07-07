// filepath: c:\Users\leang\Desktop\Sabroso\sabroso-front\src\Interfaces\ClientSide\AltaPedidoDto.ts
export interface AltaPedidoDetalleDto {
  idArticuloManufacturado?: string;
  idArticuloInsumo?: string;
  idPromocion?: string;
  cantidad: number;
}

export interface AltaPedidoFacturaDto {
  formaPago: string; // Debería ser 'EFECTIVO' o 'MERCADO_PAGO' según el enum del backend
}

export interface AltaPedidoDto {
  auth0Id: string;
  tipoEnvio: string; // Debería ser 'DELIVERY' o 'TAKE_AWAY' según el enum del backend
  idDomicilioEntrega?: string;
  tiempoEstimadoFinalizacion: number;
  factura: AltaPedidoFacturaDto;
  productos: AltaPedidoDetalleDto[];
}
