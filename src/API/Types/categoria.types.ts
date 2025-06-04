/**
 * Interfaces para la gestión de categorías
 * Basado en la documentación de endpoints del backend
 */

export interface CreateCategoriaDto {
  denominacion: string;
  categoriaId?: string; // Para subcategorías
}

export interface CategoriaDto {
  id: string;
  denominacion: string;
  categoriaId?: string;
  fechaAlta?: Date;
  fechaModificacion?: Date;
  eliminado?: boolean;
  subcategorias?: CategoriaDto[];
  categoria?: CategoriaDto; // Categoría padre
}

export interface UpdateCategoriaDto {
  denominacion?: string;
  categoriaId?: string;
}

export interface GetCategoriasQueryDto {
  denominacion?: string;
  esPadre?: boolean;
}
