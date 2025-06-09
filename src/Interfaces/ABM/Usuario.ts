export enum SystemRole {
  ADMINISTRADOR = 'ADMINISTRADOR',
  EMPLEADO = 'EMPLEADO',
  CLIENTE = 'CLIENTE',
  // Podríamos añadir otros roles específicos si el backend los gestiona a este nivel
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