import { useEffect, useState, useMemo } from 'react';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Loader } from '../../components/Loader/Loader';
// (Eliminado export legacy de productos)
import { RankedManufacturados } from '../../Interfaces/Ranking/RankedManufacturados';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  ChartData,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
} from 'chart.js';
import {
  generatePieChart,
  generatePolarChart,
  generateVerticalBarChart,
} from '../../Utils/ChartUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faChartBar, faDownload, faFaceSadCry, faSearch, faTrophy } from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../components/Botones/Button';
import { parseDate } from '../../Utils/StringUtils';
import { Pie, PolarArea, Line, Bar } from 'react-chartjs-2';
import { useNavigate } from 'react-router-dom';
import { RankingTable } from '../../components/Ranking/RankingTable';
import { DateRangeSelector } from '../../components/Ranking/DateRangeSelector';
import productionRankingService, { ProductionRankingResponse } from '../../API/Services/ProductionRankingService';
import { useSucursal } from '../../context/SucursalProvider';
import { exportRankingTabToExcel } from '../../Utils/ExportRankingUtils';
import axios from 'axios';

type RankingTab = 'manufacturados' | 'promociones' | 'insumos' | 'ganancias';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title
);

export const RankingView = () => {
  const navigate = useNavigate();
  const { sucursalActiva } = useSucursal();
  const [activeTab, setActiveTab] = useState<RankingTab>('manufacturados');
  const [gananciasDias, setGananciasDias] = useState<any[] | null>(null);
  const [gananciaChartData, setGananciaChartData] = useState<ChartData<'line'> | null>(null);
  const [granularidadGanancias, setGranularidadGanancias] = useState<'dia'|'semana'|'mes'|'total'>('dia');
  const [kpiGanancias, setKpiGanancias] = useState({ ventas: 0, costos:0, ganancia:0, margen:0, periodos:0 });
  const [rankedArticles, setRankedArticles] = useState<RankedManufacturados[] | null>(null); // manufacturados
  const [promociones, setPromociones] = useState<any[] | null>(null);
  const [insumosVendibles, setInsumosVendibles] = useState<any[] | null>(null);
  const [consolidatedRaw, setConsolidatedRaw] = useState<ProductionRankingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState<Date | null>(new Date(new Date().setDate(new Date().getDate() - 30)));
  const [endDate, setEndDate] = useState<Date | null>(new Date());
  const [lineChartData, setLineChartData] = useState<ChartData<'line'> | null>(null);
  const [pieChartData, setPieChartData] = useState<ChartData<'pie'> | null>(null);
  const [polarChartData, setPolarChartData] = useState<ChartData<'polarArea'> | null>(null);
  // Nuevos estados de gráficos para promociones e insumos
  const [promoPieChart, setPromoPieChart] = useState<ChartData<'pie'> | null>(null);
  const [promoLineChart, setPromoLineChart] = useState<ChartData<'line'> | null>(null);
  const [insumoPieChart, setInsumoPieChart] = useState<ChartData<'pie'> | null>(null);
  const [insumoLineChart, setInsumoLineChart] = useState<ChartData<'line'> | null>(null);
  
  // ================= ESTADÍSTICAS =================
  const formatCurrency = (n: number) => n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2 });

  const manufacturadoStats = useMemo(() => {
    if (!rankedArticles || rankedArticles.length === 0) return null;
    const totalCantidad = rankedArticles.reduce((acc, r) => acc + (r.cantidadVendida || 0), 0);
    const totalVentas = rankedArticles.reduce((acc, r) => acc + (r.ventaTotal || 0), 0);
    const totalUtilidad = rankedArticles.reduce((acc, r) => acc + (r.utilidadTotal || 0), 0);
    const top = rankedArticles[0];
    const promedioVenta = totalVentas / rankedArticles.length;
    return { items: rankedArticles.length, totalCantidad, totalVentas, totalUtilidad, top, promedioVenta };
  }, [rankedArticles]);

  const insumoStats = useMemo(() => {
    if (!insumosVendibles || insumosVendibles.length === 0) return null;
    const totalCantidad = insumosVendibles.reduce((acc, i) => acc + (i.cantidadVendida || 0), 0);
    const totalVentas = insumosVendibles.reduce((acc, i) => acc + (i.ventaTotal || 0), 0);
    const totalCostos = insumosVendibles.reduce((acc, i) => acc + (i.costoTotal || 0), 0);
    const totalGanancia = totalVentas - totalCostos;
    const top = insumosVendibles[0];
    const promedioVenta = totalVentas / insumosVendibles.length;
    return { items: insumosVendibles.length, totalCantidad, totalVentas, totalCostos, totalGanancia, top, promedioVenta };
  }, [insumosVendibles]);

  const promoStats = useMemo(() => {
    if (!promociones || promociones.length === 0) return null;
    const totalCantidad = promociones.reduce((acc, p) => acc + (p.cantidadVendida || 0), 0);
    const totalVentas = promociones.reduce((acc, p) => acc + (p.ventaTotal || 0), 0);
    const top = promociones[0];
    const promedioVenta = totalVentas / promociones.length;
    return { items: promociones.length, totalCantidad, totalVentas, top, promedioVenta };
  }, [promociones]);
  
  // Auth0 ya no requerido para export local

  const handleDateChange = (dates: [Date | null, Date | null]) => {
    const [start, end] = dates;
    setStartDate(start);
    setEndDate(end);
  };

  // (Legacy ranking removido: ahora todo se obtiene vía fetchConsolidatedRanking)

  const fetchConsolidatedRanking = async (gran?: 'dia'|'semana'|'mes'|'total') => {
    if (!sucursalActiva) {
      notify('Debe seleccionar una sucursal para consultar el ranking', 'warning');
      return;
    }
    if (!startDate || !endDate) {
      notify('Por favor seleccione un rango de fechas válido', 'warning');
      return;
    }
    if (startDate > endDate) {
      notify('La fecha de inicio no puede ser posterior a la fecha de fin', 'warning');
      return;
    }

    setLoading(true);
    setRankedArticles(null);
    setPromociones(null);
    setInsumosVendibles(null);
    setPieChartData(null);
    setPolarChartData(null);
    setLineChartData(null);
  setPromoPieChart(null);
  setPromoLineChart(null);
  setInsumoPieChart(null);
  setInsumoLineChart(null);
  setGananciasDias(null);
  setGananciaChartData(null);

    try {
      const fechaDesde = parseDate(startDate);
      const fechaHasta = parseDate(endDate);
  const data = await productionRankingService.getRankingBySucursal(
        sucursalActiva.id,
        fechaDesde,
        fechaHasta
      );
      // Fetch ganancias por día (endpoint nuevo)
      try {
        const rawBase = (import.meta.env.VITE_API_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '');
        const baseHasApi = /\/api(\/|$)/.test(rawBase);
        const gananciasUrl = baseHasApi ? `${rawBase}/produccion/ganancias/${sucursalActiva.id}` : `${rawBase}/api/produccion/ganancias/${sucursalActiva.id}`;
        const granularidadParam = gran || granularidadGanancias;
        const respG = await axios.get(gananciasUrl, { params: { desde: fechaDesde, hasta: fechaHasta, granularidad: granularidadParam }});
        let dias = respG.data?.dias || [];
        // Formatear etiquetas legibles
        const fmtDate = (iso: string) => {
          if(!iso) return iso;
          const d = new Date(iso);
          if(isNaN(d.getTime())) return iso; // ya formateado
          return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
        };
        dias = dias.map((d:any) => {
          if (granularidadParam === 'dia') {
            return { ...d, label: fmtDate(d.fecha) };
          } else if (granularidadParam === 'semana') {
            const rango = (d.fecha_inicio && d.fecha_fin) ? `(${fmtDate(d.fecha_inicio)} - ${fmtDate(d.fecha_fin)})` : '';
            return { ...d, label: `${d.fecha} ${rango}`.trim() };
          } else { // mes
            return { ...d, label: d.fecha };
          }
        });
        setGananciasDias(dias);
        if (dias.length > 0) {
          const sumVentas = dias.reduce((a:number,d:any)=>a+(d.totalVentas||0),0);
          const sumCostos = dias.reduce((a:number,d:any)=>a+(d.totalCostos||0),0);
          const sumGanancia = dias.reduce((a:number,d:any)=>a+(d.totalGanancia||0),0);
          const periodos = dias.length;
          const ventasMetric = granularidadParam==='total'? sumVentas : sumVentas/periodos;
          const costosMetric = granularidadParam==='total'? sumCostos : sumCostos/periodos;
          const gananciaMetric = granularidadParam==='total'? sumGanancia : sumGanancia/periodos;
          const margen = sumVentas? (sumGanancia/sumVentas)*100:0;
          setKpiGanancias({ ventas: ventasMetric, costos: costosMetric, ganancia: gananciaMetric, margen, periodos });
          const labels = dias.map((d: any) => d.label || d.fecha);
          setGananciaChartData({
            labels,
            datasets: [
              {
                label: 'Ventas',
                data: dias.map((d: any) => d.totalVentas),
                borderColor: '#10b981',
                backgroundColor: 'rgba(16,185,129,0.25)',
                tension: 0.25,
              },
              {
                label: 'Costos',
                data: dias.map((d: any) => d.totalCostos),
                borderColor: '#64748b',
                backgroundColor: 'rgba(100,116,139,0.25)',
                tension: 0.25,
              },
              {
                label: 'Ganancia',
                data: dias.map((d: any) => d.totalGanancia),
                borderColor: '#d946ef',
                backgroundColor: 'rgba(217,70,239,0.25)',
                tension: 0.25,
              }
            ]
          });
        }
  } catch(err) {
        console.warn('[Ranking] Error obteniendo ganancias diarias', err);
      }
  console.log('[Ranking] Respuesta consolidada cruda:', data);
      setConsolidatedRaw(data);
      // Map manufacturados
      const manufacturadosMapped: RankedManufacturados[] = data.manufacturados.map((m: any, idx: number) => ({
        id: m.id,
        denominacion: m.denominacion,
        cantidadVendida: m.cantidadVendida || 0,
        costo: m.costo || 0,
        costoTotal: m.costoTotal || 0,
        precioVenta: m.precioVenta || 0,
        utilidadTotal: m.utilidadTotal || 0,
        ventaTotal: m.ventaTotal || 0,
        totalCosto: m.costoTotal || 0,
        totalVentas: m.ventaTotal || 0,
        posicion: idx + 1,
      }));
      setRankedArticles(manufacturadosMapped);
  let mappedPromos = (data.promociones || []).map((p: any, idx: number) => ({
    ...p,
    posicion: idx + 1,
    costoTotal: p.costoTotal ?? p.costo ?? null,
    ventaTotal: p.ventaTotal ?? 0,
    utilidadTotal: p.utilidadTotal ?? null,
  }));

  // Si no viene costo en el ranking, intentamos obtenerlos en batch
  const necesitaCostos = mappedPromos.some(p => p.costoTotal === null || p.costoTotal === 0);
  if (necesitaCostos && mappedPromos.length > 0) {
    try {
      const ids = mappedPromos.map(p => p.id);
      const rawBase = (import.meta.env.VITE_API_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '');
      // Evitar duplicar /api si ya viene en la base
      const baseHasApi = /\/api(\/|$)/.test(rawBase);
      const costosUrl = baseHasApi
        ? `${rawBase}/promocion/calcular-costos`
        : `${rawBase}/api/promocion/calcular-costos`;
      const resp = await axios.post(costosUrl, { promocionIds: ids }, { headers: { 'Content-Type': 'application/json' } });
      const costosMap: Record<string, any> = {};
      if (Array.isArray(resp.data)) {
        resp.data.forEach((c: any) => { costosMap[c.promocionId] = c; });
      }
      mappedPromos = mappedPromos.map(p => {
        const c = costosMap[p.id];
        if (!c) return p;
        const costoTotal = c.costoTotal ?? 0;
        const ventaTotal = p.ventaTotal ?? 0;
        const utilidadTotal = (p.utilidadTotal != null ? p.utilidadTotal : ventaTotal - costoTotal);
        return { ...p, costoTotal, utilidadTotal };
      });
    } catch (err) {
      console.warn('[Ranking] No se pudieron cargar costos batch de promociones:', err);
    }
  }
  const mappedInsumos = (data.insumosVendibles || []).map((i: any, idx: number) => ({
    ...i,
    costoTotal: i.costoTotal ?? (i.cantidadVendida && i.precioCompra ? i.cantidadVendida * i.precioCompra : 0),
    ganancia: i.ganancia ?? ( (i.ventaTotal ?? 0) - (i.costoTotal ?? (i.cantidadVendida && i.precioCompra ? i.cantidadVendida * i.precioCompra : 0)) ),
    posicion: idx + 1,
  }));
  console.log('[Ranking] Promociones mapeadas:', mappedPromos);
  console.log('[Ranking] Insumos vendibles mapeados:', mappedInsumos);
  setPromociones(mappedPromos);
  setInsumosVendibles(mappedInsumos);

      if (manufacturadosMapped.length > 0) {
        generatePieChart({
          chartData: manufacturadosMapped,
          dataToGraph: ['cantidadVendida'],
          labelToGraph: 'Cantidad Vendida',
          charDataSeter: setPieChartData,
        });
        generatePolarChart({
          chartData: manufacturadosMapped,
            dataToGraph: ['totalCosto'],
            labelToGraph: 'Total Costo',
            charDataSeter: setPolarChartData,
        });
        generateVerticalBarChart({
          chartData: manufacturadosMapped,
          dataToGraph: ['totalVentas'],
          labelToGraph: 'Total Ventas ($)',
          charDataSeter: setLineChartData,
        });
      }
      // Gráficos promociones
      if (mappedPromos.length > 0) {
        generatePieChart({
          chartData: mappedPromos,
          dataToGraph: ['cantidadVendida'],
          labelToGraph: 'Cantidad Vendida',
          charDataSeter: setPromoPieChart,
        });
        generateVerticalBarChart({
          chartData: mappedPromos,
          dataToGraph: ['ventaTotal'],
          labelToGraph: 'Total Ventas ($)',
          charDataSeter: setPromoLineChart,
        });
      }
      // Gráficos insumos vendibles
      if (mappedInsumos.length > 0) {
        generatePieChart({
          chartData: mappedInsumos,
          dataToGraph: ['cantidadVendida'],
          labelToGraph: 'Cantidad Vendida',
          charDataSeter: setInsumoPieChart,
        });
        generateVerticalBarChart({
          chartData: mappedInsumos,
          dataToGraph: ['ventaTotal'],
          labelToGraph: 'Total Ventas ($)',
          charDataSeter: setInsumoLineChart,
        });
      }
    } catch (error: any) {
      console.error('Error al obtener ranking consolidado:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Error al obtener ranking';
      notify(errorMessage, 'error');
      setRankedArticles([]);
    } finally {
      setLoading(false);
    }
  };

  const getExcel = async () => {
    if (!startDate || !endDate) {
      notify('Seleccione fechas válidas primero', 'warning');
      return;
    }
    const fechaDesde = parseDate(startDate);
    const fechaHasta = parseDate(endDate);
    if (activeTab === 'manufacturados') {
      if (!rankedArticles || rankedArticles.length === 0) return notify('Sin datos de manufacturados','info');
      exportRankingTabToExcel({
        tab: 'manufacturados',
        data: rankedArticles.map(r => ({
          posicion: r.posicion!,
          denominacion: r.denominacion,
          cantidadVendida: r.cantidadVendida,
            precioVenta: r.precioVenta,
          ventaTotal: r.ventaTotal,
          costoTotal: r.costoTotal,
          utilidadTotal: r.utilidadTotal,
        })),
        sucursalNombre: sucursalActiva?.nombre,
        desde: fechaDesde,
        hasta: fechaHasta,
      });
  } else if (activeTab === 'promociones') {
      if (!promociones || promociones.length === 0) return notify('Sin datos de promociones','info');
      exportRankingTabToExcel({
        tab: 'promociones',
        data: promociones.map((p: any) => ({
          posicion: p.posicion,
          nombre: p.nombre,
          cantidadVendida: p.cantidadVendida,
      costoTotal: p.costoTotal || 0,
      ventaTotal: p.ventaTotal || 0,
      utilidadTotal: p.utilidadTotal ?? (p.ventaTotal - (p.costoTotal || 0)),
        })),
        sucursalNombre: sucursalActiva?.nombre,
        desde: fechaDesde,
        hasta: fechaHasta,
      });
    } else if (activeTab === 'ganancias') {
      if (!gananciasDias || gananciasDias.length === 0) return notify('Sin datos de ganancias','info');
      exportRankingTabToExcel({
        tab: 'ganancias',
        data: gananciasDias.map(g => ({
          fecha: g.fecha,
          periodo: g.periodo,
          totalVentas: g.totalVentas,
          totalCostos: g.totalCostos,
          totalGanancia: g.totalGanancia,
          margen: g.margen,
        })) as any,
        sucursalNombre: sucursalActiva?.nombre,
        desde: fechaDesde,
        hasta: fechaHasta,
        meta: { granularidad: granularidadGanancias }
      });
    } else {
      if (!insumosVendibles || insumosVendibles.length === 0) return notify('Sin datos de insumos vendibles','info');
      exportRankingTabToExcel({
        tab: 'insumos',
        data: insumosVendibles.map((i: any) => ({
          posicion: i.posicion,
          denominacion: i.denominacion,
          cantidadVendida: i.cantidadVendida,
          costoTotal: i.costoTotal || 0,
          ventaTotal: i.ventaTotal || 0,
          ganancia: i.ganancia ?? ((i.ventaTotal||0) - (i.costoTotal||0)),
        })),
        sucursalNombre: sucursalActiva?.nombre,
        desde: fechaDesde,
        hasta: fechaHasta,
      });
    }
    notify('Exportación generada','success');
  };

  useEffect(() => {
    // Auto consultar cuando hay sucursal activa
    if (sucursalActiva) fetchConsolidatedRanking();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sucursalActiva]);

  return (
    <div className="bg-dark-primary min-h-screen py-8 px-4 md:px-6 lg:px-8 font-body text-text-dark-primary">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex justify-start">
          <Button 
            type="button"
            callback={() => navigate('/employee')} 
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver al Dashboard</>}
            className="bg-dark-surface hover:bg-dark-hover text-text-dark-secondary font-medium py-2 px-4 rounded-lg shadow-sm hover:shadow-card-dark transition-all"
          />
        </div>

        <header className="mb-8 p-6 bg-dark-surface shadow-card-dark rounded-xl">
          <div className="flex flex-col sm:flex-row justify-between items-center mb-6">
            <h1 className="text-3xl md:text-4xl font-display text-accent-cyan flex items-center">
              <FontAwesomeIcon icon={faTrophy} className="mr-3" />
              Ranking de Productos - El Buen Sabroso
            </h1>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <DateRangeSelector
                startDate={startDate}
                endDate={endDate}
                onChange={handleDateChange}
                loading={loading}
              />
            </div>
            <div className="flex flex-col sm:flex-row md:flex-col gap-3 pt-2 md:pt-0 items-stretch md:items-end h-full">
                <Button 
                    type="button"
                    content={<><FontAwesomeIcon icon={faSearch} className="mr-2" /> Consultar</>}
          callback={fetchConsolidatedRanking}
                    className="w-full sm:w-auto md:w-full bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out"
                    disabled={loading}
                />
                <Button 
                  type="button"
                  content={<><FontAwesomeIcon icon={faDownload} className="mr-2" /> Exportar {activeTab}</>}
                  callback={getExcel}
                  className="w-full sm:w-auto md:w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out"
                  disabled={loading || !consolidatedRaw}
                />
            </div>
          </div>
        </header>

        {loading && <Loader texto="Analizando datos de ventas... Esto puede tardar unos momentos."/>}

        {/* Placeholder inicial */}
        {!loading && !consolidatedRaw && rankedArticles === null && (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
            <FontAwesomeIcon icon={faChartBar} className="text-5xl text-text-dark-secondary mb-4" />
            <h2 className="text-2xl font-display text-text-dark-primary mb-2">Consultar Ranking</h2>
            <p className="text-text-dark-secondary">Seleccione una sucursal, un rango de fechas y presione "Consultar" para ver las estadísticas.</p>
          </div>
        )}

        {/* Sin datos de manufacturados */}
        {!loading && consolidatedRaw && rankedArticles && rankedArticles.length === 0 && (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
            <FontAwesomeIcon icon={faFaceSadCry} className="text-5xl text-accent-magenta mb-4" />
            <h2 className="text-2xl font-display text-text-dark-primary mb-2">Sin Datos de Ranking</h2>
            <p className="text-text-dark-secondary">No se encontraron productos vendidos en el período seleccionado.</p>
          </div>
        )}

        {/* Contenido con tabs cuando hay datos */}
        {!loading && consolidatedRaw && (
          <>
            <div className="mt-4 flex flex-wrap gap-2 bg-dark-surface p-2 rounded-lg">
              {[
                { key: 'manufacturados', label: 'Manufacturados' },
                { key: 'promociones', label: 'Promociones' },
                { key: 'insumos', label: 'Insumos Vendibles' },
                { key: 'ganancias', label: 'Ganancias' },
              ].map(t => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key as RankingTab)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === t.key
                      ? 'bg-accent-cyan text-dark-primary'
                      : 'bg-dark-hover text-text-dark-secondary hover:text-text-dark-primary'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === 'ganancias' && gananciasDias && (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                <div className="bg-dark-surface rounded-lg p-4 border border-emerald-500/30" title="Promedio de ventas por período (o total histórico)">
                  <p className="text-xs text-text-dark-secondary">{granularidadGanancias==='total'?'Ventas Históricas':'Ventas Promedio / '+(granularidadGanancias==='dia'?'Día':granularidadGanancias==='semana'?'Semana':'Mes')}</p>
                  <p className="text-xl font-semibold text-emerald-400">{formatCurrency(kpiGanancias.ventas)}</p>
                  {granularidadGanancias==='total' && consolidatedRaw?.periodo?.desde && consolidatedRaw?.periodo?.hasta && (
                    <p className="text-[10px] text-text-dark-secondary mt-1">{new Date(consolidatedRaw.periodo.desde).toLocaleDateString()} - {new Date(consolidatedRaw.periodo.hasta).toLocaleDateString()}</p>
                  )}
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-purple-500/30" title="Promedio de costos por período (o total histórico)">
                  <p className="text-xs text-text-dark-secondary">{granularidadGanancias==='total'?'Costos Históricos':'Costos Promedio / '+(granularidadGanancias==='dia'?'Día':granularidadGanancias==='semana'?'Semana':'Mes')}</p>
                  <p className="text-xl font-semibold text-purple-400">{formatCurrency(kpiGanancias.costos)}</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-fuchsia-500/30" title="Promedio de ganancia por período (o total histórico)">
                  <p className="text-xs text-text-dark-secondary">{granularidadGanancias==='total'?'Ganancia Histórica':'Ganancia Promedio / '+(granularidadGanancias==='dia'?'Día':granularidadGanancias==='semana'?'Semana':'Mes')}</p>
                  <p className="text-xl font-semibold text-accent-magenta">{formatCurrency(kpiGanancias.ganancia)}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Margen Global: {kpiGanancias.margen.toFixed(1)}%</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-yellow-500/30">
                  <p className="text-xs text-text-dark-secondary">Períodos</p>
                  <p className="text-2xl font-bold text-yellow-400">{kpiGanancias.periodos}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Prom. Ganancia/{granularidadGanancias==='dia'?'Día':granularidadGanancias==='semana'?'Semana':granularidadGanancias==='mes'?'Mes':'Total'}: {formatCurrency(granularidadGanancias==='total'? kpiGanancias.ganancia : (kpiGanancias.periodos? (kpiGanancias.ganancia):0))}</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-cyan-500/30">
                  <p className="text-xs text-text-dark-secondary">Ganancia Media por Venta</p>
                  <p className="text-xl font-semibold text-cyan-400">{(() => { const totalVentas = gananciasDias.reduce((a:number,d:any)=>a+(d.totalVentas||0),0)||1; const totalGan = gananciasDias.reduce((a:number,d:any)=>a+(d.totalGanancia||0),0); return formatCurrency(totalGan / totalVentas); })()}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">(Ganancia/Ventas)</p>
                </div>
              </div>
            )}
            {activeTab === 'ganancias' && (
              <div className="mt-4 flex flex-wrap gap-2 items-center">
                <div className="text-xs text-text-dark-secondary mr-2">Granularidad:</div>
                {[
                  {g:'dia', label:'Día'},
                  {g:'semana', label:'Semana'},
                  {g:'mes', label:'Mes'},
                  {g:'total', label:'Total'},
                ].map(opt => (
                  <button key={opt.g}
                    onClick={() => { setGranularidadGanancias(opt.g as any); fetchConsolidatedRanking(opt.g as any); }}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${granularidadGanancias===opt.g ? 'bg-accent-cyan text-dark-primary' : 'bg-dark-hover text-text-dark-secondary hover:text-text-dark-primary'}`}>{opt.label}</button>
                ))}
              </div>
            )}

            {activeTab === 'ganancias' && gananciasDias && (
              <div className="mt-8 bg-dark-surface shadow-card-dark rounded-xl p-6">
                <h2 className="text-2xl font-display text-accent-cyan mb-4 flex items-center">
                  <FontAwesomeIcon icon={faTrophy} className="mr-3"/>
                  {granularidadGanancias === 'dia' && 'Ganancias por Día'}
                  {granularidadGanancias === 'semana' && 'Ganancias por Semana'}
                  {granularidadGanancias === 'mes' && 'Ganancias por Mes'}
                  {granularidadGanancias === 'total' && 'Ganancias Totales (Histórico)'}
                </h2>
                {granularidadGanancias !== 'total' && gananciaChartData && (
                  <div className="h-96">
                    <Line data={gananciaChartData} options={{
                      responsive:true,
                      maintainAspectRatio:false,
                      plugins:{
                        legend:{ position:'top', labels:{ color:'#e0e0e0'} },
                        tooltip: { callbacks: { title: (items) => {
                          if(!items.length) return '';
                          const idx = items[0].dataIndex; const d = gananciasDias?.[idx]; if(!d) return '';
                          return d.label || d.fecha;
                        } } }
                      },
                      scales:{
                        y:{ ticks:{ color:'#e0e0e0'}, grid:{ color:'rgba(128,128,128,0.2)'}},
                        x:{ ticks:{ color:'#e0e0e0'}, grid:{ color:'rgba(128,128,128,0.2)'}}
                      }
                    }} />
                  </div>
                )}
                {granularidadGanancias === 'total' && gananciasDias.length===1 && (
                  <div className="h-80 flex flex-col lg:flex-row gap-8">
                    {(() => { const t = gananciasDias[0];
                      const barData = {
                        labels:['Ventas','Costos','Ganancia'],
                        datasets:[{
                          label:'Monto',
                          data:[t.totalVentas||0, t.totalCostos||0, t.totalGanancia||0],
                          backgroundColor:['#10b981','#64748b','#d946ef']
                        }]
                      };
                      return <div className="flex-1"><Bar data={barData} options={{
                        responsive:true,
                        plugins:{ legend:{ display:false }},
                        scales:{
                          y:{ ticks:{ color:'#e0e0e0'}, grid:{ color:'rgba(128,128,128,0.2)'}},
                          x:{ ticks:{ color:'#e0e0e0'}, grid:{ color:'rgba(128,128,128,0.2)'}}
                        }
                      }} /></div>; })()}
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-dark-hover rounded-md p-4 text-center">
                        <p className="text-xs text-text-dark-secondary mb-1">Ventas</p>
                        <p className="text-lg font-semibold text-emerald-400">{gananciasDias[0].totalVentas.toLocaleString('es-AR',{style:'currency',currency:'ARS'})}</p>
                      </div>
                      <div className="bg-dark-hover rounded-md p-4 text-center">
                        <p className="text-xs text-text-dark-secondary mb-1">Costos</p>
                        <p className="text-lg font-semibold text-purple-400">{gananciasDias[0].totalCostos.toLocaleString('es-AR',{style:'currency',currency:'ARS'})}</p>
                      </div>
                      <div className="bg-dark-hover rounded-md p-4 text-center">
                        <p className="text-xs text-text-dark-secondary mb-1">Ganancia</p>
                        <p className="text-lg font-semibold text-accent-magenta">{gananciasDias[0].totalGanancia.toLocaleString('es-AR',{style:'currency',currency:'ARS'})}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Estadísticas Manufacturados */}
            {activeTab === 'manufacturados' && manufacturadoStats && (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-dark-surface rounded-lg p-4 border border-accent-cyan/30">
                  <p className="text-xs text-text-dark-secondary">Productos</p>
                  <p className="text-2xl font-bold text-accent-cyan">{manufacturadoStats.items}</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-emerald-500/30">
                  <p className="text-xs text-text-dark-secondary">Ventas Totales</p>
                  <p className="text-xl font-semibold text-emerald-400">{formatCurrency(manufacturadoStats.totalVentas)}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Promedio: {formatCurrency(manufacturadoStats.promedioVenta)}</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-fuchsia-500/30">
                  <p className="text-xs text-text-dark-secondary">Utilidad Total</p>
                  <p className="text-xl font-semibold text-accent-magenta">{formatCurrency(manufacturadoStats.totalUtilidad)}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Margen: {(manufacturadoStats.totalUtilidad / (manufacturadoStats.totalVentas || 1) * 100).toFixed(1)}%</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-yellow-500/30">
                  <p className="text-xs text-text-dark-secondary">Top Producto</p>
                  <p className="text-sm font-medium text-yellow-400 truncate" title={manufacturadoStats.top.denominacion}>{manufacturadoStats.top.denominacion}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">{manufacturadoStats.top.cantidadVendida} uds</p>
                </div>
              </div>
            )}

            {/* Estadísticas Promociones */}
            {activeTab === 'promociones' && promoStats && (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-dark-surface rounded-lg p-4 border border-accent-cyan/30">
                  <p className="text-xs text-text-dark-secondary">Promociones</p>
                  <p className="text-2xl font-bold text-accent-cyan">{promoStats.items}</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-emerald-500/30">
                  <p className="text-xs text-text-dark-secondary">Ventas Totales</p>
                  <p className="text-xl font-semibold text-emerald-400">{formatCurrency(promoStats.totalVentas)}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Promedio: {formatCurrency(promoStats.promedioVenta)}</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-purple-500/30">
                  <p className="text-xs text-text-dark-secondary">Cantidad Vendida</p>
                  <p className="text-xl font-semibold text-purple-400">{promoStats.totalCantidad}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Top: {promoStats.top.cantidadVendida} uds</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-yellow-500/30">
                  <p className="text-xs text-text-dark-secondary">Top Promoción</p>
                  <p className="text-sm font-medium text-yellow-400 truncate" title={promoStats.top.nombre}>{promoStats.top.nombre}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Ventas: {formatCurrency(promoStats.top.ventaTotal || 0)}</p>
                </div>
              </div>
            )}

            {/* Estadísticas Insumos */}
            {activeTab === 'insumos' && insumoStats && (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-dark-surface rounded-lg p-4 border border-accent-cyan/30">
                  <p className="text-xs text-text-dark-secondary">Insumos</p>
                  <p className="text-2xl font-bold text-accent-cyan">{insumoStats.items}</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-emerald-500/30">
                  <p className="text-xs text-text-dark-secondary">Ventas Totales</p>
                  <p className="text-xl font-semibold text-emerald-400">{formatCurrency(insumoStats.totalVentas)}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Promedio: {formatCurrency(insumoStats.promedioVenta)}</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-purple-500/30">
                  <p className="text-xs text-text-dark-secondary">Cantidad Vendida</p>
                  <p className="text-xl font-semibold text-purple-400">{insumoStats.totalCantidad}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Top: {insumoStats.top.cantidadVendida} uds</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-fuchsia-500/30">
                  <p className="text-xs text-text-dark-secondary">Ganancia Total</p>
                  <p className="text-xl font-semibold text-accent-magenta">{formatCurrency(insumoStats.totalGanancia)}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Margen: {(insumoStats.totalGanancia / (insumoStats.totalVentas || 1) * 100).toFixed(1)}%</p>
                </div>
                <div className="bg-dark-surface rounded-lg p-4 border border-yellow-500/30">
                  <p className="text-xs text-text-dark-secondary">Top Insumo</p>
                  <p className="text-sm font-medium text-yellow-400 truncate" title={insumoStats.top.denominacion}>{insumoStats.top.denominacion}</p>
                  <p className="text-[10px] text-text-dark-secondary mt-1">Ventas: {formatCurrency(insumoStats.top.ventaTotal || 0)}</p>
                </div>
              </div>
            )}

            {activeTab === 'manufacturados' && rankedArticles && rankedArticles.length > 0 && (
              <div className="mt-8">
                <RankingTable rankedArticles={rankedArticles} showSummary={true} />
              </div>
            )}

            {activeTab === 'promociones' && promociones && (
              <div className="mt-8 bg-dark-surface shadow-card-dark rounded-xl p-6">
                <h2 className="text-2xl font-display text-accent-cyan mb-4 flex items-center"><FontAwesomeIcon icon={faTrophy} className="mr-3"/>Ranking de Promociones</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase bg-dark-hover text-text-dark-secondary">
                      <tr>
                        <th className="px-6 py-3">Posición</th>
                        <th className="px-6 py-3">Promoción</th>
                        <th className="px-6 py-3 text-center">Cantidad Vendida</th>
                        <th className="px-6 py-3 text-center">Costos</th>
                        <th className="px-6 py-3 text-center">Total Ventas</th>
                        <th className="px-6 py-3 text-center">Ganancias</th>
                      </tr>
                    </thead>
                    <tbody>
            {promociones.map((p, idx) => (
                        <tr key={p.id} className="border-b border-border-dark-text-input hover:bg-dark-hover">
                          <td className="px-6 py-4 font-bold text-accent-cyan">#{idx + 1}</td>
                          <td className="px-6 py-4">{p.nombre}</td>
                          <td className="px-6 py-4 text-center">{p.cantidadVendida}</td>
              <td className="px-6 py-4 text-center text-text-dark-secondary">{p.costoTotal?.toLocaleString('es-AR', { minimumFractionDigits: 2 }) || '0,00'}</td>
              <td className="px-6 py-4 text-center font-semibold text-emerald-400">${p.ventaTotal?.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
              <td className="px-6 py-4 text-center font-semibold text-accent-magenta">${(p.utilidadTotal ?? (p.ventaTotal - (p.costoTotal||0)))?.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'insumos' && insumosVendibles && (
              <div className="mt-8 bg-dark-surface shadow-card-dark rounded-xl p-6">
                <h2 className="text-2xl font-display text-accent-cyan mb-4 flex items-center"><FontAwesomeIcon icon={faTrophy} className="mr-3"/>Ranking de Insumos Vendibles</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase bg-dark-hover text-text-dark-secondary">
                      <tr>
                        <th className="px-6 py-3">Posición</th>
                        <th className="px-6 py-3">Insumo</th>
                        <th className="px-6 py-3 text-center">Cantidad Vendida</th>
                        <th className="px-6 py-3 text-center">Gastos</th>
                        <th className="px-6 py-3 text-center">Total Ventas</th>
                        <th className="px-6 py-3 text-center">Ganancias</th>
                      </tr>
                    </thead>
                    <tbody>
                      {insumosVendibles.map((i, idx) => (
                        <tr key={i.id} className="border-b border-border-dark-text-input hover:bg-dark-hover">
                          <td className="px-6 py-4 font-bold text-accent-cyan">#{idx + 1}</td>
                          <td className="px-6 py-4">{i.denominacion}</td>
                          <td className="px-6 py-4 text-center">{i.cantidadVendida}</td>
                          <td className="px-6 py-4 text-center text-text-dark-secondary">{(i.costoTotal ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                          <td className="px-6 py-4 text-center font-semibold text-emerald-400">${i.ventaTotal?.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                          <td className="px-6 py-4 text-center font-semibold text-accent-magenta">${(i.ganancia ?? ((i.ventaTotal||0) - (i.costoTotal||0))).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Gráficos solo para manufacturados */}
            {activeTab === 'manufacturados' && rankedArticles && rankedArticles.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                {pieChartData && (
                  <div className="bg-dark-surface shadow-card-dark rounded-xl p-6">
                    <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Productos por Cantidad Vendida</h2>
                    <div className="h-72 md:h-96 mx-auto max-w-md">
                        <Pie data={pieChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#e0e0e0'}}}}}/>
                    </div>
                  </div>
                )}
                {polarChartData && (
                  <div className="bg-dark-surface shadow-card-dark rounded-xl p-6">
                    <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Productos por Costo Total</h2>
                    <div className="h-72 md:h-96 mx-auto max-w-md">
                        <PolarArea data={polarChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#e0e0e0'}}}, scales: { r: { ticks: { color: '#e0e0e0', backdropColor: 'transparent' }, grid: { color: 'rgba(128, 128, 128, 0.2)' } }} }}/>
                    </div>
                  </div>
                )}
                {lineChartData && (
                  <div className="lg:col-span-2 bg-dark-surface shadow-card-dark rounded-xl p-6">
                    <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Productos por Total de Ventas ($)</h2>
                    <div className="h-80 md:h-96">
                        <Line data={lineChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top', labels: { color: '#e0e0e0'}}}, scales: { y: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(128, 128, 128, 0.2)'}}, x: { ticks: { color: '#e0e0e0'}, grid: { color: 'rgba(128,128,128,0.2)'}}} }} />
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* Gráficos promociones */}
            {activeTab === 'promociones' && promociones && promociones.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                {promoPieChart && (
                  <div className="bg-dark-surface shadow-card-dark rounded-xl p-6">
                    <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Promociones por Cantidad Vendida</h2>
                    <div className="h-72 md:h-96 mx-auto max-w-md">
                      <Pie data={promoPieChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#e0e0e0'}}}}}/>
                    </div>
                  </div>
                )}
                {promoLineChart && (
                  <div className="lg:col-span-2 bg-dark-surface shadow-card-dark rounded-xl p-6">
                    <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Promociones por Total de Ventas ($)</h2>
                    <div className="h-80 md:h-96">
                      <Line data={promoLineChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top', labels: { color: '#e0e0e0'}}}, scales: { y: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(128, 128, 128, 0.2)'}}, x: { ticks: { color: '#e0e0e0'}, grid: { color: 'rgba(128,128,128,0.2)'}}} }} />
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* Gráficos insumos vendibles */}
            {activeTab === 'insumos' && insumosVendibles && insumosVendibles.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                {insumoPieChart && (
                  <div className="bg-dark-surface shadow-card-dark rounded-xl p-6">
                    <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Insumos por Cantidad Vendida</h2>
                    <div className="h-72 md:h-96 mx-auto max-w-md">
                      <Pie data={insumoPieChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#e0e0e0'}}}}}/>
                    </div>
                  </div>
                )}
                {insumoLineChart && (
                  <div className="lg:col-span-2 bg-dark-surface shadow-card-dark rounded-xl p-6">
                    <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Insumos por Total de Ventas ($)</h2>
                    <div className="h-80 md:h-96">
                      <Line data={insumoLineChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top', labels: { color: '#e0e0e0'}}}, scales: { y: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(128, 128, 128, 0.2)'}}, x: { ticks: { color: '#e0e0e0'}, grid: { color: 'rgba(128,128,128,0.2)'}}} }} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
