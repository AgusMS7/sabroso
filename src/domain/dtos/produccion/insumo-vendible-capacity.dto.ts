export interface InsumoVendibleCapacityDto {
  id: string;
  denominacion: string;
  stockActual: number;
  stockMinimo: number;
  stockMaximo: number | null;
  unidadMedida: string;
  esCritico: boolean;
}
