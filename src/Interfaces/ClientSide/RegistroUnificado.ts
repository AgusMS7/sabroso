import { Role } from '../Role';

export interface UsuarioDTO {
  id?: string;
  _id?: string;
  auth0Id?: string;
  username: string;
  email?: string;
  role: Role;
}

export interface ClienteDTO {
  id?: string;
  _id?: string;
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  fechaNacimiento?: string;
  usuarioId?: string;
  domicilioId?: string;
  nombreCompleto?: string;
  cantidadPedidos?: number;
  createdAt?: string;
  productosFavoritosIds?: string[];
}

export interface DomicilioDTO {
  id?: string;
  _id?: string;
  calle: string;
  numero: number;
  localidad: string;
  codigoPostal: string;
  numeroDpto?: number;
  pisoDpto?: number;
  clienteId?: string;
}

export interface RegistroFormData {
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  fechaNacimiento?: string;
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
}

export interface VerificarUsuarioResponse {
  usuario: UsuarioDTO;
  tieneCliente: boolean;
  cliente?: ClienteDTO;
  domicilios?: DomicilioDTO[];
}

export interface RegistroCompletoResponse {
  usuario: UsuarioDTO;
  cliente: ClienteDTO;
  domicilio: DomicilioDTO;
  error?: string;
  userId?: string;
  clienteId?: string;
  domicilioId?: string;
} 