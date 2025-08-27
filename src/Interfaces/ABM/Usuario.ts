export enum SystemRole {
  ADMINISTRADOR = 'administrador',
  CAJERO = 'cajero',
  COCINERO = 'cocinero',
  DELIVERY = 'delivery',
  CLIENTE = 'cliente'
}

export interface UsuarioDto {
  id: string;
  auth0Id: string;
  username: string;
  role: SystemRole;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface CreateUsuarioDto {
  auth0Id: string;
  username: string;
  role: SystemRole;
}

export interface UpdateUsuarioDto {
  role: SystemRole; // Solo se puede actualizar el rol
}

export interface GetUsuariosQueryDto {
  auth0Id?: string;
  role?: SystemRole;
  username?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'ASC' | 'DESC';
}

export interface PaginatedUsuariosResponse {
  users: UsuarioDto[];
  total: number;
  page: number;
  limit: number;
}

// Interfaces para información adicional según el rol
export interface ClienteInfo {
  nombre?: string;
  apellido?: string;
  telefono?: string;
  email?: string;
  fechaNacimiento?: string;
}

export interface DeliveryInfo {
  nombre: string;
  apellido: string;
  telefono: string;
  dni: string;
  email: string;
  estado: 'DISPONIBLE' | 'OCUPADO' | 'INACTIVO';
  vehiculo?: string;
  patente?: string;
  fechaInicio: string;
}

// DTO para crear usuario con información adicional
export interface CreateUsuarioCompletoDto {
  // Datos del usuario base
  auth0Id: string;
  username: string;
  role: SystemRole;

  // Datos adicionales según el rol
  clienteInfo?: ClienteInfo;
  deliveryInfo?: DeliveryInfo;
}

// DTO para actualizar usuario con información adicional
export interface UpdateUsuarioCompletoDto {
  // Datos del usuario base
  username?: string;
  role?: SystemRole;

  // Datos adicionales según el rol
  clienteInfo?: ClienteInfo;
  deliveryInfo?: DeliveryInfo;
}

// Respuesta completa con información del usuario
export interface UsuarioCompletoDto extends UsuarioDto {
  clienteInfo?: ClienteInfo;
  deliveryInfo?: DeliveryInfo;
}
