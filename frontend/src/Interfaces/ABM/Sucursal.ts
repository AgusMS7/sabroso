// ================================
// DOMICILIO SUCURSAL INTERFACES
// ================================

export interface DomicilioSucursalDto {
  id?: string;
  calle: string;
  numero: string;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
  direccionCompleta?: string;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface CreateDomicilioSucursalDto {
  calle: string;
  numero: string;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
}

// ================================
// EMPRESA INTERFACES
// ================================

export interface EmpresaDto {
  id: string;
  nombre: string;
  logoUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ================================
// SUCURSAL INTERFACES
// ================================

export interface SucursalDto {
  id: string;
  nombre: string;
  horarioApertura: string; // Time format HH:mm:ss
  horarioCierre: string; // Time format HH:mm:ss
  activa: boolean;
  empresa?: EmpresaDto | null;
  empresaId?: string;
  domicilio?: DomicilioSucursalDto | null;
  promociones?: any[]; // Array of promotions (can be detailed later)
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface CreateSucursalDto {
  nombre: string;
  horarioApertura: string; // Time format HH:mm:ss
  horarioCierre: string; // Time format HH:mm:ss
  activa?: boolean; // Default true
  empresaId: string; // Required - reference to empresa
  domicilio: CreateDomicilioSucursalDto; // Required - embedded domicilio data
}

export interface UpdateSucursalDto extends Partial<CreateSucursalDto> {
  id?: string; // Optional for update operations
}

// ================================
// QUERY AND PAGINATION INTERFACES
// ================================

export interface GetSucursalesQueryDto {
  id?: string;
  nombre?: string;
  localidad?: string;
  activa?: boolean;
  empresaId?: string;
  page?: number;
  limit?: number;
  sortBy?: 'nombre' | 'horarioApertura' | 'horarioCierre' | 'createdAt';
  order?: 'ASC' | 'DESC';
  [key: string]: string | number | boolean | undefined;
}

export interface PaginatedSucursalesResponse {
  data: SucursalDto[];
  total: number;
  page: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
}

// ================================
// SPECIALIZED INTERFACES
// ================================

export interface SucursalActivaDto extends SucursalDto {
  activa: true;
}

export interface SucursalConPromocionesDto extends SucursalDto {
  promociones: Array<{
    id: string;
    denominacion: string;
    activa: boolean;
    vigente: boolean;
  }>;
}

// ================================
// VALIDATION INTERFACES
// ================================

export interface ValidacionHorarioDto {
  valido: boolean;
  errores: string[];
  advertencias?: string[];
}

export interface ValidacionDomicilioDto {
  valido: boolean;
  errores: string[];
  sugerencias?: string[];
}

// ================================
// BULK OPERATIONS INTERFACES
// ================================

export interface BulkOperationSucursalDto {
  ids: string[];
  operacion: 'activar' | 'desactivar' | 'eliminar';
  fecha?: string; // For scheduled operations
}

export interface BulkOperationResultDto {
  exitoso: string[];
  fallidos: Array<{
    id: string;
    motivo: string;
  }>;
  resumen: {
    total: number;
    exitosos: number;
    fallidos: number;
  };
}

// ================================
// EXPORT ALL TYPES
// ================================

export type {
  // Main interfaces
  SucursalDto as Sucursal,
  CreateSucursalDto as CreateSucursal,
  UpdateSucursalDto as UpdateSucursal,
  DomicilioSucursalDto as DomicilioSucursal,
  CreateDomicilioSucursalDto as CreateDomicilioSucursal,
  EmpresaDto as Empresa,
  // Query interfaces
  GetSucursalesQueryDto as GetSucursalesQuery,
  PaginatedSucursalesResponse as PaginatedSucursales,
  // Specialized interfaces
  SucursalActivaDto as SucursalActiva,
  SucursalConPromocionesDto as SucursalConPromociones,
  // Validation interfaces
  ValidacionHorarioDto as ValidacionHorario,
  ValidacionDomicilioDto as ValidacionDomicilio,
  // Bulk operation interfaces
  BulkOperationSucursalDto as BulkOperationSucursal,
  BulkOperationResultDto as BulkOperationResult,
};
