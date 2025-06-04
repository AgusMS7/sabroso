/**
 * Servicio para la gestión de usuarios
 * Basado en la documentación de endpoints del backend
 */
import { apiService } from './ApiService';
import {
  CreateUsuarioDto,
  UsuarioDto,
  GetUsuariosQueryDto,
  UpdateUsuarioDto
} from '../Types/usuario.types';
import { notify } from '../../components/Toast/ToastAlert';

class UsuarioService {
  private endpoint = 'v1/usuarios';

  /**
   * Crear un nuevo usuario
   */
  async createUsuario(userData: CreateUsuarioDto, token?: string): Promise<UsuarioDto> {
    try {
      const response = await apiService.post<UsuarioDto>(
        this.endpoint,
        userData,
        { token }
      );
      notify('Usuario creado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear usuario';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener lista de usuarios con filtros opcionales
   */
  async getUsuarios(filters?: GetUsuariosQueryDto, token?: string): Promise<UsuarioDto[]> {
    try {
      return await apiService.get<UsuarioDto[]>(
        this.endpoint,
        filters,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al obtener usuarios';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener usuario por Auth0 ID
   */
  async getUsuarioByAuth0Id(auth0Id: string, token?: string): Promise<UsuarioDto> {
    try {
      return await apiService.get<UsuarioDto>(
        `${this.endpoint}/auth0/${auth0Id}`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Usuario no encontrado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Obtener usuario por ID
   */
  async getUsuarioById(id: string, token?: string): Promise<UsuarioDto> {
    try {
      return await apiService.get<UsuarioDto>(
        `${this.endpoint}/${id}`,
        undefined,
        { token }
      );
    } catch (error: any) {
      const message = error.response?.data?.message || 'Usuario no encontrado';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Actualizar usuario
   */
  async updateUsuario(
    id: string,
    userData: UpdateUsuarioDto,
    token?: string
  ): Promise<UsuarioDto> {
    try {
      const response = await apiService.put<UsuarioDto>(
        `${this.endpoint}/${id}`,
        userData,
        { token }
      );
      notify('Usuario actualizado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al actualizar usuario';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Eliminar usuario
   */
  async deleteUsuario(id: string, token?: string): Promise<void> {
    try {
      await apiService.delete<void>(
        `${this.endpoint}/${id}`,
        { token }
      );
      notify('Usuario eliminado exitosamente', 'success');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al eliminar usuario';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Verificar si existe un usuario por Auth0 ID (sin mostrar errores)
   */
  async verificarUsuarioExiste(auth0Id: string, token?: string): Promise<boolean> {
    try {
      await this.getUsuarioByAuth0Id(auth0Id, token);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Crear usuario local (sin Auth0)
   */
  async createUsuarioLocal(userData: Omit<CreateUsuarioDto, 'auth0Id'>, token?: string): Promise<UsuarioDto> {
    try {
      const response = await apiService.post<UsuarioDto>(
        `${this.endpoint}/local`,
        userData,
        { token }
      );
      notify('Usuario local creado exitosamente', 'success');
      return response;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al crear usuario local';
      notify(message, 'error');
      throw error;
    }
  }

  /**
   * Verificar si existe un usuario por email y Auth0 ID
   */
  async verificarExistencia(email: string, auth0Id: string, token?: string): Promise<boolean> {
    try {
      const response = await apiService.get<{ existe: boolean }>(
        `${this.endpoint}/verificar-existencia`,
        { email, auth0Id },
        { token }
      );
      return response.existe;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Error al verificar existencia del usuario';
      notify(message, 'error');
      throw error;
    }
  }
}

// Exportar instancia singleton
export const usuarioService = new UsuarioService();
export default usuarioService;
