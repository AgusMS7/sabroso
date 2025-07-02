import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';

export interface DomicilioDto {
  id: string;
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
  cliente?: {
    id: string;
    nombre: string;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDomicilioDto {
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
}

export class DomicilioService {
  private static baseUrl = `${backend_url}/domicilios`;

  /**
   * Crear un domicilio para una sucursal (usa cliente SISTEMA automáticamente)
   */
  static async createForSucursal(data: CreateDomicilioDto): Promise<DomicilioDto> {
    try {
      console.log('🚀 Frontend CREATE DOMICILIO FOR SUCURSAL - Datos:', data);

      const response = await axios.post<DomicilioDto>(`${this.baseUrl}/sucursal`, data, {
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('✅ Respuesta del backend CREATE DOMICILIO FOR SUCURSAL:', response.data);
      notify('Domicilio creado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al crear domicilio';
      console.error('❌ Error al crear domicilio para sucursal:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  /**
   * Obtener domicilio por defecto para sucursales
   */
  static async getDefaultSucursalDomicilio(): Promise<DomicilioDto> {
    try {
      console.log('🔍 Frontend GET DEFAULT DOMICILIO FOR SUCURSAL');

      const response = await axios.get<DomicilioDto>(`${this.baseUrl}/sucursal/default`);

      console.log('✅ Respuesta del backend GET DEFAULT DOMICILIO:', response.data);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener domicilio por defecto';
      console.error('❌ Error al obtener domicilio por defecto:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  /**
   * Obtener domicilio por ID
   */
  static async getDomicilioById(id: string): Promise<DomicilioDto> {
    try {
      console.log('🔍 Frontend GET DOMICILIO BY ID - ID:', id);

      const response = await axios.get<DomicilioDto>(`${this.baseUrl}/${id}`);

      console.log('✅ Respuesta del backend GET DOMICILIO BY ID:', response.data);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener domicilio';
      console.error(`❌ Error al obtener domicilio ${id}:`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }

  /**
   * Obtener todos los domicilios
   */
  static async getDomicilios(): Promise<DomicilioDto[]> {
    try {
      console.log('🔍 Frontend GET ALL DOMICILIOS');

      const response = await axios.get<{ data: DomicilioDto[] } | DomicilioDto[]>(this.baseUrl);

      console.log('✅ Respuesta del backend GET ALL DOMICILIOS:', response.data);

      // Manejar diferentes formatos de respuesta
      let domiciliosData: DomicilioDto[] = [];
      if (Array.isArray(response.data)) {
        domiciliosData = response.data;
      } else if (response.data && typeof response.data === 'object' && 'data' in response.data) {
        domiciliosData = response.data.data;
      }

      return domiciliosData;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg =
        (error.response?.data as { message?: string })?.message ||
        error.message ||
        'Error al obtener domicilios';
      console.error('❌ Error al obtener domicilios:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      notify(errorMsg, 'error');
      throw error;
    }
  }
}

export default DomicilioService;
