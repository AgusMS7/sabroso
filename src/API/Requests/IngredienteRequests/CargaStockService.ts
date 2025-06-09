import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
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
  private static baseUrl = `${backend_url}/articulos-insumo`;

  static async cargarStock(articuloInsumoId: string, data: CreateCargaStockDto): Promise<CargaStockResponseDto> {
    try {
      const response = await axios.post<CargaStockResponseDto>(`${this.baseUrl}/${articuloInsumoId}/cargar-stock`, data, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Stock cargado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = (error.response?.data as { message?: string })?.message || error.message || 'Error al cargar stock';
      console.error('Error al cargar stock:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async obtenerHistorialCargas(): Promise<{ data: CargaStockResponseDto[] }> {
    try {
      const response = await axios.get<{ data: CargaStockResponseDto[] }>(`${backend_url}/carga-stock-insumo`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al obtener historial de cargas';
      console.error('Error al obtener historial:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  static async obtenerCargaPorId(id: string): Promise<CargaStockResponseDto> {
    try {
      const response = await axios.get<CargaStockResponseDto>(`${backend_url}/carga-stock-insumo/${id}`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al obtener carga de stock';
      console.error('Error al obtener carga:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }
}

export default CargaStockService; 