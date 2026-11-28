/**
 * Servicio para la gestión de domicilios
 * Basado en la documentación de endpoints del backend
 */
import { apiService } from './ApiService';
import {
  CreateDomicilioDto,
  DomicilioDto,
  UpdateDomicilioDto,
  GetDomiciliosQueryDto,
  DomicilioFormateadoDto
} from '../Types/domicilio.types';
import { notify } from '../../components/Toast/ToastAlert';

class DomicilioService {
  private endpoint = 'domicilios';

  /**
   * Crear domicilio básico
   */
  async createDomicilio(domicilioData: CreateDomicilioDto, token?: string): Promise<DomicilioDto> {
    try {
      const response = await apiService.post<DomicilioDto>(
        this.endpoint,
        domicilioData,
        { token }
      );
      notify('Domicilio creado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear domicilio';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Crear domicilio asociado a un cliente específico
   */
  async createDomicilioCliente(
    domicilioData: Omit<CreateDomicilioDto, 'clienteId'>,
    _clienteId: string,
    token?: string
  ): Promise<DomicilioDto> {
    try {
      const response = await apiService.post<DomicilioDto>(
        `${this.endpoint}/cliente`,
        domicilioData,
        { token }
      );
      notify('Domicilio creado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear domicilio del cliente';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Crear domicilio usando Auth0 ID
   */
  async createDomicilioAuth(
    domicilioData: Omit<CreateDomicilioDto, 'clienteId'>,
    _auth0Id: string,
    token?: string
  ): Promise<DomicilioDto> {
    try {
      const response = await apiService.post<DomicilioDto>(
        `${this.endpoint}/cliente/auth`,
        domicilioData,
        { token }
      );
      notify('Domicilio creado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear domicilio con Auth0';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener todos los domicilios
   */
  async getDomicilios(filters?: GetDomiciliosQueryDto, token?: string): Promise<DomicilioDto[]> {
    try {
      return await apiService.get<DomicilioDto[]>(
        this.endpoint,
        filters,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener domicilios';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener domicilio por ID
   */
  async getDomicilioById(id: string, token?: string): Promise<DomicilioDto> {
    try {
      return await apiService.get<DomicilioDto>(
        `${this.endpoint}/${id}`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Domicilio no encontrado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener domicilios de un cliente por ID de cliente
   */
  async getDomiciliosByClienteId(clienteId: string, token?: string): Promise<DomicilioDto[]> {
    try {
      return await apiService.get<DomicilioDto[]>(
        `${this.endpoint}/cliente`,
        { clienteId },
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener domicilios del cliente';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener domicilios de un cliente por Auth0 ID
   */
  async getDomiciliosByAuth0Id(auth0Id: string, token?: string): Promise<DomicilioDto[]> {
    try {
      return await apiService.get<DomicilioDto[]>(
        `${this.endpoint}/cliente/auth`,
        { auth0Id },
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener domicilios por Auth0';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener domicilios formateados con información adicional
   */
  async getDomiciliosFormateados(clienteId: string, token?: string): Promise<DomicilioFormateadoDto[]> {
    try {
      return await apiService.get<DomicilioFormateadoDto[]>(
        `${this.endpoint}/cliente/formateados`,
        { clienteId },
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener domicilios formateados';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Actualizar domicilio
   */
  async updateDomicilio(
    id: string,
    domicilioData: UpdateDomicilioDto,
    token?: string
  ): Promise<DomicilioDto> {
    try {
      const response = await apiService.put<DomicilioDto>(
        `${this.endpoint}/${id}`,
        domicilioData,
        { token }
      );
      notify('Domicilio actualizado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al actualizar domicilio';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Eliminar domicilio
   */
  async deleteDomicilio(id: string, token?: string): Promise<void> {
    try {
      await apiService.delete<void>(
        `${this.endpoint}/${id}`,
        { token }
      );
      notify('Domicilio eliminado exitosamente', 'success');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al eliminar domicilio';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Función de utilidad para extraer ID de respuestas del servidor
   */
  extractId(responseData: any): string | null {
    if (!responseData) return null;
    
    // ID directo
    if (responseData.id) return responseData.id;
    
    // ID en formato MongoDB
    if (responseData._id) return responseData._id;
    
    // Buscar cualquier propiedad que contenga "id"
    if (typeof responseData === 'object') {
      for (const key in responseData) {
        if (key.toLowerCase().includes('id') && responseData[key]) {
          return responseData[key];
        }
      }
    }
    
    return null;
  }

  /**
   * Función helper para crear domicilio con múltiples intentos
   * (Compatible con diferentes formatos de endpoint del backend)
   */
  async createDomicilioConFallback(
    domicilioData: CreateDomicilioDto,
    token?: string
  ): Promise<DomicilioDto> {
    const clienteId = domicilioData.clienteId;
    
    if (!clienteId) {
      throw new Error('Se requiere el ID del cliente para crear un domicilio');
    }

    const datosLimpios = {
      calle: domicilioData.calle,
      numero: domicilioData.numero,
      codigoPostal: domicilioData.codigoPostal,
      localidad: domicilioData.localidad,
      numeroDpto: domicilioData.numeroDpto,
      pisoDpto: domicilioData.pisoDpto
    };

    try {
      // Intento 1: con clienteId como query param
      return await this.createDomicilioCliente(datosLimpios, clienteId, token);
    } catch (error1) {
      console.warn('Intento 1 falló, probando intento 2:', error1);
      
      try {
        // Intento 2: con clienteId en el body
        return await this.createDomicilio({
          ...datosLimpios,
          clienteId
        }, token);
      } catch (error2) {
        console.warn('Intento 2 falló, probando intento 3:', error2);
        
        try {
          // Intento 3: endpoint básico
          return await this.createDomicilio(domicilioData, token);
        } catch (error3) {
          const message = 'No se pudo crear el domicilio después de múltiples intentos';
          notify(message, 'error');
          throw new Error(message);
        }
      }
    }
  }
}

// Exportar instancia singleton
export const domicilioService = new DomicilioService();
export default domicilioService;
