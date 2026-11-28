/**
 * Servicio especializado para manejo de detalles de pedido
 * Incluye funcionalidades de búsqueda, filtrado y transformación
 */

import { 
  DetallePedidoCompleto, 
  TipoProductoPedido, 
  FiltrosDetallePedido, 
  EstadisticasPedido,
  ResumenPedido 
} from '../Interfaces/PedidoDetalle';
import { pedidoService } from '../API/Services/PedidoService';

export class DetallePedidoService {
  private static instance: DetallePedidoService;

  private constructor() {}

  public static getInstance(): DetallePedidoService {
    if (!DetallePedidoService.instance) {
      DetallePedidoService.instance = new DetallePedidoService();
    }
    return DetallePedidoService.instance;
  }

  /**
   * Obtener detalles completos de un pedido
   */
  async obtenerDetallesPedido(pedidoId: string): Promise<ResumenPedido> {
    try {
      console.log('🔍 Obteniendo detalles del pedido:', pedidoId);
      
      const pedido = await pedidoService.getPedidoById(pedidoId);
      const detallesTransformados = this.transformarDetalles(pedido.detalles || []);
      const estadisticas = this.calcularEstadisticas(detallesTransformados);

      const resumen: ResumenPedido = {
        id: pedido.id,
        fechaPedido: pedido.fechaPedido ? 
          (typeof pedido.fechaPedido === 'string' ? pedido.fechaPedido : pedido.fechaPedido.toISOString()) : 
          new Date().toISOString(),
        total: pedido.total || 0,
        estado: pedido.estado || 'PENDIENTE',
        tipoEnvio: pedido.tipoEnvio || 'TAKE_AWAY',
        cantidadItems: detallesTransformados.length,
        detalles: detallesTransformados,
        estadisticas
      };

      console.log('✅ Resumen de pedido generado:', resumen);
      return resumen;
    } catch (error) {
      console.error('❌ Error al obtener detalles del pedido:', error);
      throw error;
    }
  }

  /**
   * Transformar detalles del backend al formato completo del frontend
   */
  private transformarDetalles(detallesRaw: any[]): DetallePedidoCompleto[] {
    return detallesRaw.map(detalle => {
      // Determinar tipo de producto
      let tipoProducto: TipoProductoPedido;
      let nombreProducto: string;
      let precioUnitario: number;
      let imagenUrl: string | null = null;

      if (detalle.articuloManufacturado) {
        tipoProducto = TipoProductoPedido.ARTICULO_MANUFACTURADO;
        nombreProducto = detalle.articuloManufacturado.denominacion;
        precioUnitario = detalle.articuloManufacturado.precioVenta;
        imagenUrl = detalle.articuloManufacturado.urlImagen || null;
      } else if (detalle.articuloInsumo) {
        tipoProducto = TipoProductoPedido.ARTICULO_INSUMO;
        nombreProducto = detalle.articuloInsumo.denominacion;
        precioUnitario = detalle.articuloInsumo.precioCompra;
      } else if (detalle.promocion) {
        tipoProducto = TipoProductoPedido.PROMOCION;
        nombreProducto = detalle.promocion.denominacion;
        precioUnitario = detalle.promocion.precioPromocional;
        imagenUrl = detalle.promocion.urlImagen || null;
      } else {
        tipoProducto = TipoProductoPedido.ARTICULO_MANUFACTURADO; // Fallback
        nombreProducto = 'Producto desconocido';
        precioUnitario = 0;
      }

      const detalleCompleto: DetallePedidoCompleto = {
        id: detalle.id,
        cantidad: detalle.cantidad,
        subtotal: parseFloat(detalle.subtotal) || 0,
        subtotalCosto: detalle.subtotalCosto ? parseFloat(detalle.subtotalCosto) : undefined,
        tipoProducto,
        articuloManufacturado: detalle.articuloManufacturado,
        articuloInsumo: detalle.articuloInsumo,
        promocion: detalle.promocion,
        nombreProducto,
        precioUnitario,
        imagenUrl,
        tipoProductoLegible: this.obtenerTipoLegible(tipoProducto)
      };

      return detalleCompleto;
    });
  }

  /**
   * Filtrar detalles según criterios
   */
  filtrarDetalles(detalles: DetallePedidoCompleto[], filtros: FiltrosDetallePedido): DetallePedidoCompleto[] {
    let detallesFiltrados = [...detalles];

    // Filtrar por tipo de producto
    if (filtros.tipoProducto && filtros.tipoProducto.length > 0) {
      detallesFiltrados = detallesFiltrados.filter(detalle => 
        filtros.tipoProducto!.includes(detalle.tipoProducto!)
      );
    }

    // Filtrar por nombre
    if (filtros.nombreProducto) {
      const termino = filtros.nombreProducto.toLowerCase();
      detallesFiltrados = detallesFiltrados.filter(detalle =>
        detalle.nombreProducto.toLowerCase().includes(termino)
      );
    }

    // Filtrar por rango de precios
    if (filtros.rangoPrecios) {
      detallesFiltrados = detallesFiltrados.filter(detalle =>
        detalle.precioUnitario >= filtros.rangoPrecios!.min &&
        detalle.precioUnitario <= filtros.rangoPrecios!.max
      );
    }

    // Filtrar por cantidad mínima
    if (filtros.cantidadMinima) {
      detallesFiltrados = detallesFiltrados.filter(detalle =>
        detalle.cantidad >= filtros.cantidadMinima!
      );
    }

    return detallesFiltrados;
  }

  /**
   * Calcular estadísticas del pedido
   */
  private calcularEstadisticas(detalles: DetallePedidoCompleto[]): EstadisticasPedido {
    const stats: EstadisticasPedido = {
      totalArticulosManufacturados: 0,
      totalInsumos: 0,
      totalPromociones: 0,
      totalItems: detalles.length,
      totalValor: 0,
      promedioPrecios: 0,
      productoMasCaro: null,
      productoMasBarato: null
    };

    if (detalles.length === 0) return stats;

    let sumaPrecios = 0;
    let precioMasCaro = 0;
    let precioMasBarato = Infinity;

    detalles.forEach(detalle => {
      // Contar por tipo
      switch (detalle.tipoProducto) {
        case TipoProductoPedido.ARTICULO_MANUFACTURADO:
          stats.totalArticulosManufacturados++;
          break;
        case TipoProductoPedido.ARTICULO_INSUMO:
          stats.totalInsumos++;
          break;
        case TipoProductoPedido.PROMOCION:
          stats.totalPromociones++;
          break;
      }

      // Calcular valores
      stats.totalValor += detalle.subtotal;
      sumaPrecios += detalle.precioUnitario;

      // Encontrar más caro
      if (detalle.precioUnitario > precioMasCaro) {
        precioMasCaro = detalle.precioUnitario;
        stats.productoMasCaro = detalle;
      }

      // Encontrar más barato
      if (detalle.precioUnitario < precioMasBarato) {
        precioMasBarato = detalle.precioUnitario;
        stats.productoMasBarato = detalle;
      }
    });

    stats.promedioPrecios = sumaPrecios / detalles.length;

    return stats;
  }

  /**
   * Búsqueda avanzada en detalles
   */
  buscarEnDetalles(detalles: DetallePedidoCompleto[], termino: string): DetallePedidoCompleto[] {
    if (!termino.trim()) return detalles;

    const terminoLower = termino.toLowerCase();
    
    return detalles.filter(detalle => {
      return (
        detalle.nombreProducto.toLowerCase().includes(terminoLower) ||
        detalle.tipoProductoLegible.toLowerCase().includes(terminoLower) ||
        detalle.id.toLowerCase().includes(terminoLower) ||
        detalle.subtotal.toString().includes(terminoLower) ||
        detalle.cantidad.toString().includes(terminoLower)
      );
    });
  }

  /**
   * Agrupar detalles por tipo de producto
   */
  agruparPorTipo(detalles: DetallePedidoCompleto[]): Record<TipoProductoPedido, DetallePedidoCompleto[]> {
    const grupos: Record<TipoProductoPedido, DetallePedidoCompleto[]> = {
      [TipoProductoPedido.ARTICULO_MANUFACTURADO]: [],
      [TipoProductoPedido.ARTICULO_INSUMO]: [],
      [TipoProductoPedido.PROMOCION]: []
    };

    detalles.forEach(detalle => {
      if (detalle.tipoProducto) {
        grupos[detalle.tipoProducto].push(detalle);
      }
    });

    return grupos;
  }

  /**
   * Ordenar detalles según criterio
   */
  ordenarDetalles(
    detalles: DetallePedidoCompleto[], 
    criterio: 'nombre' | 'precio' | 'cantidad' | 'subtotal' | 'tipo',
    direccion: 'asc' | 'desc' = 'asc'
  ): DetallePedidoCompleto[] {
    const factor = direccion === 'asc' ? 1 : -1;

    return [...detalles].sort((a, b) => {
      let comparison = 0;

      switch (criterio) {
        case 'nombre':
          comparison = a.nombreProducto.localeCompare(b.nombreProducto);
          break;
        case 'precio':
          comparison = a.precioUnitario - b.precioUnitario;
          break;
        case 'cantidad':
          comparison = a.cantidad - b.cantidad;
          break;
        case 'subtotal':
          comparison = a.subtotal - b.subtotal;
          break;
        case 'tipo':
          comparison = (a.tipoProductoLegible || '').localeCompare(b.tipoProductoLegible || '');
          break;
      }

      return comparison * factor;
    });
  }

  /**
   * Obtener tipo legible
   */
  private obtenerTipoLegible(tipo: TipoProductoPedido): string {
    switch (tipo) {
      case TipoProductoPedido.ARTICULO_MANUFACTURADO:
        return 'Artículo Manufacturado';
      case TipoProductoPedido.ARTICULO_INSUMO:
        return 'Insumo';
      case TipoProductoPedido.PROMOCION:
        return 'Promoción';
      default:
        return 'Producto';
    }
  }

  /**
   * Exportar detalles a CSV
   */
  exportarACSV(detalles: DetallePedidoCompleto[], nombreArchivo: string = 'detalles-pedido'): void {
    const headers = ['ID', 'Producto', 'Tipo', 'Cantidad', 'Precio Unitario', 'Subtotal'];
    const csvContent = [
      headers.join(','),
      ...detalles.map(detalle => [
        detalle.id,
        `"${detalle.nombreProducto}"`,
        `"${detalle.tipoProductoLegible}"`,
        detalle.cantidad,
        detalle.precioUnitario.toFixed(2),
        detalle.subtotal.toFixed(2)
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${nombreArchivo}-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  }
}
