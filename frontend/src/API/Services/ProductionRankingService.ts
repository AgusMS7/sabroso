import { apiService } from './ApiService';
import { notify } from '../../components/Toast/ToastAlert';

export interface ManufacturadoRankingItem {
  id: string;
  denominacion: string;
  cantidadVendida: number;
  precioVenta: number;
  costo: number;
  ventaTotal: number;
  costoTotal: number;
  utilidadTotal: number;
}

export interface PromocionRankingItem {
  id: string;
  nombre: string;
  cantidadVendida: number;
  ventaTotal: number;
}

export interface InsumoVendibleRankingItem {
  id: string;
  denominacion: string;
  cantidadVendida: number;
  ventaTotal: number;
}

export interface ProductionRankingResponse {
  sucursalId: string;
  periodo: { desde: string | null; hasta: string | null };
  manufacturados: ManufacturadoRankingItem[];
  promociones: PromocionRankingItem[];
  insumosVendibles: InsumoVendibleRankingItem[];
  generadoEn: string;
}

class ProductionRankingService {
  private endpoint = 'produccion/ranking';

  async getRankingBySucursal(sucursalId: string, desde: string, hasta: string): Promise<ProductionRankingResponse> {
    try {
      return await apiService.get(`${this.endpoint}/${sucursalId}`, { desde, hasta });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener ranking consolidado';
      notify(message, 'error');
      throw error;
    }
  }
}

export const productionRankingService = new ProductionRankingService();
export default productionRankingService;
