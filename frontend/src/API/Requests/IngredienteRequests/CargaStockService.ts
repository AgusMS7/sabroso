/**
 * Servicio para la gestión de carga de stock de insumos
 * ✅ MIGRADO PARA USAR APISERVICE CON HEADERS X-SUCURSAL-ID AUTOMÁTICOS
 */
import { apiService } from '../../Services/ApiService';
import { notify } from '../../../components/Toast/ToastAlert';

export interface CreateCargaStockDto {
  cantidad: number;
  precioCompraMomento: number;
}

export interface CargaStockResponseDto {
  id: string;
  cantidad: number;
  precioCompraMomento: number;
  articuloInsumoId: string;
  articuloInsumo: {
    id: string;
    denominacion: string;
    stockActual: number;
    stockMinimo: number;
    precioCompra: number;
  };
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export class CargaStockService {
  private static endpoint = 'articulos-insumo';
  private static cargaStockEndpoint = 'carga-stock-insumo';

  /**
   * ✅ MIGRADO - Cargar stock de un insumo
   */
  static async cargarStock(articuloInsumoId: string, data: CreateCargaStockDto): Promise<CargaStockResponseDto> {
    try {
      console.log('🚀 Frontend CARGAR STOCK - articuloInsumoId:', articuloInsumoId, 'Datos:', data);

      const response = await apiService.post<CargaStockResponseDto>(
        `${this.endpoint}/${articuloInsumoId}/cargar-stock`,
        data
      );

      console.log('✅ Respuesta del backend CARGAR STOCK:', response);
      notify('Stock cargado correctamente', 'success');
      return response;
    } catch (error: any) {
      console.error('❌ Error al cargar stock:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al cargar stock';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ MIGRADO - Obtener historial de cargas
   */
  static async obtenerHistorialCargas(): Promise<{ data: CargaStockResponseDto[] }> {
    try {
      console.log('🔍 Frontend GET HISTORIAL CARGAS');

      const response = await apiService.get<{ data: CargaStockResponseDto[] }>(
        this.cargaStockEndpoint
      );

      console.log('✅ Historial de cargas obtenido:', response);
      return response;
    } catch (error: any) {
      console.error('❌ Error al obtener historial de cargas:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener historial de cargas';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * ✅ MIGRADO - Obtener carga por ID
   */
  static async obtenerCargaPorId(id: string): Promise<CargaStockResponseDto> {
    try {
      console.log('🔍 Frontend GET CARGA POR ID - ID:', id);

      const response = await apiService.get<CargaStockResponseDto>(
        `${this.cargaStockEndpoint}/${id}`
      );

      console.log('✅ Carga obtenida por ID:', response);
      return response;
    } catch (error: any) {
      console.error('❌ Error al obtener carga por ID:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const message = error.response?.data?.message || 'Error al obtener carga de stock';
      notify(message, 'error');
      throw error;
    }
  }
}

export default CargaStockService;
