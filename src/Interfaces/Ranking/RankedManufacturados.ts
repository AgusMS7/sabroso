export interface RankedManufacturados {
  [key: string]: number | string | undefined;
  id?: string;
  cantidadVendida: number;
  costo: number;
  costoTotal: number;
  denominacion: string;
  precioVenta: number;
  utilidadTotal: number;
  ventaTotal: number;
}
