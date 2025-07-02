import { Base } from '../../API/BaseAPIInterface';

export interface DomicilioSucursal extends Base {
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
  direccionCompleta?: string;
}

export interface CreateDomicilioSucursalDto {
  calle: string;
  numero: number;
  codigoPostal: string;
  localidad: string;
  numeroDpto?: number;
  pisoDpto?: number;
}

export interface UpdateDomicilioSucursalDto extends Partial<CreateDomicilioSucursalDto> {}
