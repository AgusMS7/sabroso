export interface Domicilio {
  id: string | null; // Cambiado a string para UUIDs
  calle: string | null;
  numero: string | null;
  localidad: string | null;
  codigoPostal: string | null;
  esDepartamento?: boolean;
  pisoDpto?: string;
  numeroDpto?: string;
  auth0Id?: string;
  clienteId?: string;
  direccionCompleta?: string; // Campo opcional para cuando solo tenemos la dirección formateada
}
