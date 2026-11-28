/**
 * Servicio de Facturas - Versión Simplificada y Funcional
 * Reemplaza todos los servicios previos conflictivos
 */

import axios, { AxiosResponse } from 'axios';
import { API_URL } from '../Utils/Config';
import { DashboardFacturacion } from '../API/Types/factura.types';

// ================================
// TIPOS E INTERFACES
// ================================

export enum EstadoFactura {
  PENDIENTE = 'PENDIENTE',
  PAGADA = 'PAGADA',
  ANULADA = 'ANULADA',
  CREDITO = 'CREDITO'
}

export enum FormaPago {
  EFECTIVO = 'EFECTIVO',
  MERCADOPAGO = 'MERCADOPAGO',
  CREDITO = 'CREDITO',
  DEBITO = 'DEBITO'
}

export interface FacturaDto {
  id: string;
  fechaFacturacion: string;
  formaPago: FormaPago;
  totalVenta: number;
  estado: EstadoFactura;
  pedidoId: string;
  nroFactura?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  
  // Información de MercadoPago
  mpPaymentId?: number;
  mpMerchantOrderId?: number;
  mpPreferenceId?: string;
  mpPaymentType?: string;
  
  // Relaciones completas
  pedido?: {
    id: string;
    fechaPedido: string;
    total: number;
    estado: string;
    tipoEnvio: string;
    horaEstimadaFinalizacion?: string;
    tiempoEstimadoFinalizacion?: number;
    sucursal?: {
      id: string;
      nombre: string;
      horarioApertura?: string;
      horarioCierre?: string;
      empresa?: {
        id?: string;
        nombre?: string;
      };
      domicilio?: {
        calle?: string;
        numero?: number;
        localidad?: string;
        codigoPostal?: string;
      };
    };
    cliente?: {
      id: string;
      nombre: string;
      apellido: string;
      email: string;
      telefono?: string;
    };
    domicilioEntrega?: {
      id: string;
      calle: string;
      numero: number;
      localidad: string;
      codigoPostal?: string;
      pisoDpto?: number;
      numeroDpto?: number;
    };
    detallesPedido?: Array<{
      id: string;
      cantidad: number;
      subtotal: number;
      subtotalCosto: number;
      articuloManufacturado?: {
        id: string;
        denominacion: string;
        descripcion?: string;
        precioVenta: number;
        urlImagen?: string;
      };
      articuloInsumo?: {
        id: string;
        denominacion: string;
        precioVenta: number;
      };
    }>;
  };
  
  // Para compatibilidad con el frontend
  cliente?: {
    id: string;
    nombre: string;
    apellido: string;
    email?: string;
    telefono?: string;
  };
  clienteId?: string;
  
  // Detalles de factura (si existen)
  detallesFactura?: Array<{
    id: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
    descripcionArticulo: string;
  }>;
}

export interface GetFacturasQueryDto {
  estado?: EstadoFactura;
  fechaDesde?: string;
  fechaHasta?: string;
  clienteId?: string;
  pedidoId?: string;
  nroFactura?: string;
  formaPago?: FormaPago;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'ASC' | 'DESC';
}

export interface PaginatedFacturasResponse {
  data: FacturaDto[];
  meta: {
    totalItems: number;
    itemsPerPage: number;
    currentPage: number;
    totalPages: number;
  };
}

export interface CreateFacturaDto {
  fechaFacturacion: string;
  formaPago: FormaPago;
  totalVenta: number;
  pedidoId: string;
  mpPaymentId?: number;
  mpMerchantOrderId?: number;
  mpPreferenceId?: string;
  mpPaymentType?: string;
}

export interface AnularFacturaDto {
  motivo: string;
  motivoAnulacion?: string;
  observaciones?: string;
}

// ================================
// SERVICIO PRINCIPAL
// ================================

class FacturaService {
  private readonly baseURL: string;
  private readonly endpoint = '/api/factura';

  constructor() {
    this.baseURL = API_URL.replace('/api', '') || 'http://localhost:3000';
    console.log('🔧 FacturaService iniciado - URL:', `${this.baseURL}${this.endpoint}`);
  }

  // ================================
  // OPERACIONES CRUD
  // ================================

  /**
   * Obtener todas las facturas con filtros y paginación
   */
  async getFacturas(params?: GetFacturasQueryDto): Promise<PaginatedFacturasResponse> {
    try {
      console.log('🔍 Obteniendo facturas con parámetros:', params);

      const response: AxiosResponse<PaginatedFacturasResponse> = await axios.get(
        `${this.baseURL}${this.endpoint}/list`,
        { params }
      );

      console.log('✅ Facturas obtenidas:', response.data);
      return response.data;

    } catch (error: any) {
      console.error('❌ Error obteniendo facturas:', error);

      if (error.response?.status === 404) {
        throw new Error('Endpoint de facturas no encontrado. Verifica que el backend esté funcionando.');
      }

      throw new Error(
        error.response?.data?.message ||
        error.message ||
        'Error al obtener facturas'
      );
    }
  }

  /**
   * Obtener una factura por ID
   */
  async getFacturaById(id: string): Promise<FacturaDto> {
    try {
      console.log('🔍 Obteniendo factura por ID:', id);
      
      const response: AxiosResponse<FacturaDto> = await axios.get(
        `${this.baseURL}${this.endpoint}/${id}`
      );
      
      console.log('✅ Factura obtenida:', response.data);
      return response.data;
      
    } catch (error: any) {
      console.error(`❌ Error obteniendo factura ${id}:`, error);
      throw new Error(
        error.response?.data?.message || 
        error.message || 
        'Error al obtener factura'
      );
    }
  }

  /**
   * Crear una nueva factura
   */
  async createFactura(factura: CreateFacturaDto): Promise<FacturaDto> {
    try {
      console.log('🆕 Creando factura:', factura);
      
      const response: AxiosResponse<FacturaDto> = await axios.post(
        `${this.baseURL}${this.endpoint}`,
        factura
      );
      
      console.log('✅ Factura creada:', response.data);
      return response.data;
      
    } catch (error: any) {
      console.error('❌ Error creando factura:', error);
      throw new Error(
        error.response?.data?.message || 
        error.message || 
        'Error al crear factura'
      );
    }
  }

  /**
   * Anular una factura
   */
  async anularFactura(id: string, datos: AnularFacturaDto): Promise<FacturaDto> {
    try {
      console.log('❌ Anulando factura:', id, datos);
      
      const response: AxiosResponse<FacturaDto> = await axios.patch(
        `${this.baseURL}${this.endpoint}/${id}/anular`,
        datos
      );
      
      console.log('✅ Factura anulada:', response.data);
      return response.data;
      
    } catch (error: any) {
      console.error(`❌ Error anulando factura ${id}:`, error);
      throw new Error(
        error.response?.data?.message || 
        error.message || 
        'Error al anular factura'
      );
    }
  }

  /**
   * Descargar PDF de una factura
   */
  async downloadFacturaPdf(id: string): Promise<Blob> {
    try {
      console.log('📄 Descargando PDF de factura:', id);
      
      const response: AxiosResponse<Blob> = await axios.get(
        `${this.baseURL}${this.endpoint}/${id}/pdf`,
        { 
          responseType: 'blob',
          headers: { Accept: 'application/pdf' }
        }
      );
      
      console.log('✅ PDF descargado');
      return response.data;
      
    } catch (error: any) {
      console.error(`❌ Error descargando PDF ${id}:`, error);
      throw new Error(
        error.response?.data?.message || 
        error.message || 
        'Error al descargar PDF'
      );
    }
  }

  // ================================
  // MÉTODOS ESPECÍFICOS DEL BACKEND
  // ================================

  /**
   * Crear factura de pago en efectivo
   */
  async crearFacturaEfectivo(pedidoId: string): Promise<FacturaDto> {
    try {
      console.log('💰 Creando factura de efectivo para pedido:', pedidoId);
      
      const response: AxiosResponse<FacturaDto> = await axios.post(
        `${this.baseURL}${this.endpoint}/pago-efectivo/${pedidoId}`
      );
      
      console.log('✅ Factura de efectivo creada:', response.data);
      return response.data;
      
    } catch (error: any) {
      console.error(`❌ Error creando factura de efectivo ${pedidoId}:`, error);
      throw new Error(
        error.response?.data?.message || 
        error.message || 
        'Error al crear factura de efectivo'
      );
    }
  }

  /**
   * Obtener facturas por estado
   */
  async getFacturasByEstado(estado: EstadoFactura): Promise<FacturaDto[]> {
    try {
      console.log('🔍 Obteniendo facturas por estado:', estado);
      
      const response: AxiosResponse<FacturaDto[]> = await axios.get(
        `${this.baseURL}${this.endpoint}/estado/${estado}`
      );
      
      console.log('✅ Facturas por estado obtenidas:', response.data.length);
      return response.data;
      
    } catch (error: any) {
      console.error(`❌ Error obteniendo facturas por estado ${estado}:`, error);
      throw new Error(
        error.response?.data?.message || 
        error.message || 
        'Error al obtener facturas por estado'
      );
    }
  }

  /**
   * Obtener facturas por pedido
   */
  async getFacturasByPedido(pedidoId: string): Promise<FacturaDto[]> {
    try {
      console.log('🔍 Obteniendo facturas por pedido:', pedidoId);
      
      const response: AxiosResponse<FacturaDto[]> = await axios.get(
        `${this.baseURL}${this.endpoint}/pedido/${pedidoId}`
      );
      
      console.log('✅ Facturas por pedido obtenidas:', response.data.length);
      return response.data;
      
    } catch (error: any) {
      console.error(`❌ Error obteniendo facturas por pedido ${pedidoId}:`, error);
      throw new Error(
        error.response?.data?.message || 
        error.message || 
        'Error al obtener facturas por pedido'
      );
    }
  }

  // ================================
  // UTILIDADES
  // ================================

  /**
   * Obtener los datos completos del dashboard de facturación
   */
  async getDashboardFacturacion(filtros?: {
    fechaDesde?: string;
    fechaHasta?: string;
  }): Promise<DashboardFacturacion> {
    const response: AxiosResponse<DashboardFacturacion> = await axios.get(
      `${this.baseURL}${this.endpoint}/dashboard`,
      { params: filtros }
    );
    return response.data;
  }

  /**
   * Exportar una matriz de datos a CSV
   */
  exportToCSV(
    datos: Array<Array<string | number>>,
    filename: string,
    headers: string[] = []
  ): void {
    const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    const lines: string[] = [];
    if (headers.length > 0) lines.push(headers.map(escape).join(','));
    for (const fila of datos) lines.push(fila.map(escape).join(','));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Obtener la clase de color según el signo de un porcentaje
   */
  getColorPorcentaje(cambio: number): string {
    if (cambio > 0) return 'text-green-400';
    if (cambio < 0) return 'text-red-400';
    return 'text-text-dark-secondary';
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(amount);
  }

  /**
   * Formatear fecha
   */
  formatDate(date: string | Date): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('es-AR');
  }

  /**
   * Verificar conectividad con el backend
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseURL}/api/health`);
      return response.status === 200;
    } catch {
      return false;
    }
  }
}

// ================================
// EXPORTAR INSTANCIA ÚNICA
// ================================

export const facturaService = new FacturaService();
export default facturaService;
