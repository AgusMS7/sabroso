// Interfaces para la gestión de empresas
export interface EmpresaDto {
  id: string;
  nombre: string;
  razonSocial: string;
  cuil: string;
  email?: string;
  telefono?: string;
  sitioWeb?: string;
  descripcion?: string;
  logoUrl?: string;
  cantidadSucursales: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmpresaSimpleDto {
  id: string;
  nombre: string;
  logoUrl?: string;
}

export interface CreateEmpresaDto {
  nombre: string;
  razonSocial: string;
  cuil: string;
  email?: string;
  telefono?: string;
  sitioWeb?: string;
  descripcion?: string;
  logoUrl?: string;
}

export interface UpdateEmpresaDto {
  nombre?: string;
  razonSocial?: string;
  cuil?: string;
  email?: string;
  telefono?: string;
  sitioWeb?: string;
  descripcion?: string;
  logoUrl?: string;
}

export interface GetEmpresasQueryDto {
  id?: string;
  nombre?: string;
  cuil?: string;
  page?: number;
  limit?: number;
  [key: string]: string | number | boolean | undefined;
}

export interface PaginatedEmpresasResponse {
  data: EmpresaDto[];
  total: number;
  page: number;
  totalPages: number;
}
