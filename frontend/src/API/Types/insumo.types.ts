// Interfaces para artículos insumo basadas en los DTOs del backend

export interface UnidadMedidaDto {
  id: string;
  denominacion: string;
  abreviatura: string;
}

export interface RubroArticuloDto {
  id: string;
  denominacion: string;
}

export interface SerializerArticuloInsumoDto {
  id: string;
  createdAt: string;
  deletedAt?: string;
  denominacion: string;
  urlImagen?: string;
  precioCompra: number;
  stockActual: number;
  stockMinimo: number;
  stockMaximo?: number;
  esParaElaborar?: boolean;
  precioVenta?: number;
  unidadMedidaId: string;
  rubroArticuloId: string;
  unidadMedida?: UnidadMedidaDto;
  rubroArticulo?: RubroArticuloDto;
} 