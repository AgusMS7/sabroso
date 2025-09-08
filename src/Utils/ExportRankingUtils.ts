import * as XLSX from 'xlsx';

interface ExportManufacturado {
  posicion: number;
  denominacion: string;
  cantidadVendida: number;
  precioVenta: number;
  ventaTotal: number;
  costoTotal: number;
  utilidadTotal: number;
}

interface ExportPromocion {
  posicion: number;
  nombre: string;
  cantidadVendida: number;
  ventaTotal: number;
}

interface ExportInsumoVendible {
  posicion: number;
  denominacion: string;
  cantidadVendida: number;
  ventaTotal: number;
}

type TabKey = 'manufacturados' | 'promociones' | 'insumos' | 'ganancias';

type DataForTab = ExportManufacturado[] | ExportPromocion[] | ExportInsumoVendible[];

interface ExportOptions {
  tab: TabKey;
  data: DataForTab;
  sucursalNombre?: string;
  desde: string; // yyyy-MM-dd
  hasta: string; // yyyy-MM-dd
  meta?: Record<string, any>; // datos adicionales (ej: granularidad)
}

const SHEET_HEADERS: Record<TabKey, string[]> = {
  manufacturados: ['Posición','Denominación','Cantidad Vendida','Precio Unitario ($)','Total Ventas ($)','Costo Total ($)','Utilidad Total ($)'],
  promociones: ['Posición','Nombre','Cantidad Vendida','Total Ventas ($)'],
  insumos: ['Posición','Denominación','Cantidad Vendida','Total Ventas ($)'],
  ganancias: ['Periodo','Total Ventas ($)','Total Costos ($)','Total Ganancia ($)','Margen (%)'],
};

export function exportRankingTabToExcel(opts: ExportOptions) {
  const { tab, data, sucursalNombre = 'Sucursal', desde, hasta } = opts;
  if (!data || (Array.isArray(data) && data.length === 0)) return;

  const wsData: any[][] = [SHEET_HEADERS[tab]];

  if (tab === 'ganancias') {
    // data reinterpretado: array de objetos agregados {fecha/periodo, totalVentas, totalCostos, totalGanancia, margen}
    (data as any[]).forEach(row => {
      wsData.push([
        row.fecha || row.periodo,
        Number((row.totalVentas||0).toFixed(2)),
        Number((row.totalCostos||0).toFixed(2)),
        Number((row.totalGanancia||0).toFixed(2)),
        Number(((row.margen||0)).toFixed(2)),
      ]);
    });
  } else if (tab === 'manufacturados') {
    (data as ExportManufacturado[]).forEach(row => {
      wsData.push([
        row.posicion,
        row.denominacion,
        row.cantidadVendida,
        Number(row.precioVenta.toFixed(2)),
        Number(row.ventaTotal.toFixed(2)),
        Number(row.costoTotal.toFixed(2)),
        Number(row.utilidadTotal.toFixed(2)),
      ]);
    });
  } else if (tab === 'promociones') {
    (data as ExportPromocion[]).forEach(row => {
      wsData.push([
        row.posicion,
        row.nombre,
        row.cantidadVendida,
        Number(row.ventaTotal.toFixed(2)),
      ]);
    });
  } else {
    (data as ExportInsumoVendible[]).forEach(row => {
      wsData.push([
        row.posicion,
        row.denominacion,
        row.cantidadVendida,
        Number(row.ventaTotal.toFixed(2)),
      ]);
    });
  }

  const worksheet = XLSX.utils.aoa_to_sheet(wsData);
  // Autofit simple: set column widths based on header length
  const colWidths = SHEET_HEADERS[tab].map(h => ({ wch: Math.max(h.length + 2, 14) }));
  (worksheet as any)['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, tab.substring(0,31));

  const safeSucursal = sucursalNombre.replace(/[^A-Za-z0-9_-]+/g,'_');
  const filename = `Ranking_${tab}_${safeSucursal}_${desde}_a_${hasta}.xlsx`;
  XLSX.writeFile(workbook, filename, { bookType: 'xlsx' });
}

export type { TabKey };
