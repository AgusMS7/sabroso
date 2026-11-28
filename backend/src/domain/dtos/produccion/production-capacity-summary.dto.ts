import { PromoProductionCapacityDto } from './promo-production-capacity.dto';
import { InsumoVendibleCapacityDto } from './insumo-vendible-capacity.dto';

export interface ManufacturadoCapacityItemDto {
  id: string;
  denominacion: string;
  maxProduccion: number;
  puedeSerFabricado: boolean;
  mensaje: string;
}

export interface ProductionCapacitySummaryDto {
  manufacturados: {
    total: number;
    fabricables: number;
    noFabricables: number;
    porcentajeFabricable: number;
    items: ManufacturadoCapacityItemDto[];
  };
  promociones: {
    total: number;
    fabricables: number;
    noFabricables: number;
    porcentajeFabricable: number;
    items: PromoProductionCapacityDto[];
  };
  insumosVendibles: {
    total: number;
    criticos: number;
    porcentajeCriticos: number;
    items: InsumoVendibleCapacityDto[];
  };
}
