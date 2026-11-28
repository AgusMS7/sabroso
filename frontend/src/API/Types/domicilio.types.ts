/**
 * Interfaces para la gestión de domicilios
 * Basado en la documentación de endpoints del backend
 */

export interface CreateDomicilioDto {
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
  clienteId?: string;
}

export interface DomicilioDto {
  id: string;
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
  clienteId?: string;
  direccionCompleta?: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  eliminado?: boolean;
}

export interface UpdateDomicilioDto {
  calle?: string;
  numero?: number;
  codigoPostal?: string;
  localidad?: string;
  numeroDpto?: number;
  pisoDpto?: number;
}

export interface DomicilioFormateadoDto extends DomicilioDto {
  etiqueta?: string; // ej: "Casa", "Trabajo", etc.
  esPrincipal?: boolean;
}

export interface GetDomiciliosQueryDto {
  clienteId?: string;
  auth0Id?: string;
  localidad?: string;
  [key: string]: string | number | boolean | undefined;
}
