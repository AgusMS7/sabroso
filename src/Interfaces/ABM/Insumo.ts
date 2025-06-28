import { Base } from '../../API/BaseAPIInterface';

// Representa la estructura de un Rubro de Artículo (para la categoría del insumo)
export interface RubroArticulo {
  id: string;
  denominacion: string;
  // Puedes añadir más campos si son necesarios desde el backend
}

// Representa la estructura de una Unidad de Medida
export interface UnidadDeMedida {
  id: string;
  denominacion: string;
  abreviatura: string;
  // Puedes añadir más campos si son necesarios desde el backend
}

export interface CreateInsumoDto {
  denominacion: string;
  precioCompra: number;
  stockActual: number;
  stockMinimo: number;
  stockMaximo: number;
  esParaElaborar: boolean;
  precioVenta?: number;
  urlImagen?: string;
  rubroArticuloId: string;
  unidadMedidaId: string;
}

export interface InsumoDto extends Base {
  denominacion: string;
  precioCompra: number | string; // El backend puede devolver string, convertir a number
  stockActual: number;
  stockMinimo: number;
  stockMaximo: number;
  esParaElaborar: boolean;
  precioVenta?: number;
  urlImagen?: string;
  rubroArticuloId: string;
  unidadMedidaId: string;
  rubroArticulo?: RubroArticulo; // Objeto embebido
  unidadMedida?: UnidadDeMedida; // Objeto embebido
  // Campos de BaseAPIInterface ya están incluidos (id, createdAt, updatedAt, deletedAt)
}

export interface UpdateStockDto {
  stock: number;
  precio?: number; // Opcional, según la guía
} 