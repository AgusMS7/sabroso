/**
 * Servicio para centralizar llamadas del Dashboard a endpoints reales del backend
 */
import apiService from './ApiService';
import pedidoService from './PedidoService';

// Tipos básicos
export interface VentaMetricasDia {
  periodo: string; // YYYY-MM-DD
  cantidadFacturas: number;
  ingresosTotales: number;
  promedioFactura: number;
}

export interface ResumenVentas {
  ventasHoy: number;
  ventasSemana: number;
  tendenciaSemanal: number; // porcentaje variación vs promedio días previos
  dias: VentaMetricasDia[];
}

export interface RankingProductoItem {
  posicion: number;
  productoId: string;
  nombreProducto: string;
  cantidadFacturada: number;
  ingresosTotales: number;
  precioPromedio: number;
}

export interface PedidoActivoDashboard {
  id: string;
  estado: string;
  cliente?: string;
  total?: number;
  fechaPedido?: string;
  horaEstimadaFinalizacion?: string;
  tipoEnvio?: string;
  formaPago?: string;
}

class DashboardService {
  private static instance: DashboardService;
  private constructor() {}
  static getInstance() {
    if (!DashboardService.instance) DashboardService.instance = new DashboardService();
    return DashboardService.instance;
  }

  /**
   * Obtiene métricas de ventas usando /factura/metricas/dia para los últimos n días
   */
  async getResumenVentas(dias: number = 7): Promise<ResumenVentas> {
    const fechaHasta = new Date();
    const fechaDesde = new Date();
    fechaDesde.setDate(fechaHasta.getDate() - (dias - 1));

    // El backend expone /facturas/metricas/:tipo (tipo = dia | semana | mes)
    const metricas: VentaMetricasDia[] = await apiService.get(
      'factura/metricas/dia',
      {
        fechaDesde: fechaDesde.toISOString(),
        fechaHasta: fechaHasta.toISOString(),
      }
    );

    // Normalizar: asegurar un array con cada día del rango
    const mapa = new Map<string, VentaMetricasDia>();
    metricas.forEach(m => {
      const key = typeof m.periodo === 'string' ? m.periodo.substring(0,10) : String(m.periodo).substring(0,10);
      mapa.set(key, {
        periodo: key,
        cantidadFacturas: m.cantidadFacturas || 0,
        ingresosTotales: m.ingresosTotales || 0,
        promedioFactura: m.promedioFactura || 0
      });
    });
    const diasCompleto: VentaMetricasDia[] = [];
    const cursor = new Date(fechaDesde);
    while (cursor <= fechaHasta) {
      const key = cursor.toISOString().substring(0,10);
      if (!mapa.has(key)) {
        mapa.set(key, { periodo: key, cantidadFacturas: 0, ingresosTotales: 0, promedioFactura: 0 });
      }
      diasCompleto.push(mapa.get(key)!);
      cursor.setDate(cursor.getDate() + 1);
    }

  // Clave de hoy usando zona local (evita desfases UTC)
  const pad = (n:number) => n.toString().padStart(2,'0');
  const nowLocal = new Date();
  const hoyStr = `${nowLocal.getFullYear()}-${pad(nowLocal.getMonth()+1)}-${pad(nowLocal.getDate())}`;
  let ventasHoy = mapa.get(hoyStr)?.ingresosTotales || 0;
    const ventasSemana = diasCompleto.reduce((acc, m) => acc + (m.ingresosTotales || 0), 0);

    const previos = diasCompleto.filter(m => m.periodo !== hoyStr);
    const sumaPrevios = previos.reduce((a, m) => a + m.ingresosTotales, 0);
    const promedioPrevios = previos.length ? sumaPrevios / previos.length : ventasHoy;
    const tendenciaSemanal = promedioPrevios > 0
      ? Number((((ventasHoy - promedioPrevios) / promedioPrevios) * 100).toFixed(2))
      : 0;

    // Fallback: si todo vino 0 pero sabemos que existen facturas (posible desfase de fechas) intentamos dashboard o list
    if (ventasHoy === 0 && ventasSemana === 0) {
      try {
        // Intentar dashboard agregado
        const dash: any = await apiService.get('factura/dashboard', {
          fechaDesde: fechaDesde.toISOString(),
          fechaHasta: fechaHasta.toISOString()
        });
        if (dash?.facturacionPorDia || dash?.estadisticas?.facturacionPorDia) {
          const serie = (dash.facturacionPorDia || dash.estadisticas?.facturacionPorDia) as any[];
          if (Array.isArray(serie) && serie.length) {
            // Normalizar valores
            const serieMap = new Map<string, number>();
            serie.forEach(d => {
              const key = (d.fecha || d.periodo || '').toString().substring(0,10);
              const total = Number(d.total || d.ingresosTotales || 0);
              if (key) serieMap.set(key, total);
            });
            ventasHoy = serieMap.get(hoyStr) || 0;
          }
        } else {
          // Último fallback: leer lista de facturas (primeras 200) y computar manual
          const list: any = await apiService.get('factura/list', { page:1, limit:200 });
            const arr = Array.isArray(list?.data) ? list.data : Array.isArray(list) ? list : [];
            const facturasEnRango = arr.filter((f:any) => {
              const fecha = new Date(f.fechaFacturacion || f.createdAt || f.fecha);
              return fecha >= fechaDesde && fecha <= fechaHasta;
            });
            ventasHoy = facturasEnRango.filter((f:any) => {
              const fecha = new Date(f.fechaFacturacion || f.createdAt || f.fecha);
              return fecha.getFullYear() === nowLocal.getFullYear() && fecha.getMonth() === nowLocal.getMonth() && fecha.getDate() === nowLocal.getDate();
            }).reduce((acc:number, f:any) => acc + Number(f.totalVenta || f.total || 0), 0);
        }
      } catch { /* ignorar */ }
    }

    return { ventasHoy, ventasSemana, tendenciaSemanal, dias: diasCompleto };
  }

  /** Ranking de productos (top N) */
  async getRankingProductos(limit: number = 10): Promise<RankingProductoItem[]> {
    try {
      console.log('[DashboardService] solicitando ranking productos backend...');
      const ranking: any[] = await apiService.get('factura/ranking/productos');
      console.log('[DashboardService] ranking bruto recibido:', ranking);
      return ranking
        .map((r, i) => ({
          posicion: i + 1,
          productoId: r.productoId || r.id || `p-${i}`,
          nombreProducto: r.nombreProducto || r.denominacion || r.nombre || '—',
          cantidadFacturada: Number(r.cantidadFacturada || r.cantidad || 0),
          ingresosTotales: Number(r.ingresosTotales || r.total || 0),
          precioPromedio: Number(r.precioPromedio || (r.ingresosTotales && r.cantidadFacturada ? r.ingresosTotales / r.cantidadFacturada : 0))
        }))
        .sort((a,b) => b.cantidadFacturada - a.cantidadFacturada)
        .slice(0, limit);
    } catch {
      // Fallback: derivar de facturas list
      try {
        console.warn('[DashboardService] fallo ranking directo, intentando dashboard general');
        try {
          const dash: any = await apiService.get('factura/dashboard');
          const arr = dash?.rankingProductos || dash?.ranking || [];
          if (Array.isArray(arr) && arr.length) {
            return arr
              .map((r: any, i: number) => ({
                posicion: i + 1,
                productoId: r.productoId || r.id || `p-${i}`,
                nombreProducto: r.nombreProducto || r.denominacion || r.nombre || '—',
                cantidadFacturada: Number(r.cantidadFacturada || r.cantidad || 0),
                ingresosTotales: Number(r.ingresosTotales || r.total || 0),
                precioPromedio: Number(r.precioPromedio || (r.ingresosTotales && r.cantidadFacturada ? r.ingresosTotales / r.cantidadFacturada : 0))
              }))
              .sort((a,b) => b.cantidadFacturada - a.cantidadFacturada)
              .slice(0, limit);
          }
        } catch {}
        const list: any = await apiService.get('factura/list', { page:1, limit:200 });
        const arr = Array.isArray(list?.data) ? list.data : Array.isArray(list) ? list : [];
        const conteo = new Map<string, { nombre:string; cantidad:number; total:number }>();
        arr.forEach((f:any) => {
          (f.detalles || f.detalleFactura || []).forEach((d:any) => {
            const id = d.articuloManufacturadoId || d.idArticuloManufacturado || d.articuloManufacturado?.id;
            const nombre = d.articuloManufacturado?.denominacion || d.denominacion || 'Producto';
            const cant = Number(d.cantidad || 0);
            const sub = Number(d.subtotal || 0);
            if (!id) return;
            const prev = conteo.get(id) || { nombre, cantidad:0, total:0 };
            prev.cantidad += cant;
            prev.total += sub;
            conteo.set(id, prev);
          });
        });
        return Array.from(conteo.entries())
          .map(([id, v], i) => ({
            posicion: i+1,
            productoId: id,
            nombreProducto: v.nombre,
            cantidadFacturada: v.cantidad,
            ingresosTotales: v.total,
            precioPromedio: v.cantidad ? v.total / v.cantidad : 0
          }))
          .sort((a,b) => b.cantidadFacturada - a.cantidadFacturada)
          .slice(0, limit);
      } catch { return []; }
    }
  }

  /** Pedidos activos en cola */
  async getPedidosActivos(): Promise<PedidoActivoDashboard[]> {
    try {
      const queue = await apiService.get<any[]>('pedidos/queue/active');
      if (Array.isArray(queue) && queue.length) {
        // El backend ahora envía total, clienteNombre y formaPago directamente
        return queue.map(q => ({
          id: q.id,
          estado: q.estado,
          cliente: q.clienteNombre || q.cliente?.nombre || '—',
          total: q.total ?? q.totalVenta ?? 0,
          fechaPedido: q.fechaPedido,
          horaEstimadaFinalizacion: q.horaEstimadaFinalizacion,
          tipoEnvio: q.tipoEnvio,
          formaPago: q.formaPago
        })).sort((a,b) => {
          const fa = a.fechaPedido ? new Date(a.fechaPedido).getTime() : 0;
          const fb = b.fechaPedido ? new Date(b.fechaPedido).getTime() : 0;
          return fb - fa; // más recientes primero
        });
      }
    } catch (e) {
      // fallback a múltiples estados clásicos
      const estadosActivos = ['PENDIENTE_PAGO','PAGADO','PREPARACION','PENDIENTE_ENTREGA','EN_CAMINO'];
      const pedidos: PedidoActivoDashboard[] = [];
      for (const est of estadosActivos) {
        try {
          const arr = await pedidoService.getPedidosByEstado(est as any);
          arr.forEach(p => pedidos.push({
            id: (p as any).id,
            estado: (p as any).estado,
            cliente: (p as any).cliente?.nombre || '—',
            total: (p as any).total,
            fechaPedido: (p as any).fechaPedido,
            horaEstimadaFinalizacion: (p as any).horaEstimadaFinalizacion,
            tipoEnvio: (p as any).tipoEnvio,
            formaPago: (p as any).formaPago
          }));
        } catch { /* ignorar estado fallido */ }
      }
      return pedidos;
    }
    return [];
  }

  /** Pedidos pendientes (cajero) */
  async getPedidosPendientes(): Promise<{id:string; estado:string;}[]> {
    try {
      const pendientes = await apiService.get<any[]>('pedidos/cajero/pendientes');
      if (Array.isArray(pendientes)) {
        return pendientes.map(p => ({ id: p.id, estado: p.estado }));
      }
    } catch (e) {
      // fallback: usar estados puntuales
      const estados = ['PENDIENTE_PAGO','PENDIENTE_ENTREGA'];
      const lista: {id:string; estado:string;}[] = [];
      for (const est of estados) {
        try {
          const arr = await pedidoService.getPedidosByEstado(est as any);
          arr.forEach(p => lista.push({ id: (p as any).id, estado: (p as any).estado }));
        } catch {}
      }
      return lista;
    }
    return [];
  }

  /** Insumos con stock crítico (stockActual <= stockMinimo) */
  async getStockCritico(limit: number = 10): Promise<{id:string; denominacion:string; stockActual:number; stockMinimo:number;}[]> {
    try {
  console.log('[DashboardService] solicitando insumos para stock crítico');
  const insumos = await apiService.get<any[]>('articulos-insumo');
  console.log('[DashboardService] insumos recibidos:', Array.isArray(insumos)? insumos.length : typeof insumos);
      if (!Array.isArray(insumos)) return [];
      const criticos = insumos.filter(i => typeof i.stockActual === 'number' && typeof i.stockMinimo === 'number' && i.stockActual <= i.stockMinimo)
        .sort((a,b) => (a.stockActual - a.stockMinimo) - (b.stockActual - b.stockMinimo))
        .slice(0, limit)
        .map(i => ({ id: i.id, denominacion: i.denominacion, stockActual: i.stockActual, stockMinimo: i.stockMinimo }));
      return criticos;
    } catch { return []; }
  }

  /** Todos los insumos en stock crítico (sin límite) */
  async getStockCriticoAll(): Promise<{id:string; denominacion:string; stockActual:number; stockMinimo:number;}[]> {
    try {
      console.log('[DashboardService] usando endpoint específico /articulos-insumo/stock-critico');
      const criticos = await apiService.get<any[]>('articulos-insumo/stock-critico');
      console.log('[DashboardService] stock crítico recibido:', criticos);
      return Array.isArray(criticos) ? criticos : [];
    } catch (error) {
      console.error('[DashboardService] error en stock crítico específico, fallback a método original:', error);
      // Fallback al método original
      try {
        const insumos = await apiService.get<any[]>('articulos-insumo');
        if (!Array.isArray(insumos)) return [];
        return insumos
          .filter(i => typeof i.stockActual === 'number' && typeof i.stockMinimo === 'number' && i.stockActual <= i.stockMinimo)
          .sort((a,b) => (a.stockActual - a.stockMinimo) - (b.stockActual - b.stockMinimo))
          .map(i => ({ id: i.id, denominacion: i.denominacion, stockActual: i.stockActual, stockMinimo: i.stockMinimo }));
      } catch { return []; }
    }
  }

  /** Facturas recientes (últimas N) usando /factura/list paginado */
  async getFacturasRecientes(limit: number = 5): Promise<{id:string; estado:string; total:number; fecha:string;}[]> {
    try {
      const resp = await apiService.get<any>('factura/list', { page: 1, limit });
      const arr = Array.isArray(resp?.data) ? resp.data : Array.isArray(resp) ? resp : [];
      return arr.map((f: any) => ({
        id: f.id,
        estado: f.estado || f.formaPago || '—',
        total: f.totalVenta || f.total || 0,
        fecha: f.fechaFacturacion || f.createdAt
      }));
    } catch { return []; }
  }

  /** Alertas: combina stock crítico y pedidos demorados simples */
  async getAlertas(): Promise<{mensaje:string; tipo:string;}[]> {
    const alertas: {mensaje:string; tipo:string;}[] = [];
    try {
      const criticos = await this.getStockCritico(5);
      criticos.forEach(c => alertas.push({ mensaje: `Stock crítico: ${c.denominacion} (${c.stockActual}/${c.stockMinimo})`, tipo: 'stock' }));
    } catch {}
    try {
      const activos = await this.getPedidosActivos();
      const ahora = Date.now();
      activos.forEach(p => {
        if (p.horaEstimadaFinalizacion) {
          const fin = new Date(p.horaEstimadaFinalizacion).getTime();
          if (!isNaN(fin) && fin + 5*60*1000 < ahora && ['PREPARACION','PENDIENTE_ENTREGA','EN_CAMINO'].includes(p.estado)) {
            alertas.push({ mensaje: `Pedido demorado: #${p.id.substring(0,8)} (${p.estado})`, tipo: 'pedido' });
          }
        }
      });
    } catch {}
    return alertas;
  }
}

export const dashboardService = DashboardService.getInstance();
export default dashboardService;
