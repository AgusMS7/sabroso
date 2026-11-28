/**
 * Interfaces para la gestión de usuarios
 * Basado en la documentación de endpoints del backend
 */

export interface CreateUsuarioDto {
  auth0Id: string;
  username: string;
  email: string;
  role: 'cliente' | 'administrador' | 'cajero' | 'cocinero' | 'delivery';
}

export interface UsuarioDto {
  id: string;
  auth0Id: string;
  username: string;
  email: string;
  role: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
}

export interface GetUsuariosQueryDto {
  auth0Id?: string;
  email?: string;
  role?: string;
  [key: string]: string | number | boolean | undefined; // Índice de firma para compatibilidad con QueryParams
}

export interface UpdateUsuarioDto {
  username?: string;
  email?: string;
  role?: 'cliente' | 'administrador' | 'cajero' | 'cocinero' | 'delivery';
}
