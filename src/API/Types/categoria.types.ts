/**
 * Interfaces para la gestión de categorías
 * Basado en la documentación de endpoints del backend
 */

export interface CreateCategoriaDto {
  denominacion: string;
  descripcion?: string;
  urlImagen?: string;
  idSucursal?: string; // Campo del backend para sucursal
}

export interface CategoriaDto {
  id: string;
  denominacion: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  eliminado?: boolean;
  descripcion?: string;
  urlImagen?: string;
  idSucursal?: string;
  sucursal?: {
    id: string;
    nombre: string;
  };
  cantidadArticulosManufacturados?: number;
}

export interface UpdateCategoriaDto {
  denominacion?: string;
  descripcion?: string;
  urlImagen?: string;
  idSucursal?: string;
}

export interface GetCategoriasQueryDto {
  denominacion?: string;
  esPadre?: boolean;
}
