import { Observable, from } from 'rxjs';
import { map } from 'rxjs/operators';
import { apiService } from './ApiService';
import { SerializerArticuloInsumoDto } from '../Types/insumo.types.ts';

// Interfaz para convertir insumo a formato compatible con ProductCard
export interface InsumoVendibleParaProducto {
  id: string;
  denominacion: string;
  descripcion?: string;
  precioVenta: number;
  urlImagen?: string;
  categoria?: {
    id: string;
    denominacion: string;
  };
  categoriaId: string; // Campo requerido para compatibilidad
  // Campos específicos del insumo
  stockActual: number;
  stockMinimo: number;
  stockMaximo?: number;
  unidadMedida?: {
    id: string;
    denominacion: string;
    abreviatura: string;
  };
  rubroArticulo?: {
    id: string;
    denominacion: string;
  };
  // Campos para compatibilidad con ArticuloManufacturado
  fechaAlta?: Date;
  fechaBaja?: Date;
  activo: boolean;
  detalles?: [];
  imagenes?: [];
  tiempoEstimadoCocina: number;
}

export class InsumosVendiblesService {
  private static instance: InsumosVendiblesService;

  private constructor() {}

  public static getInstance(): InsumosVendiblesService {
    if (!InsumosVendiblesService.instance) {
      InsumosVendiblesService.instance = new InsumosVendiblesService();
    }
    return InsumosVendiblesService.instance;
  }

  /**
   * Obtiene todos los insumos vendibles y los convierte al formato esperado por ProductCard
   */
  getInsumosVendiblesParaProductos(): Observable<InsumoVendibleParaProducto[]> {
    return from(apiService.get<SerializerArticuloInsumoDto[]>('/articulos-insumo/vendibles'))
      .pipe(
        map((insumos: SerializerArticuloInsumoDto[]) => 
          insumos.map(insumo => this.convertirInsumoAProducto(insumo))
        )
      );
  }

  /**
   * Convierte un insumo a formato compatible con ProductCard
   */
  private convertirInsumoAProducto(insumo: SerializerArticuloInsumoDto): InsumoVendibleParaProducto {
    // Usar precio de venta si está disponible, sino usar precio de compra como fallback
    const precioVenta = insumo.precioVenta ?? insumo.precioCompra;
    
    // Mostrar advertencia si no tiene precio de venta configurado
    if (!insumo.precioVenta) {
      console.warn(`⚠️ Insumo "${insumo.denominacion}" no tiene precio de venta configurado. Usando precio de compra: $${insumo.precioCompra}`);
    }
    
    return {
      id: insumo.id,
      denominacion: insumo.denominacion,
      descripcion: `${insumo.rubroArticulo?.denominacion || 'Producto'} - ${insumo.stockActual} ${insumo.unidadMedida?.abreviatura || 'unidades'} disponibles`,
      precioVenta: precioVenta,
      urlImagen: insumo.urlImagen,
      categoria: {
        id: insumo.rubroArticuloId,
        denominacion: insumo.rubroArticulo?.denominacion || 'Productos'
      },
      categoriaId: insumo.rubroArticuloId, // Campo requerido para compatibilidad
      stockActual: insumo.stockActual,
      stockMinimo: insumo.stockMinimo,
      stockMaximo: insumo.stockMaximo,
      unidadMedida: insumo.unidadMedida,
      rubroArticulo: insumo.rubroArticulo,
      fechaAlta: new Date(insumo.createdAt),
      fechaBaja: insumo.deletedAt ? new Date(insumo.deletedAt) : undefined,
      activo: !insumo.deletedAt,
      detalles: [],
      imagenes: [],
      tiempoEstimadoCocina: 0 // Los insumos no requieren cocción
    };
  }
} 