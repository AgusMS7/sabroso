/**
 * Interfaces específicas para el sistema de ranking
 * Basado en la documentación de endpoints del backend
 */

// Interfaces para ranking de artículos
export interface RankingItem {
  id: string;
  denominacion: string;
  cantidadVendida: number;
  totalIngresos: number;
  costo?: number;
  costoTotal?: number;
  utilidadTotal?: number;
  ventaTotal?: number;
  precioVenta?: number;
  urlImagen?: string;
  posicion?: number;
}

export interface RankingParams {
  fechaDesde?: string; // YYYY-MM-DD
  fechaHasta?: string; // YYYY-MM-DD
  fechaInicio?: string; // Alias para compatibilidad
  fechaFin?: string; // Alias para compatibilidad
  limit?: number;
  top?: number;
  periodo?: string;
  metrica?: string;
  sucursalId?: string;
  incluirInactivos?: boolean;
  categoria?: string;
  orderBy?: string;
  orderDirection?: 'ASC' | 'DESC';
  [key: string]: any; // Índice de firma para compatibilidad con QueryParams
}

export interface RankingResponse {
  items: RankingItem[];
  totalItems: number;
  periodo: {
    desde: string;
    hasta: string;
  };
  resumen: {
    totalVentas: number;
    totalUtilidad: number;
    totalCosto: number;
    articulosMasVendido: string;
    cantidadMaxima: number;
  };
}

// Interfaces para filtros de ranking
export interface RankingFilters {
  categoriaId?: string;
  limite?: number; // para compatibilidad con código existente
  limit?: number; // nombre más estándar
  soloConVentas?: boolean;
  ordenarPor?: 'cantidad' | 'ingresos' | 'utilidad';
  direccion?: 'ASC' | 'DESC';
  fechaDesde?: string; // YYYY-MM-DD - nombre estándar
  fechaHasta?: string; // YYYY-MM-DD - nombre estándar
  fechaInicio?: string; // alias para compatibilidad
  fechaFin?: string; // alias para compatibilidad
  periodo?: string;
  periodoComparacion?: string;
  metrica?: string;
  sucursalId?: string;
  [key: string]: any; // Índice de firma para compatibilidad con QueryParams
}

// Interfaces para exportación
export interface ExportRankingParams extends RankingParams {
  formato?: 'EXCEL' | 'PDF' | 'CSV';
  incluirGraficos?: boolean;
  incluirResumen?: boolean;
  [key: string]: any; // Para permitir propiedades dinámicas
}

// Interfaces para períodos predefinidos
export enum PeriodoPredefinido {
  HOY = 'HOY',
  AYER = 'AYER',
  ESTA_SEMANA = 'ESTA_SEMANA',
  SEMANA_PASADA = 'SEMANA_PASADA',
  ESTE_MES = 'ESTE_MES',
  MES_PASADO = 'MES_PASADO',
  ESTE_ANO = 'ESTE_ANO',
  ANO_PASADO = 'ANO_PASADO',
  ULTIMOS_7_DIAS = 'ULTIMOS_7_DIAS',
  ULTIMOS_30_DIAS = 'ULTIMOS_30_DIAS',
  ULTIMOS_90_DIAS = 'ULTIMOS_90_DIAS',
  ULTIMA_SEMANA = 'ULTIMA_SEMANA',
  ULTIMO_MES = 'ULTIMO_MES',
  ULTIMOS_3_MESES = 'ULTIMOS_3_MESES',
  ULTIMO_AÑO = 'ULTIMO_AÑO',
  PERSONALIZADO = 'PERSONALIZADO'
}

export interface PeriodoInfo {
  periodo: PeriodoPredefinido;
  fechaDesde: string;
  fechaHasta: string;
  nombre: string;
  diasIncluidos: number;
}

// Interfaces para métricas adicionales
export interface MetricasRanking {
  ventasPorDia: Array<{
    fecha: string;
    cantidad: number;
    monto: number;
  }>;
  topCategorias: Array<{
    categoriaId: string;
    categoria: string;
    totalVentas: number;
    cantidadArticulos: number;
  }>;
  tendencias: Array<{
    articuloId: string;
    tendencia: 'SUBIENDO' | 'BAJANDO' | 'ESTABLE';
    porcentajeCambio: number;
  }>;
}
