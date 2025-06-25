import { Base } from '../../API/BaseAPIInterface';

export interface ArticuloManufacturado extends Base {
  denominacion: string | null;
  descripcion: string | null;
  precioVenta: number | null;
  urlImagen: string | null;
  tiempoEstimadoCocina: number | null;
  cantidad?: number; // Cantidad para uso en el carrito
  categoriaId?: string | null;
  costo?: number | null; // <--- agregado para compatibilidad backend
  // Permitir categoría embebida desde el backend
  categoria?: {
    id: string;
    denominacion: string;
    // Puedes agregar más campos si el backend los envía
  };
  categoriaNombre?: string;
  fechaAlta?: string | Date;
  fechaModificacion?: string | Date;
  fechaBaja?: string | Date | null;
}
