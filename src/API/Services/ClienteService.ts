/**
 * Servicio para la gestión de clientes
 * Basado en la documentación de endpoints del backend
 */
import { apiService } from './ApiService';
import {
  CreateClienteDto,
  ClienteDto,
  UpdateClienteDto,
  GetClientesQueryDto,
  ClienteFavoritoDto
} from '../Types/cliente.types';
import { notify } from '../../components/Toast/ToastAlert';

class ClienteService {
  private endpoint = 'clientes';
  /**
   * Crear un nuevo cliente
   */
  async createCliente(
    clienteData: CreateClienteDto,
    token?: string
  ): Promise<ClienteDto> {
    try {
      const response = await apiService.post<ClienteDto>(
        this.endpoint,
        clienteData,
        { token }
      );
      notify('Cliente creado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear cliente';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener todos los clientes
   */
  async getClientes(filters?: GetClientesQueryDto, token?: string): Promise<ClienteDto[]> {
    try {
      return await apiService.get<ClienteDto[]>(
        this.endpoint,
        filters,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener clientes';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener cliente por ID
   */
  async getClienteById(id: string, token?: string): Promise<ClienteDto> {
    try {
      return await apiService.get<ClienteDto>(
        `${this.endpoint}/${id}`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Cliente no encontrado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener cliente por usuario ID
   */
  async getClienteByUsuarioId(usuarioId: string, token?: string): Promise<ClienteDto> {
    try {
      return await apiService.get<ClienteDto>(
        `${this.endpoint}/usuario/${usuarioId}`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Cliente no encontrado para este usuario';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener cliente por Auth0 ID
   */
  async getClienteByAuth0Id(auth0Id: string, token?: string): Promise<ClienteDto> {
    try {
      return await apiService.get<ClienteDto>(
        `${this.endpoint}/auth0/${auth0Id}`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Cliente no encontrado para este Auth0 ID';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Buscar cliente por Auth0 ID (alias para getClienteByAuth0Id)
   */
  async buscarPorAuth0Id(auth0Id: string, token?: string): Promise<ClienteDto> {
    return this.getClienteByAuth0Id(auth0Id, token);
  }

  /**
   * Actualizar cliente
   */
  async updateCliente(
    id: string,
    clienteData: UpdateClienteDto,
    token?: string
  ): Promise<ClienteDto> {
    try {
      // Formatear fecha de nacimiento si existe
      if (clienteData.fechaNacimiento) {
        if (typeof clienteData.fechaNacimiento === 'string' && 
            clienteData.fechaNacimiento.match(/^\d{4}-\d{2}-\d{2}$/)) {
          // Ya está en formato correcto
        } else if (clienteData.fechaNacimiento instanceof Date) {
          const fecha = clienteData.fechaNacimiento;
          const year = fecha.getFullYear();
          const month = String(fecha.getMonth() + 1).padStart(2, '0');
          const day = String(fecha.getDate()).padStart(2, '0');
          clienteData.fechaNacimiento = `${year}-${month}-${day}`;
        }
      }

      const response = await apiService.put<ClienteDto>(
        `${this.endpoint}/${id}`,
        clienteData,
        { token }
      );
      notify('Cliente actualizado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al actualizar cliente';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Eliminar cliente
   */
  async deleteCliente(id: string, token?: string): Promise<void> {
    try {
      await apiService.delete<void>(
        `${this.endpoint}/${id}`,
        { token }
      );
      notify('Cliente eliminado exitosamente', 'success');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al eliminar cliente';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener pedidos del cliente
   */
  async getPedidosCliente(clienteId: string, token?: string): Promise<any[]> {
    try {
      return await apiService.get<any[]>(
        `${this.endpoint}/${clienteId}/pedidos`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener pedidos del cliente';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Gestionar favoritos - agregar o quitar
   */
  async toggleFavorito(
    clienteId: string,
    articuloId: string,
    token?: string
  ): Promise<ClienteDto> {
    try {
      const response = await apiService.patch<ClienteDto>(
        `${this.endpoint}/${clienteId}/favoritos/${articuloId}`,
        {},
        { token }
      );
      notify('Favorito actualizado', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al actualizar favorito';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener favoritos del cliente
   */
  async getFavoritosCliente(clienteId: string, token?: string): Promise<ClienteFavoritoDto[]> {
    try {
      return await apiService.get<ClienteFavoritoDto[]>(
        `${this.endpoint}/${clienteId}/favoritos`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener favoritos';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Actualizar domicilio principal del cliente
   */
  async updateDomicilioPrincipal(
    clienteId: string,
    domicilioId: string,
    token?: string
  ): Promise<ClienteDto> {
    try {
      const response = await apiService.patch<ClienteDto>(
        `${this.endpoint}/${clienteId}/domicilio-principal`,
        { domicilioId },
        { token }
      );
      notify('Domicilio principal actualizado', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al actualizar domicilio principal';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Verificar si existe un cliente (sin mostrar errores)
   */
  async verificarClienteExiste(criterio: {
    id?: string;
    usuarioId?: string;
    auth0Id?: string;
  }, token?: string): Promise<boolean> {
    try {
      if (criterio.id) {
        await this.getClienteById(criterio.id, token);
      } else if (criterio.usuarioId) {
        await this.getClienteByUsuarioId(criterio.usuarioId, token);
      } else if (criterio.auth0Id) {
        await this.getClienteByAuth0Id(criterio.auth0Id, token);
      } else {
        return false;
      }
      return true;
    } catch (error) {
      return false;
    }
  }
}

// Exportar instancia singleton
export const clienteService = new ClienteService();
export default clienteService;
