import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';
import {
  UsuarioDto,
  CreateUsuarioDto,
  UpdateUsuarioDto,
  GetUsuariosQueryDto,
  PaginatedUsuariosResponse
} from '../../../Interfaces/ABM/Usuario';

export class UsuarioService {
  private static baseUrl = `${backend_url}/usuarios`; // Endpoint base para usuarios

  // Crear un nuevo usuario
  static async createUsuario(usuarioData: CreateUsuarioDto): Promise<UsuarioDto> {
    try {
      const response = await axios.post<UsuarioDto>(this.baseUrl, usuarioData, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Usuario creado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al crear usuario';
      console.error('Error al crear usuario:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // Obtener todos los usuarios con filtros y paginación
  static async getUsuarios(filters?: GetUsuariosQueryDto): Promise<PaginatedUsuariosResponse> {
    try {
      const response = await axios.get<PaginatedUsuariosResponse>(this.baseUrl, { params: filters });
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al obtener usuarios';
      console.error('Error al obtener usuarios:', error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // Obtener un usuario por su ID
  static async getUsuarioById(id: string): Promise<UsuarioDto> {
    try {
      const response = await axios.get<UsuarioDto>(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al obtener usuario';
      console.error(`Error al obtener usuario ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // Actualizar un usuario existente
  static async updateUsuario(id: string, usuarioData: UpdateUsuarioDto): Promise<UsuarioDto> {
    try {
      const response = await axios.patch<UsuarioDto>(`${this.baseUrl}/${id}`, usuarioData, {
        headers: { 'Content-Type': 'application/json' },
      });
      notify('Usuario actualizado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al actualizar usuario';
      console.error(`Error al actualizar usuario ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // Desactivar (soft delete) un usuario
  static async deactivateUsuario(id: string): Promise<UsuarioDto> {
    try {
      // Esto podría ser un PATCH a /usuarios/{id}/deactivate o un PUT/PATCH con activo: false
      const response = await axios.patch<UsuarioDto>(`${this.baseUrl}/${id}/deactivate`, {}); 
      notify('Usuario desactivado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al desactivar usuario';
      console.error(`Error al desactivar usuario ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }

  // Reactivar un usuario
  static async activateUsuario(id: string): Promise<UsuarioDto> {
    try {
      const response = await axios.patch<UsuarioDto>(`${this.baseUrl}/${id}/activate`, {});
      notify('Usuario activado correctamente', 'success');
      return response.data;
    } catch (err) {
      const error = err as AxiosError;
      const errorMsg = error.response?.data?.message || error.message || 'Error al activar usuario';
      console.error(`Error al activar usuario ${id}:`, error.response?.data || error.message);
      notify(errorMsg, 'error');
      throw error;
    }
  }
  
  // Eliminar usuario permanentemente (si es necesario y el backend lo soporta)
  // static async deleteUsuarioHard(id: string): Promise<void> {
  //   try {
  //     await axios.delete(`${this.baseUrl}/${id}/hard-delete`);
  //     notify('Usuario eliminado permanentemente', 'success');
  //   } catch (err) {
  //     const error = err as AxiosError;
  //     console.error(`Error al eliminar usuario permanentemente ${id}:`, error.response?.data || error.message);
  //     notify(`Error al eliminar usuario: ${error.message}`, 'error');
  //     throw error;
  //   }
  // }
}

export default UsuarioService; 