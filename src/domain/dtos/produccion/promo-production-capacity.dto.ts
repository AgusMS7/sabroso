export interface PromoDetalleCapacidadDto {
  tipo: 'MANUFACTURADO' | 'INSUMO';
  idProducto: string;
  nombreProducto: string;
  cantidadPorPromocion: number;
  capacidadDisponible: number; // manufacturado: max produccion del manufacturado; insumo: stock actual
  maxPromocionesPorEsteDetalle: number;
  esLimitante: boolean;
}

export interface PromoProductionCapacityDto {
  promocionId: string;
  nombre: string;
  maxPromociones: number;
  puedeFabricarse: boolean;
  detalles: PromoDetalleCapacidadDto[];
  limitantes: string[];
  mensaje: string;
}
