import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import {
  FacturaDto,
  CreateFacturaDto,
  AnularFacturaDto,
  GetFacturasQueryDto,
} from '../../../Interfaces/ABM/Factura';

// Interfaz para la respuesta paginada de facturas
export interface PaginatedFacturasResponse {
  data: FacturaDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class FacturaService {
  private static baseUrl = `${backend_url}/facturas`; // Ajustar según el endpoint real del backend

  // Crear una nueva factura (generalmente a partir de un pedido)
  static async createFactura(facturaData: CreateFacturaDto): Promise<FacturaDto> {
    try {
      const response = await axios.post<FacturaDto>(this.baseUrl, facturaData, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Factura creada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al crear factura:', error.response?.data || error.message);
      notify(`Error al crear factura: ${error.response?.data?.message || error.message}`, 'error');
      throw error;
    }
  }

  // Obtener todas las facturas con filtros y paginación
  static async getFacturas(filters?: GetFacturasQueryDto): Promise<PaginatedFacturasResponse> {
    try {
      const response = await axios.get<PaginatedFacturasResponse>(this.baseUrl, { params: filters });
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al obtener facturas:', error.response?.data || error.message);
      notify(`Error al obtener facturas: ${error.message}`, 'error');
      throw error;
    }
  }

  // Obtener una factura por su ID
  static async getFacturaById(id: string): Promise<FacturaDto> {
    try {
      const response = await axios.get<FacturaDto>(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al obtener factura ${id}:`, error.response?.data || error.message);
      notify(`Error al obtener factura: ${error.message}`, 'error');
      throw error;
    }
  }

  // Obtener una factura por el ID del Pedido asociado
  static async getFacturaByPedidoId(pedidoId: string): Promise<FacturaDto | null> { // Puede que no exista factura para un pedido
    try {
      // El endpoint podría ser /facturas/by-pedido/{pedidoId} o un filtro /facturas?pedidoId={pedidoId}
      // Si es un filtro y puede devolver un array, tomamos el primero o esperamos que devuelva solo uno o error.
      const response = await axios.get<FacturaDto[]>(`${this.baseUrl}`, { params: { pedidoId: pedidoId, limit: 1 } });
      if (response.data && response.data.length > 0) {
        return response.data[0];
      }
      return null; // No se encontró factura para ese pedidoId
    } catch (err) {
      const error = err as AxiosError;
      // No notificar error si es un 404 esperado (factura no encontrada)
      if (error.response?.status !== 404) {
        console.error(`Error al obtener factura por pedidoId ${pedidoId}:`, error.response?.data || error.message);
        notify(`Error al buscar factura del pedido: ${error.message}`, 'error');
      }
      throw error;
    }
  }

  // Anular una factura
  static async anularFactura(id: string, anularData: AnularFacturaDto): Promise<FacturaDto> {
    try {
      // El backend podría tener un endpoint específico como POST /facturas/{id}/anular
      const response = await axios.post<FacturaDto>(`${this.baseUrl}/${id}/anular`, anularData, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Factura anulada correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al anular factura ${id}:`, error.response?.data || error.message);
      notify(`Error al anular factura: ${error.response?.data?.message || error.message}`, 'error');
      throw error;
    }
  }

  // Descargar PDF de la factura
  static async downloadFacturaPdf(id: string): Promise<Blob> {
    try {
      const response = await axios.get(`${this.baseUrl}/${id}/pdf`, {
        responseType: 'blob', // Importante para manejar la respuesta como un archivo binario
      });
      // No hay notificación de éxito aquí, se maneja en el componente que llama
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      console.error(`Error al descargar PDF de factura ${id}:`, error.response?.data || error.message);
      notify(`Error al descargar PDF: ${error.message}`, 'error');
      throw error;
    }
  }
}

export default FacturaService; 