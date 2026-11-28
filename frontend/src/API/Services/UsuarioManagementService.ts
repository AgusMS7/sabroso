import axios from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import {
  UsuarioDto,
  CreateUsuarioCompletoDto,
  UpdateUsuarioCompletoDto,
  UsuarioCompletoDto,
  SystemRole,
  GetUsuariosQueryDto,
  PaginatedUsuariosResponse
} from '../../Interfaces/ABM/Usuario';

/**
 * Servicio para gestión completa de usuarios
 * Maneja la creación, edición y consulta de usuarios con información adicional según el rol
 */
class UsuarioManagementService {
  private baseURL = `${backend_url}/usuarios`;

  /**
   * Obtener headers con token si está disponible
   */
  private getHeaders(token?: string) {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  /**
   * Obtener todos los usuarios con paginación y filtros
   */
  async getUsuarios(params?: GetUsuariosQueryDto, token?: string): Promise<PaginatedUsuariosResponse> {
    try {
      const response = await axios.get(this.baseURL, {
        params,
        headers: this.getHeaders(token)
      });
      
      console.log('✅ Usuarios obtenidos:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error al obtener usuarios:', error);
      throw new Error('Error al obtener la lista de usuarios');
    }
  }

  /**
   * Obtener usuario por ID con información completa
   */
  async getUsuarioCompleto(id: string, token?: string): Promise<UsuarioCompletoDto> {
    try {
      // Obtener datos básicos del usuario
      const userResponse = await axios.get(`${this.baseURL}/${id}`, {
        headers: this.getHeaders(token)
      });
      
      const usuario: UsuarioDto = userResponse.data;
      let usuarioCompleto: UsuarioCompletoDto = { ...usuario };

      // Obtener información adicional según el rol
      if (usuario.role === SystemRole.CLIENTE) {
        try {
          const clienteResponse = await axios.get(`${backend_url}/clientes/usuario/${id}`, {
            headers: this.getHeaders(token)
          });
          usuarioCompleto.clienteInfo = clienteResponse.data;
        } catch (clienteError) {
          console.warn('Cliente info no encontrada para usuario:', id);
        }
      } else if (usuario.role === SystemRole.DELIVERY) {
        try {
          const deliveryResponse = await axios.get(`${backend_url}/delivery/usuario/${id}`, {
            headers: this.getHeaders(token)
          });
          usuarioCompleto.deliveryInfo = deliveryResponse.data;
        } catch (deliveryError) {
          console.warn('Delivery info no encontrada para usuario:', id);
        }
      }
      
      console.log('✅ Usuario completo obtenido:', usuarioCompleto);
      return usuarioCompleto;
    } catch (error) {
      console.error('❌ Error al obtener usuario completo:', error);
      throw new Error('Error al obtener los detalles del usuario');
    }
  }

  /**
   * Crear usuario con información adicional según el rol
   */
  async createUsuarioCompleto(data: CreateUsuarioCompletoDto, token?: string): Promise<UsuarioCompletoDto> {
    try {
      // 1. Crear usuario base
      const usuarioBase = {
        auth0Id: data.auth0Id,
        username: data.username,
        role: data.role
      };
      
      const userResponse = await axios.post(this.baseURL, usuarioBase, {
        headers: this.getHeaders(token)
      });
      
      const usuarioCreado: UsuarioDto = userResponse.data;
      let usuarioCompleto: UsuarioCompletoDto = { ...usuarioCreado };

      // 2. Crear información adicional según el rol
      if (data.role === SystemRole.CLIENTE && data.clienteInfo) {
        try {
          const clienteData = {
            ...data.clienteInfo,
            usuarioId: usuarioCreado.id
          };

          const clienteResponse = await axios.post(`${backend_url}/clientes`, clienteData, {
            headers: this.getHeaders(token)
          });
          usuarioCompleto.clienteInfo = clienteResponse.data;
        } catch (clienteError) {
          console.error('Error al crear información de cliente:', clienteError);
          // Si falla la creación del cliente, eliminar el usuario creado
          await this.deleteUsuario(usuarioCreado.id, token);
          throw new Error('Error al crear la información del cliente');
        }
      } else if (data.role === SystemRole.DELIVERY && data.deliveryInfo) {
        try {
          const deliveryData = {
            ...data.deliveryInfo,
            idUsuario: usuarioCreado.id
          };

          const deliveryResponse = await axios.post(`${backend_url}/delivery`, deliveryData, {
            headers: this.getHeaders(token)
          });
          usuarioCompleto.deliveryInfo = deliveryResponse.data;
        } catch (deliveryError) {
          console.error('Error al crear información de delivery:', deliveryError);
          // Si falla la creación del delivery, eliminar el usuario creado
          await this.deleteUsuario(usuarioCreado.id, token);
          throw new Error('Error al crear la información del delivery');
        }
      }
      
      console.log('✅ Usuario completo creado:', usuarioCompleto);
      return usuarioCompleto;
    } catch (error) {
      console.error('❌ Error al crear usuario completo:', error);
      throw error;
    }
  }

  /**
   * Actualizar usuario con información adicional
   */
  async updateUsuarioCompleto(id: string, data: UpdateUsuarioCompletoDto, token?: string): Promise<UsuarioCompletoDto> {
    try {
      // 1. Actualizar datos básicos del usuario si hay cambios
      if (data.username || data.role) {
        const updateUserData: any = {};
        if (data.username) updateUserData.username = data.username;
        if (data.role) updateUserData.role = data.role;
        
        await axios.patch(`${this.baseURL}/${id}`, updateUserData, {
          headers: this.getHeaders(token)
        });
      }

      // 2. Obtener el usuario actualizado
      const updatedUser = await this.getUsuarioCompleto(id, token);

      // 3. Actualizar información adicional según el rol
      if (updatedUser.role === SystemRole.CLIENTE && data.clienteInfo) {
        try {
          // Buscar si ya existe información de cliente
          const existingClienteResponse = await axios.get(`${backend_url}/clientes/usuario/${id}`, {
            headers: this.getHeaders(token)
          });

          // Actualizar cliente existente
          await axios.put(`${backend_url}/clientes/${existingClienteResponse.data.id}`, data.clienteInfo, {
            headers: this.getHeaders(token)
          });
        } catch (clienteError) {
          // Si no existe, crear nueva información de cliente
          const clienteData = {
            ...data.clienteInfo,
            usuarioId: id
          };

          await axios.post(`${backend_url}/clientes`, clienteData, {
            headers: this.getHeaders(token)
          });
        }
      } else if (updatedUser.role === SystemRole.DELIVERY && data.deliveryInfo) {
        try {
          // Buscar si ya existe información de delivery
          const existingDeliveryResponse = await axios.get(`${backend_url}/delivery/usuario/${id}`, {
            headers: this.getHeaders(token)
          });

          // Actualizar delivery existente
          await axios.patch(`${backend_url}/delivery/${existingDeliveryResponse.data.id}`, data.deliveryInfo, {
            headers: this.getHeaders(token)
          });
        } catch (deliveryError) {
          // Si no existe, crear nueva información de delivery
          const deliveryData = {
            ...data.deliveryInfo,
            idUsuario: id
          };

          await axios.post(`${backend_url}/delivery`, deliveryData, {
            headers: this.getHeaders(token)
          });
        }
      }
      
      // 4. Retornar el usuario completo actualizado
      const finalUser = await this.getUsuarioCompleto(id, token);
      console.log('✅ Usuario completo actualizado:', finalUser);
      return finalUser;
    } catch (error) {
      console.error('❌ Error al actualizar usuario completo:', error);
      throw new Error('Error al actualizar el usuario');
    }
  }

  /**
   * Activar/Desactivar usuario (soft delete)
   */
  async toggleUsuarioStatus(id: string, activate: boolean, token?: string): Promise<{ message: string }> {
    try {
      const endpoint = activate ? `${backend_url}/usuarios/recover/${id}` : `${this.baseURL}/${id}`;
      const method = activate ? 'post' : 'delete';

      const response = await axios({
        method,
        url: endpoint,
        headers: this.getHeaders(token)
      });

      console.log(`✅ Usuario ${activate ? 'activado' : 'desactivado'}:`, response.data);
      return response.data;
    } catch (error) {
      console.error(`❌ Error al ${activate ? 'activar' : 'desactivar'} usuario:`, error);
      throw new Error(`Error al ${activate ? 'activar' : 'desactivar'} el usuario`);
    }
  }

  /**
   * Eliminar usuario permanentemente (uso interno)
   */
  private async deleteUsuario(id: string, token?: string): Promise<void> {
    try {
      await axios.delete(`${this.baseURL}/${id}`, {
        headers: this.getHeaders(token)
      });
      console.log('✅ Usuario eliminado:', id);
    } catch (error) {
      console.error('❌ Error al eliminar usuario:', error);
      throw error;
    }
  }

  /**
   * Verificar si un auth0Id ya existe
   */
  async verificarAuth0Id(auth0Id: string, token?: string): Promise<boolean> {
    try {
      await axios.get(`${backend_url}/usuarios/auth0/${auth0Id}`, {
        headers: this.getHeaders(token)
      });
      return true; // Si no lanza error, existe
    } catch (error) {
      return false; // Si lanza error 404, no existe
    }
  }

  /**
   * Verificar si un username ya existe
   */
  async verificarUsername(username: string, excludeId?: string, token?: string): Promise<boolean> {
    try {
      const params = excludeId ? { username, excludeId } : { username };
      const usuarios = await this.getUsuarios(params, token);
      return usuarios.users.length > 0;
    } catch (error) {
      console.error('Error al verificar username:', error);
      return false;
    }
  }
}

export default new UsuarioManagementService();
