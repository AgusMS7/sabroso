import { apiService } from './ApiService';
import { notify } from '../../components/Toast/ToastAlert';

export interface ManufacturadoCapacityItemDto {
  id: string;
  denominacion: string;
  maxProduccion: number;
  puedeSerFabricado: boolean;
  mensaje: string;
}

export interface PromoDetalleCapacidadDto {
  tipo: 'MANUFACTURADO' | 'INSUMO';
  idProducto: string;
  nombreProducto: string;
  cantidadPorPromocion: number;
  capacidadDisponible: number;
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

export interface InsumoVendibleCapacityDto {
  id: string;
  denominacion: string;
  stockActual: number;
  stockMinimo: number;
  stockMaximo: number | null;
  unidadMedida: string;
  esCritico: boolean;
}

export interface ProductionSummaryResponse {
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
  generadoEn: string;
}

class ProductionSummaryService {
  private endpoint = 'produccion/capacidad';

  async getSummaryBySucursal(sucursalId: string): Promise<ProductionSummaryResponse> {
    try {
      return await apiService.get(`${this.endpoint}/${sucursalId}`);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener resumen de producción';
      notify(message, 'error');
      throw error;
    }
  }
}

export const productionSummaryService = new ProductionSummaryService();
export default productionSummaryService;
