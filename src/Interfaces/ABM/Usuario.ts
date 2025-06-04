export enum SystemRole {
  ADMINISTRADOR = 'ADMINISTRADOR',
  EMPLEADO = 'EMPLEADO',
  CLIENTE = 'CLIENTE',
  // Podríamos añadir otros roles específicos si el backend los gestiona a este nivel
}

export interface UsuarioDto {
  id: string;
  auth0Id: string;
  username: string; // Podría ser el email o un nombre de usuario único
  email: string;
  role: SystemRole; // O string si los roles son más dinámicos y vienen del backend como strings
  nombre?: string; // Opcional, si se guarda nombre y apellido separado del username
  apellido?: string; // Opcional
  activo: boolean; // Para soft delete o desactivación
  createdAt: string; // ISO Date string
  updatedAt: string; // ISO Date string
  deletedAt?: string | null; // ISO Date string para soft delete
}

export interface CreateUsuarioDto {
  auth0Id: string;
  username: string;
  email: string;
  role: SystemRole;
  nombre?: string;
  apellido?: string;
  // La contraseña no se manejaría aquí, sino a través de Auth0
  // 'activo' se podría definir por defecto en true en el backend
}

export interface UpdateUsuarioDto extends Partial<Omit<CreateUsuarioDto, 'auth0Id'>> {
  // No se debería poder cambiar el auth0Id una vez creado.
  // Se puede permitir cambiar username, email (con cuidado), rol, nombre, apellido.
  activo?: boolean; // Para activar/desactivar
}

export interface GetUsuariosQueryDto {
  email?: string;
  role?: SystemRole;
  username?: string;
  activo?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string; // ej: 'username',
  order?: 'ASC' | 'DESC';
}

export interface PaginatedUsuariosResponse {
  data: UsuarioDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} 