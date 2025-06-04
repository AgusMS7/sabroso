/**
 * Servicio especializado para el sistema de ranking de artículos
 * Basado en la documentación de endpoints del backend
 */

import { apiService } from './ApiService';
import { 
  RankingItem,
  RankingParams,
  RankingResponse,
  RankingFilters,
  ExportRankingParams,
  PeriodoPredefinido,
  PeriodoInfo,
  MetricasRanking
} from '../Types/ranking.types';

export class RankingService {
  private static instance: RankingService;
  private endpoint = 'articulos-manufacturados';

  constructor() {}

  public static getInstance(): RankingService {
    if (!RankingService.instance) {
      RankingService.instance = new RankingService();
    }
    return RankingService.instance;
  }

  // ================================
  // OPERACIONES PRINCIPALES DE RANKING
  // ================================
  /**
   * Obtener ranking de artículos manufacturados
   */
  async getRanking(params?: RankingParams, token?: string): Promise<RankingResponse> {
    console.log('📊 Obteniendo ranking de artículos manufacturados:', params);
    
    const queryParams: Record<string, any> = {};
    
    if (params?.fechaDesde) queryParams.fechaDesde = params.fechaDesde;
    if (params?.fechaHasta) queryParams.fechaHasta = params.fechaHasta;
    if (params?.periodo) queryParams.periodo = params.periodo;
    if (params?.limit !== undefined) queryParams.limit = params.limit;
    if (params?.sucursalId) queryParams.sucursalId = params.sucursalId;
    if (params?.metrica) queryParams.metrica = params.metrica;
    
    try {
      const response = await apiService.get<RankingResponse>(
        `${this.endpoint}/ranking`,
        queryParams,
        { token }
      );
      console.log('✅ Ranking obtenido exitosamente:', response.items.length, 'elementos');
      return response;
    } catch (error) {
      console.error('❌ Error obteniendo ranking:', error);
      throw error;
    }
  }

  /**
   * Exportar ranking en formato CSV
   */  async exportarRankingCSV(params: ExportRankingParams, token?: string): Promise<Blob> {
    console.log('📑 Exportando ranking a CSV:', params);
    
    const queryParams: Record<string, any> = {};
    
    if (params.fechaDesde) queryParams.fechaDesde = params.fechaDesde;
    if (params.fechaHasta) queryParams.fechaHasta = params.fechaHasta;
    if (params.periodo) queryParams.periodo = params.periodo;
    if (params.sucursalId) queryParams.sucursalId = params.sucursalId;
    if (params.metrica) queryParams.metrica = params.metrica;
    
    try {
      const response = await apiService.get<Blob>(
        `${this.endpoint}/ranking/export/csv`,
        queryParams,
        { 
          token,
          headers: { Accept: 'text/csv' }
        }
      );
      console.log('✅ CSV generado exitosamente');
      return response as unknown as Blob;
    } catch (error) {
      console.error('❌ Error exportando ranking a CSV:', error);
      throw error;
    }
  }

  /**
   * Exportar ranking en formato Excel
   */  async exportarRankingExcel(params: ExportRankingParams, token?: string): Promise<Blob> {
    console.log('📊 Exportando ranking a Excel:', params);
    
    const queryParams: Record<string, any> = {};
    
    if (params.fechaDesde) queryParams.fechaDesde = params.fechaDesde;
    if (params.fechaHasta) queryParams.fechaHasta = params.fechaHasta;
    if (params.periodo) queryParams.periodo = params.periodo;
    if (params.sucursalId) queryParams.sucursalId = params.sucursalId;
    if (params.metrica) queryParams.metrica = params.metrica;
    
    try {
      const response = await apiService.get<Blob>(
        `${this.endpoint}/ranking/export/excel`,
        queryParams,
        { 
          token,
          headers: { Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
        }
      );
      console.log('✅ Excel generado exitosamente');
      return response as unknown as Blob;
    } catch (error) {
      console.error('❌ Error exportando ranking a Excel:', error);
      throw error;
    }
  }

  /**
   * Obtener ranking por período histórico
   */
  async getRankingHistorico(params?: RankingFilters, token?: string): Promise<RankingItem[][]> {
    console.log('📈 Obteniendo ranking histórico:', params);
      const queryParams: Record<string, any> = {};
    
    if (params?.fechaDesde) queryParams.fechaDesde = params.fechaDesde;
    if (params?.fechaHasta) queryParams.fechaHasta = params.fechaHasta;
    if (params?.periodoComparacion) queryParams.periodoComparacion = params.periodoComparacion;
    if (params?.limit !== undefined) queryParams.limit = params.limit;
    if (params?.sucursalId) queryParams.sucursalId = params.sucursalId;
    if (params?.metrica) queryParams.metrica = params.metrica;
    
    try {
      const response = await apiService.get<RankingItem[][]>(
        `${this.endpoint}/ranking/historico`,
        queryParams,
        { token }
      );
      console.log('✅ Ranking histórico obtenido exitosamente:', response.length, 'períodos');
      return response;
    } catch (error) {
      console.error('❌ Error obteniendo ranking histórico:', error);
      throw error;
    }
  }

  /**
   * Obtener métricas para el dashboard
   */
  async getMetricasDashboard(params?: RankingFilters, token?: string): Promise<MetricasRanking> {
    console.log('📊 Obteniendo métricas para dashboard:', params);
    
    const queryParams: Record<string, any> = {};
    
    if (params?.fechaInicio) queryParams.fechaInicio = params.fechaInicio;
    if (params?.fechaFin) queryParams.fechaFin = params.fechaFin;
    if (params?.sucursalId) queryParams.sucursalId = params.sucursalId;
    
    try {
      const response = await apiService.get<MetricasRanking>(
        `${this.endpoint}/ranking/metricas`,
        queryParams,
        { token }
      );
      console.log('✅ Métricas obtenidas exitosamente');
      return response;
    } catch (error) {
      console.error('❌ Error obteniendo métricas de ranking:', error);
      throw error;
    }
  }

  /**
   * Obtener periodos predefinidos disponibles
   */
  async getPeriodosPredefinidos(token?: string): Promise<PeriodoPredefinido[]> {
    console.log('🗓️ Obteniendo periodos predefinidos');
    
    try {
      const response = await apiService.get<PeriodoPredefinido[]>(
        `${this.endpoint}/ranking/periodos`,
        undefined,
        { token }
      );
      console.log('✅ Periodos predefinidos obtenidos exitosamente:', response.length);
      return response;
    } catch (error) {
      console.error('❌ Error obteniendo periodos predefinidos:', error);
      throw error;
    }
  }

  /**
   * Obtener información de un período personalizado
   */
  async getInfoPeriodo(fechaInicio: string, fechaFin: string, token?: string): Promise<PeriodoInfo> {
    console.log('🗓️ Obteniendo información de período:', fechaInicio, 'a', fechaFin);
    
    try {
      const response = await apiService.get<PeriodoInfo>(
        `${this.endpoint}/ranking/periodo-info`,
        { fechaInicio, fechaFin },
        { token }
      );
      console.log('✅ Información de período obtenida exitosamente');
      return response;
    } catch (error) {
      console.error('❌ Error obteniendo información de período:', error);
      throw error;
    }
  }

  /**
   * Obtener comparación entre períodos
   */
  async getComparacionPeriodos(
    periodo1Inicio: string, 
    periodo1Fin: string,
    periodo2Inicio: string,
    periodo2Fin: string,
    sucursalId?: string,
    token?: string
  ): Promise<{periodo1: RankingItem[], periodo2: RankingItem[]}> {
    console.log('⚖️ Comparando períodos');
    
    try {
      const response = await apiService.get<{periodo1: RankingItem[], periodo2: RankingItem[]}>(
        `${this.endpoint}/ranking/comparar`,
        { 
          periodo1Inicio, 
          periodo1Fin,
          periodo2Inicio,
          periodo2Fin,
          sucursalId
        },
        { token }
      );
      console.log('✅ Comparación de períodos obtenida exitosamente');
      return response;
    } catch (error) {
      console.error('❌ Error comparando períodos:', error);
      throw error;
    }
  }
}

// Exportar instancia singleton
export const rankingService = RankingService.getInstance();
export default rankingService;
