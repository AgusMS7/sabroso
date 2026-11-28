/**
 * Interfaces para la gestión de clientes
 * Basado en la documentación de endpoints del backend
 */

export interface CreateClienteDto {
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  fechaNacimiento?: string | Date;
  usuarioId?: string;
  domicilioId?: string;
}

export interface ClienteDto {
  id: string;
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  fechaNacimiento?: Date | string;
  usuarioId?: string;
  domicilioId?: string;
  nombreCompleto?: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  eliminado?: boolean;
  domicilios?: any[];
  pedidos?: any[];
  favoritos?: any[];
}

export interface UpdateClienteDto {
  nombre?: string;
  apellido?: string;
  telefono?: string;
  email?: string;
  fechaNacimiento?: string | Date;
  domicilioId?: string;
}

export interface ClienteFavoritoDto {
  clienteId: string;
  articuloManufacturadoId: string;
  fechaAgregado?: Date;
}

export interface GetClientesQueryDto {
  nombre?: string;
  apellido?: string;
  email?: string;
  telefono?: string;
  usuarioId?: string;
  [key: string]: string | number | boolean | undefined; // Índice de firma para compatibilidad con QueryParams
}
