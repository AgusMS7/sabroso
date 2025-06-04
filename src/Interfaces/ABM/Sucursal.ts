export interface DireccionDto {
  calle: string;
  numero: string;
  localidad: string;
  codigoPostal: string;
  // provincia?: string; // Opcional, dependiendo del nivel de detalle
  // pais?: string; // Opcional, por defecto Argentina
}

export interface HorarioAtencionDto {
  id?: string; // Opcional si se manejan como valor y no entidad separada en el front
  diaSemana: 'LUNES' | 'MARTES' | 'MIERCOLES' | 'JUEVES' | 'VIERNES' | 'SABADO' | 'DOMINGO';
  horaApertura: string; // Formato HH:mm
  horaCierre: string; // Formato HH:mm
}

export interface SucursalDto {
  id: string;
  nombre: string;
  direccion: DireccionDto;
  telefono?: string;
  emailContacto?: string;
  horariosAtencion: HorarioAtencionDto[];
  esCasaMatriz: boolean;
  activa: boolean; // Para soft delete o desactivación
  // Podríamos añadir latitud/longitud si se usa mapa
  // latitud?: number;
  // longitud?: number;
  createdAt: string; // ISO Date string
  updatedAt: string; // ISO Date string
  deletedAt?: string | null; // ISO Date string para soft delete
}

export interface CreateSucursalDto {
  nombre: string;
  direccion: DireccionDto;
  telefono?: string;
  emailContacto?: string;
  horariosAtencion: HorarioAtencionDto[];
  esCasaMatriz?: boolean; // Por defecto podría ser false
  activa?: boolean; // Por defecto podría ser true
}

export interface UpdateSucursalDto extends Partial<CreateSucursalDto> {
  // Todos los campos de CreateSucursalDto son opcionales para la actualización
}

export interface GetSucursalesQueryDto {
  nombre?: string;
  localidad?: string;
  activa?: boolean;
  esCasaMatriz?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string; // ej: 'nombre',
  order?: 'ASC' | 'DESC';
}

export interface PaginatedSucursalesResponse {
  data: SucursalDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} 