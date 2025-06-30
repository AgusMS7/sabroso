// DTO para la capacidad de producción de un artículo manufacturado
export interface CapacidadProduccion {
  articuloManufacturadoId: string;
  nombre: string;
  maxProduccion: number;
  puedeSerFabricado: boolean;
  insumos: Array<{
    insumoId: string;
    nombre: string;
    cantidadNecesaria: number;
    stockActual: number;
    unidadMedida?: string;
  }>;
  insumosLimitantes: Array<{
    insumoId: string;
    nombre: string;
    cantidadNecesaria: number;
    stockActual: number;
    unidadMedida?: string;
  }>;
  mensaje?: string;
}
