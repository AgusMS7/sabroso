import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faIndustry, 
  faWarehouse, 
  faChartLine, 
  faExclamationTriangle, 
  faCheckCircle, 
  faTimesCircle, 
  faCog, 
  faCalculator,
  faSpinner,
  faSearch,
  faDownload,
  faRefresh,
  faArrowLeft
} from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';
import { productionCalculatorService } from '../../API/Services/ProductionCalculatorService';
import { productionSummaryService, ProductionSummaryResponse } from '../../API/Services/ProductionSummaryService';
import { useSucursal } from '../../context/SucursalProvider';
import { ToastAlert } from '../../components/Toast/ToastAlert';
import { notify } from '../../components/Toast/ToastAlert';

interface ProductionCapacityData {
  articuloManufacturadoId: string;
  nombre: string;
  maxProduccion: number;
  puedeSerFabricado: boolean;
  insumos: {
    articuloInsumoId: string;
    nombre: string;
    cantidadRequerida: number;
    cantidadDisponible: number;
    unidadMedida: string;
    maxProduccionPorInsumo: number;
    esLimitante: boolean;
  }[];
  insumosLimitantes: {
    articuloInsumoId: string;
    nombre: string;
    cantidadRequerida: number;
    cantidadDisponible: number;
    unidadMedida: string;
    maxProduccionPorInsumo: number;
    esLimitante: boolean;
  }[];
  mensaje?: string;
}

// ProductionSummary reemplazado por ProductionSummaryResponse

export const ProductionCalculatorView: React.FC = () => {
  const navigate = useNavigate();
  const { sucursalActiva } = useSucursal();
  const [productionData, setProductionData] = useState<ProductionCapacityData[]>([]); // manufacturados para simulación
  const [filteredData, setFilteredData] = useState<ProductionCapacityData[]>([]);
  const [summaryApi, setSummaryApi] = useState<ProductionSummaryResponse | null>(null);
  // Nuevos estados para resultados filtrados de promociones e insumos
  const [filteredPromociones, setFilteredPromociones] = useState<ProductionSummaryResponse['promociones']['items']>([]);
  const [filteredInsumosVendibles, setFilteredInsumosVendibles] = useState<ProductionSummaryResponse['insumosVendibles']['items']>([]);
  const [criticalIngredients, setCriticalIngredients] = useState<any[]>([]); // se limpiará hasta recalcular con nuevo endpoint
  const [tab, setTab] = useState<'manufacturados' | 'promociones' | 'insumos'>('manufacturados');
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'producible' | 'not-producible'>('all');
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [showSimulation, setShowSimulation] = useState(false);
  const [simulationResults, setSimulationResults] = useState<any>(null);
  // Paginación
  // Tamaño de página configurable (persistente)
  const [pageSize, setPageSize] = useState<number>(() => {
    const stored = localStorage.getItem('productionPageSize');
    const n = stored ? parseInt(stored, 10) : 12;
    return [6,12,24,48].includes(n) ? n : 12;
  });
  const [pageManufacturados, setPageManufacturados] = useState(1);
  const [pagePromociones, setPagePromociones] = useState(1);
  const [pageInsumos, setPageInsumos] = useState(1);


  useEffect(() => {
    filterData();
  }, [productionData, searchTerm, filterStatus]);

  // Reset páginas cuando cambian filtros o data
  useEffect(() => {
    setPageManufacturados(1);
    setPagePromociones(1);
    setPageInsumos(1);
  }, [searchTerm, filterStatus, productionData]);

  // Reset páginas al cambiar tab
  useEffect(() => {
    if (tab === 'manufacturados') setPageManufacturados(1);
    if (tab === 'promociones') setPagePromociones(1);
    if (tab === 'insumos') setPageInsumos(1);
  }, [tab]);

  // Nuevo: cargar resumen consolidado
  useEffect(() => {
    if (sucursalActiva?.id) {
      loadSummary();
    }
  }, [sucursalActiva?.id]);

  const loadSummary = async () => {
    try {
      setIsLoading(true);
      if (!sucursalActiva?.id) return;
      const summary = await productionSummaryService.getSummaryBySucursal(sucursalActiva.id);
      setSummaryApi(summary);

      // Obtener detalles completos de insumos para cada manufacturado
      const manufacturadosPromises = summary.manufacturados.items.map(async (i) => {
        try {
          const detalleCompleto = await productionCalculatorService.getProductionCapacity(i.id);
          return {
            articuloManufacturadoId: i.id,
            nombre: i.denominacion,
            maxProduccion: i.maxProduccion,
            puedeSerFabricado: i.puedeSerFabricado,
            insumos: detalleCompleto.insumos,
            insumosLimitantes: detalleCompleto.insumosLimitantes,
            mensaje: i.mensaje,
          };
        } catch (error) {
          console.warn(`No se pudieron obtener insumos para ${i.denominacion}:`, error);
          // Retornar datos básicos si falla la obtención de insumos
          return {
            articuloManufacturadoId: i.id,
            nombre: i.denominacion,
            maxProduccion: i.maxProduccion,
            puedeSerFabricado: i.puedeSerFabricado,
            insumos: [],
            insumosLimitantes: [],
            mensaje: i.mensaje,
          };
        }
      });

      const manufacturados = await Promise.all(manufacturadosPromises);
      setProductionData(manufacturados);

      // Inicializar listas filtradas de promociones e insumos
      setFilteredPromociones(summary.promociones.items);
      setFilteredInsumosVendibles(summary.insumosVendibles.items);
      setCriticalIngredients([]); // TODO: derivar de backend si se requiere
      notify('Resumen de producción cargado', 'success');
    } catch (e) {
      console.error(e);
      notify('Error al cargar resumen de producción', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const filterData = () => {
  let filtered = productionData;

    // Filtrar por búsqueda
    if (searchTerm) {
      filtered = filtered.filter(product =>
        product.nombre.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filtrar por estado
    if (filterStatus === 'producible') {
      filtered = filtered.filter(product => product.puedeSerFabricado);
    } else if (filterStatus === 'not-producible') {
      filtered = filtered.filter(product => !product.puedeSerFabricado);
    }

    // Orden: primero fabricables luego no; dentro de cada grupo por mayor maxProduccion
    filtered = filtered.slice().sort((a,b)=> {
      if (a.puedeSerFabricado !== b.puedeSerFabricado) {
        return a.puedeSerFabricado ? -1 : 1; // true primero
      }
      return b.maxProduccion - a.maxProduccion;
    });
    setFilteredData(filtered);
  };

  // Filtrado específico para promociones e insumos basado en searchTerm
  useEffect(() => {
    if (!summaryApi) return;
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      setFilteredPromociones(summaryApi.promociones.items);
      setFilteredInsumosVendibles(summaryApi.insumosVendibles.items);
    } else {
      setFilteredPromociones(
        summaryApi.promociones.items.filter(p => p.nombre.toLowerCase().includes(term))
      );
      setFilteredInsumosVendibles(
        summaryApi.insumosVendibles.items.filter(i => i.denominacion.toLowerCase().includes(term))
      );
    }
  }, [searchTerm, summaryApi]);

  const toggleProductSelection = (productId: string) => {
    const newSelection = new Set(selectedProducts);
    if (newSelection.has(productId)) {
      newSelection.delete(productId);
    } else {
      newSelection.add(productId);
    }
    setSelectedProducts(newSelection);
  };

  const runSimulation = async () => {
    if (selectedProducts.size === 0) {
      notify('Selecciona al menos un producto para simular', 'warning');
      return;
    }

    try {
      setIsLoading(true);
      
      const productionPlan = Array.from(selectedProducts).map(productId => ({
        articuloManufacturadoId: productId,
        cantidad: 1 // Por defecto 1 unidad, se puede hacer más avanzado
      }));

      const simulation = await productionCalculatorService.simulateProduction(productionPlan);
      setSimulationResults(simulation);
      setShowSimulation(true);
      
    } catch (error) {
      console.error('Error en simulación:', error);
      notify('Error al ejecutar simulación', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const exportData = () => {
    try {
      // Importar dinámicamente XLSX
      import('xlsx').then((XLSX) => {
        // Crear libro de Excel
        const workbook = XLSX.utils.book_new();

        // === HOJA 1: Resumen Ejecutivo ===
        const resumenData = [
          ['REPORTE DE CAPACIDAD DE PRODUCCIÓN'],
          ['Fecha de Generación:', new Date().toLocaleDateString('es-ES')],
          ['Hora de Generación:', new Date().toLocaleTimeString('es-ES')],
          [],
          ['RESUMEN MANUFACTURADOS'],
          ['Total:', summaryApi?.manufacturados.total || 0],
          ['Fabricables:', summaryApi?.manufacturados.fabricables || 0],
          ['No Fabricables:', summaryApi?.manufacturados.noFabricables || 0],
          ['% Fabricable:', `${(summaryApi?.manufacturados.porcentajeFabricable || 0).toFixed(1)}%`],
          [],
          ['RESUMEN PROMOCIONES'],
          ['Total:', summaryApi?.promociones.total || 0],
          ['Fabricables:', summaryApi?.promociones.fabricables || 0],
          ['No Fabricables:', summaryApi?.promociones.noFabricables || 0],
          ['% Fabricable:', `${(summaryApi?.promociones.porcentajeFabricable || 0).toFixed(1)}%`],
          [],
          ['RESUMEN INSUMOS VENDIBLES'],
          ['Total:', summaryApi?.insumosVendibles.total || 0],
          ['Críticos:', summaryApi?.insumosVendibles.criticos || 0],
          ['% Críticos:', `${(summaryApi?.insumosVendibles.porcentajeCriticos || 0).toFixed(1)}%`],
          []
        ];

        const wsResumen = XLSX.utils.aoa_to_sheet(resumenData);
        
        // Agregar estilos al resumen
        wsResumen['!cols'] = [{ width: 25 }, { width: 20 }];
        XLSX.utils.book_append_sheet(workbook, wsResumen, 'Resumen');

        // === HOJA 2: Detalle de Productos ===
        const productosHeader = [
          'ID Producto',
          'Nombre del Producto',
          'Máxima Producción',
          'Puede Fabricarse',
          'Estado',
          'Insumos Limitantes',
          'Total Insumos',
          'Mensaje'
        ];

        const productosData = filteredData.map(product => [
          product.articuloManufacturadoId,
          product.nombre,
          product.maxProduccion,
          product.puedeSerFabricado ? 'SÍ' : 'NO',
          product.puedeSerFabricado 
            ? (product.maxProduccion >= 5 ? 'ÓPTIMO' : 'LIMITADO')
            : 'CRÍTICO',
          product.insumosLimitantes.map(i => i.nombre).join(', '),
          product.insumos.length,
          product.mensaje || 'Sin observaciones'
        ]);

        const wsProductos = XLSX.utils.aoa_to_sheet([productosHeader, ...productosData]);
        
        // Configurar ancho de columnas
        wsProductos['!cols'] = [
          { width: 15 }, // ID
          { width: 30 }, // Nombre
          { width: 15 }, // Max Producción
          { width: 12 }, // Puede Fabricarse
          { width: 12 }, // Estado
          { width: 40 }, // Insumos Limitantes
          { width: 12 }, // Total Insumos
          { width: 30 }  // Mensaje
        ];

        XLSX.utils.book_append_sheet(workbook, wsProductos, 'Detalle Productos');

        // === HOJA 3: Análisis de Insumos ===
        if (criticalIngredients && criticalIngredients.length > 0) {
          const insumosHeader = [
            'ID Insumo',
            'Nombre del Insumo',
            'Productos Afectados',
            'Cantidad Disponible',
            'Unidad de Medida',
            'Nivel de Criticidad'
          ];

          const insumosData = criticalIngredients.map(ingredient => [
            ingredient.articuloInsumoId,
            ingredient.nombre,
            ingredient.productosAfectados,
            ingredient.cantidadDisponible,
            ingredient.unidadMedida,
            ingredient.productosAfectados > 3 ? 'MUY CRÍTICO' : 
            ingredient.productosAfectados > 1 ? 'CRÍTICO' : 'NORMAL'
          ]);

          const wsInsumos = XLSX.utils.aoa_to_sheet([insumosHeader, ...insumosData]);
          
          wsInsumos['!cols'] = [
            { width: 15 }, // ID
            { width: 25 }, // Nombre
            { width: 15 }, // Productos Afectados
            { width: 18 }, // Cantidad Disponible
            { width: 15 }, // Unidad
            { width: 15 }  // Criticidad
          ];

          XLSX.utils.book_append_sheet(workbook, wsInsumos, 'Análisis Insumos');
        }

        // === HOJA 4: Recomendaciones ===
        const recomendacionesData = [
          ['RECOMENDACIONES PARA OPTIMIZACIÓN DE PRODUCCIÓN'],
          [],
          ['1. PRODUCTOS CRÍTICOS (No Fabricables):'],
          ...filteredData
            .filter(p => !p.puedeSerFabricado)
            .map(p => [`   • ${p.nombre}: ${p.mensaje || 'Revisar stock de insumos'}`]),
          [],
          ['2. PRODUCTOS LIMITADOS (Producción < 5 unidades):'],
          ...filteredData
            .filter(p => p.puedeSerFabricado && p.maxProduccion < 5)
            .map(p => [`   • ${p.nombre}: Máximo ${p.maxProduccion} unidades`]),
          [],
          ['3. INSUMOS CRÍTICOS A REABASTECER:'],
          ...(criticalIngredients || [])
            .filter(i => i.productosAfectados > 1)
            .map(i => [`   • ${i.nombre}: Afecta ${i.productosAfectados} productos`]),
          [],
          ['4. ACCIONES RECOMENDADAS:'],
          ['   • Revisar y reabastecer insumos críticos'],
          ['   • Planificar compras basándose en demanda proyectada'],
          ['   • Considerar proveedores alternativos para insumos limitantes'],
          ['   • Establecer niveles mínimos de stock de seguridad']
        ];

        const wsRecomendaciones = XLSX.utils.aoa_to_sheet(recomendacionesData);
        wsRecomendaciones['!cols'] = [{ width: 60 }];
        XLSX.utils.book_append_sheet(workbook, wsRecomendaciones, 'Recomendaciones');

        // Generar archivo
        const fileName = `Capacidad_Produccion_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(workbook, fileName);
        
        notify('Archivo Excel generado exitosamente', 'success');
      });
    } catch (error) {
      console.error('Error generando Excel:', error);
      notify('Error al generar el archivo Excel', 'error');
    }
  };

  const getStatusColor = (product: ProductionCapacityData) => {
    if (!product.puedeSerFabricado) return 'text-red-500';
    if (product.maxProduccion < 5) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getStatusIcon = (product: ProductionCapacityData) => {
    if (!product.puedeSerFabricado) return faTimesCircle;
    if (product.maxProduccion < 5) return faExclamationTriangle;
    return faCheckCircle;
  };

  const exportSimulationResults = () => {
    if (!simulationResults) {
      notify('No hay resultados de simulación para exportar', 'warning');
      return;
    }

    try {
      import('xlsx').then((XLSX) => {
        const workbook = XLSX.utils.book_new();

        // === HOJA 1: Resumen de Simulación ===
        const resumenSimulacion = [
          ['RESULTADOS DE SIMULACIÓN DE PRODUCCIÓN'],
          ['Fecha de Simulación:', new Date().toLocaleDateString('es-ES')],
          ['Hora de Simulación:', new Date().toLocaleTimeString('es-ES')],
          [],
          ['RESULTADO GENERAL'],
          ['Estado de la Simulación:', simulationResults.viable ? 'VIABLE' : 'NO VIABLE'],
          ['Productos Simulados:', selectedProducts.size],
          ['Conflictos Detectados:', simulationResults.conflictos.length],
          []
        ];

        const wsResumenSim = XLSX.utils.aoa_to_sheet(resumenSimulacion);
        wsResumenSim['!cols'] = [{ width: 25 }, { width: 20 }];
        XLSX.utils.book_append_sheet(workbook, wsResumenSim, 'Resumen Simulación');

        // === HOJA 2: Conflictos ===
        if (simulationResults.conflictos.length > 0) {
          const conflictosHeader = ['Nº', 'Descripción del Conflicto'];
          const conflictosData = simulationResults.conflictos.map((conflicto: string, index: number) => [
            index + 1,
            conflicto
          ]);

          const wsConflictos = XLSX.utils.aoa_to_sheet([conflictosHeader, ...conflictosData]);
          wsConflictos['!cols'] = [{ width: 5 }, { width: 50 }];
          XLSX.utils.book_append_sheet(workbook, wsConflictos, 'Conflictos');
        }

        // === HOJA 3: Stock Resultante ===
        const stockHeader = [
          'Insumo',
          'Stock Inicial',
          'Consumo Planificado',
          'Stock Resultante',
          'Estado'
        ];

        const stockData = simulationResults.stockResultante.map((stock: any) => [
          stock.nombre,
          stock.stockActual,
          stock.consumo,
          stock.stockResultante,
          stock.stockResultante < 5 ? 'CRÍTICO' : 
          stock.stockResultante < 10 ? 'BAJO' : 'NORMAL'
        ]);

        const wsStock = XLSX.utils.aoa_to_sheet([stockHeader, ...stockData]);
        wsStock['!cols'] = [
          { width: 25 }, // Insumo
          { width: 12 }, // Stock Inicial
          { width: 15 }, // Consumo
          { width: 15 }, // Stock Resultante
          { width: 12 }  // Estado
        ];
        XLSX.utils.book_append_sheet(workbook, wsStock, 'Stock Resultante');

        // === HOJA 4: Productos Seleccionados ===
        const productosSeleccionados = filteredData.filter(p => 
          selectedProducts.has(p.articuloManufacturadoId)
        );

        if (productosSeleccionados.length > 0) {
          const productosHeader = [
            'Producto',
            'Capacidad Máxima',
            'Estado',
            'Insumos Requeridos'
          ];

          const productosSimData = productosSeleccionados.map(product => [
            product.nombre,
            product.maxProduccion,
            product.puedeSerFabricado ? 'FABRICABLE' : 'NO FABRICABLE',
            product.insumos.length
          ]);

          const wsProductosSim = XLSX.utils.aoa_to_sheet([productosHeader, ...productosSimData]);
          wsProductosSim['!cols'] = [
            { width: 30 }, // Producto
            { width: 15 }, // Capacidad
            { width: 15 }, // Estado
            { width: 15 }  // Insumos
          ];
          XLSX.utils.book_append_sheet(workbook, wsProductosSim, 'Productos Simulados');
        }

        // Generar archivo
        const fileName = `Simulacion_Produccion_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(workbook, fileName);
        
        notify('Archivo de simulación generado exitosamente', 'success');
      });
    } catch (error) {
      console.error('Error generando Excel de simulación:', error);
      notify('Error al generar el archivo de simulación', 'error');
    }
  };

  if (isLoading && productionData.length === 0) {
    return (
      <div className="bg-dark-primary min-h-screen flex flex-col items-center justify-center text-center p-8">
        <div className="animate-pulse flex flex-col items-center">
          <FontAwesomeIcon icon={faSpinner} className="text-accent-cyan text-6xl mb-6 animate-spin" />
          <p className="text-text-dark-secondary text-xl">Calculando capacidad de producción...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary min-h-screen py-8 px-4 md:px-6 lg:px-8 font-body text-text-dark-primary">
      <div className="container mx-auto max-w-7xl">
        <ToastAlert />
        
        {/* Header */}
        <header className="mb-10 text-center">
          <h1 className="text-4xl md:text-5xl font-display text-accent-cyan mb-3 flex items-center justify-center">
            <FontAwesomeIcon icon={faIndustry} className="mr-4" />
            Calculadora de Producción
          </h1>
          <p className="text-lg text-text-dark-secondary">
            Analiza la capacidad de fabricación basada en el stock de insumos disponibles
          </p>
        </header>

        {/* Resumen Global */}
  {summaryApi && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
            <div className="bg-dark-surface rounded-xl p-6 border border-accent-cyan/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-text-dark-secondary text-sm">Manufacturados</p>
                  <p className="text-2xl font-bold text-accent-cyan">{summaryApi.manufacturados.total}</p>
                </div>
                <FontAwesomeIcon icon={faWarehouse} className="text-accent-cyan text-2xl" />
              </div>
            </div>
            
            <div className="bg-dark-surface rounded-xl p-6 border border-green-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-text-dark-secondary text-sm">Promociones</p>
                  <p className="text-2xl font-bold text-green-500">{summaryApi.promociones.total}</p>
                </div>
                <FontAwesomeIcon icon={faCheckCircle} className="text-green-500 text-2xl" />
              </div>
            </div>
            
            <div className="bg-dark-surface rounded-xl p-6 border border-red-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-text-dark-secondary text-sm">Insumos Vendibles</p>
                  <p className="text-2xl font-bold text-red-500">{summaryApi.insumosVendibles.total}</p>
                </div>
                <FontAwesomeIcon icon={faTimesCircle} className="text-red-500 text-2xl" />
              </div>
            </div>
            
            <div className="bg-dark-surface rounded-xl p-6 border border-accent-magenta/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-text-dark-secondary text-sm">% Fab. M</p>
                  <p className="text-2xl font-bold text-accent-magenta">{summaryApi.manufacturados.porcentajeFabricable.toFixed(1)}%</p>
                </div>
                <FontAwesomeIcon icon={faChartLine} className="text-accent-magenta text-2xl" />
              </div>
            </div>
            
            <div className="bg-dark-surface rounded-xl p-6 border border-accent-yellow/20">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-text-dark-secondary text-sm">% Crit. Ins.</p>
                  <p className="text-2xl font-bold text-accent-yellow">{summaryApi.insumosVendibles.porcentajeCriticos.toFixed(1)}%</p>
                </div>
                <FontAwesomeIcon icon={faCalculator} className="text-accent-yellow text-2xl" />
              </div>
            </div>
          </div>
        )}

        {/* Controles */}
        <div className="bg-dark-surface rounded-xl p-6 mb-8 border border-accent-cyan/20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Búsqueda */}
              <div className="relative">
                <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-dark-secondary" />
                <input
                  type="text"
                  placeholder="Buscar productos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-dark-primary border border-accent-cyan/30 rounded-lg pl-10 pr-4 py-2 text-text-dark-primary focus:outline-none focus:border-accent-cyan"
                />
              </div>

              {/* Filtro de estado */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="bg-dark-primary border border-accent-cyan/30 rounded-lg px-4 py-2 text-text-dark-primary focus:outline-none focus:border-accent-cyan"
              >
                <option value="all">Todos</option>
                <option value="producible">Fabricables</option>
                <option value="not-producible">No Fabricables</option>
              </select>

              {/* Selector tamaño página */}
              <select
                value={pageSize}
                onChange={(e)=> {
                  const val = parseInt(e.target.value,10);
                  setPageSize(val);
                  localStorage.setItem('productionPageSize', String(val));
                  // reset páginas
                  setPageManufacturados(1);
                  setPagePromociones(1);
                  setPageInsumos(1);
                }}
                className="bg-dark-primary border border-accent-cyan/30 rounded-lg px-3 py-2 text-text-dark-primary focus:outline-none focus:border-accent-cyan"
              >
                <option value={6}>6 / pág</option>
                <option value={12}>12 / pág</option>
                <option value={24}>24 / pág</option>
                <option value={48}>48 / pág</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={runSimulation}
                disabled={selectedProducts.size === 0 || isLoading}
                className="bg-accent-magenta hover:bg-accent-magenta-hover text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <FontAwesomeIcon icon={faCog} />
                Simular ({selectedProducts.size})
              </button>

              <button
                onClick={exportData}
                className="bg-accent-cyan hover:bg-accent-cyan-hover text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                <FontAwesomeIcon icon={faDownload} />
                Exportar Excel
              </button>

              <button
                onClick={loadSummary}
                disabled={isLoading}
                className="bg-accent-yellow hover:bg-accent-yellow-hover text-dark-primary px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <FontAwesomeIcon icon={faRefresh} className={isLoading ? 'animate-spin' : ''} />
                Actualizar
              </button>
            </div>
          </div>
        </div>

        {/* Botón Volver al Dashboard */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/employee')}
            className="flex items-center gap-2 bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            Volver al Dashboard
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-4">
          {['manufacturados','promociones','insumos'].map(t => (
            <button key={t} onClick={()=> setTab(t as any)} className={`px-4 py-2 rounded-lg text-sm font-medium border ${tab===t? 'bg-accent-cyan text-white border-accent-cyan':'bg-dark-surface border-gray-700 text-text-dark-secondary hover:text-text-dark-primary'}`}>{t.toUpperCase()}</button>
          ))}
        </div>

  {tab==='promociones' && summaryApi && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
      {filteredPromociones
              .slice()
              .sort((a,b)=> {
                if (a.puedeFabricarse !== b.puedeFabricarse) {
                  return a.puedeFabricarse ? -1 : 1;
                }
                return (b.maxPromociones||0) - (a.maxPromociones||0);
              })
              .slice((pagePromociones-1)*pageSize, pagePromociones*pageSize)
              .map(p => (
              <div key={p.promocionId} className="bg-dark-surface rounded-xl p-5 border border-gray-700">
                <h3 className="font-display text-text-dark-primary mb-2">{p.nombre}</h3>
                <p className={`text-sm mb-2 ${p.puedeFabricarse? 'text-green-400':'text-red-400'}`}>{p.puedeFabricarse? `Max ${p.maxPromociones} promociones`:'No fabricable'}</p>
                <p className="text-xs text-text-dark-secondary mb-2">{p.mensaje}</p>
                <div className="space-y-1 max-h-32 overflow-y-auto text-xs">
                  {p.detalles.map(d => (
                    <div key={d.idProducto} className="flex justify-between gap-2">
                      <span className="truncate">{d.nombreProducto}</span>
                      <span className="text-text-dark-secondary">{d.cantidadPorPromocion}x / {d.capacidadDisponible}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
    {tab==='promociones' && summaryApi && filteredPromociones.length > pageSize && (
          <Pagination
            current={pagePromociones}
      totalItems={filteredPromociones.length}
      pageSize={pageSize}
            onChange={setPagePromociones}
          />
        )}

  {tab==='insumos' && summaryApi && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
      {filteredInsumosVendibles
              .slice()
              .sort((a,b)=> {
                if (a.esCritico !== b.esCritico) return a.esCritico ? -1 : 1; // críticos primero
                return (b.stockActual||0) - (a.stockActual||0);
              })
              .slice((pageInsumos-1)*pageSize, pageInsumos*pageSize)
              .map(i => (
              <div key={i.id} className={`bg-dark-surface rounded-xl p-5 border ${i.esCritico? 'border-red-500/40':'border-gray-700'}`}>
                <h3 className="font-display text-text-dark-primary mb-2">{i.denominacion}</h3>
                <p className={`text-sm ${i.esCritico? 'text-red-400':'text-green-400'}`}>Stock: {i.stockActual} {i.unidadMedida}</p>
                <p className="text-xs text-text-dark-secondary">Min: {i.stockMinimo}{i.stockMaximo? ` / Max: ${i.stockMaximo}`:''}</p>
              </div>
            ))}
          </div>
        )}
    {tab==='insumos' && summaryApi && filteredInsumosVendibles.length > pageSize && (
          <Pagination
            current={pageInsumos}
      totalItems={filteredInsumosVendibles.length}
      pageSize={pageSize}
            onChange={setPageInsumos}
          />
        )}

  {tab==='manufacturados' && (
  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredData
            .slice((pageManufacturados-1)*pageSize, pageManufacturados*pageSize)
            .map((product) => (
            <div
              key={product.articuloManufacturadoId}
              className={`bg-dark-surface rounded-xl p-6 border transition-all duration-300 cursor-pointer ${
                selectedProducts.has(product.articuloManufacturadoId)
                  ? 'border-accent-cyan shadow-lg shadow-accent-cyan/20'
                  : 'border-gray-700 hover:border-accent-cyan/50'
              } ${product.insumos.length > 8 ? 'row-span-2' : ''}`}
              onClick={() => toggleProductSelection(product.articuloManufacturadoId)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-display text-text-dark-primary">{product.nombre}</h3>
                    {product.insumos.length > 0 && (
                      <span className="text-xs text-text-dark-secondary bg-dark-primary px-2 py-1 rounded-full">
                        {product.insumos.length} insumos
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <FontAwesomeIcon
                      icon={getStatusIcon(product)}
                      className={`${getStatusColor(product)} text-lg`}
                    />
                    <span className={`font-medium ${getStatusColor(product)}`}>
                      {product.puedeSerFabricado ? `${product.maxProduccion} unidades` : 'No fabricable'}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={selectedProducts.has(product.articuloManufacturadoId)}
                  onChange={() => toggleProductSelection(product.articuloManufacturadoId)}
                  className="w-5 h-5 text-accent-cyan"
                />
              </div>

              {product.mensaje && (
                <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-3 mb-4">
                  <p className="text-yellow-400 text-sm">{product.mensaje}</p>
                </div>
              )}

              {/* Mostrar todos los insumos */}
              {product.insumos.length > 0 && (
                <div className="space-y-3">
                  <p className="text-text-dark-secondary text-sm font-medium border-t border-gray-700 pt-3">
                    Insumos Requeridos:
                  </p>
                  <div className={`space-y-2 ${product.insumos.length > 6 ? 'max-h-64 overflow-y-auto' : 'max-h-48'} ${product.insumos.length > 6 ? 'scroll-smooth' : ''}`}>
                    {product.insumos.map((insumo, index) => (
                      <div key={index} className="flex justify-between items-center text-sm p-2 bg-dark-primary/50 rounded-lg hover:bg-dark-primary/70 transition-colors">
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className={`font-medium truncate ${insumo.esLimitante ? 'text-red-400' : 'text-text-dark-primary'}`}>
                            {insumo.nombre}
                            {insumo.esLimitante && <span className="text-xs ml-1">(limitante)</span>}
                          </span>
                        </div>
                        <div className="text-right ml-2">
                          <div className="text-accent-cyan font-medium">
                            {insumo.cantidadRequerida} {insumo.unidadMedida}
                          </div>
                          <div className={`text-xs ${insumo.cantidadDisponible >= insumo.cantidadRequerida ? 'text-green-400' : 'text-red-400'}`}>
                            Disp: {insumo.cantidadDisponible}
                          </div>
                        </div>
                      </div>
                    ))}
                    {product.insumos.length > 6 && (
                      <div className="text-center text-xs text-text-dark-secondary py-1">
                        Desplázate para ver más insumos
                      </div>
                    )}
                  </div>
                </div>
              )}

              {product.insumosLimitantes.length > 0 && (
                <div className="mt-3 p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
                  <p className="text-red-400 text-sm font-medium mb-2">
                    ⚠️ Insumos Limitantes ({product.insumosLimitantes.length}):
                  </p>
                  <div className="space-y-1">
                    {product.insumosLimitantes.map((insumo, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span className="text-red-400">{insumo.nombre}</span>
                        <span className="text-text-dark-secondary">
                          {insumo.cantidadDisponible}/{insumo.cantidadRequerida} {insumo.unidadMedida}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
  </div>
  )}
  {tab==='manufacturados' && filteredData.length > pageSize && (
    <Pagination
      current={pageManufacturados}
      totalItems={filteredData.length}
      pageSize={pageSize}
      onChange={setPageManufacturados}
    />
  )}

  {tab==='manufacturados' && filteredData.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <FontAwesomeIcon icon={faSearch} className="text-text-dark-secondary text-4xl mb-4" />
            <p className="text-text-dark-secondary text-lg">No se encontraron productos con los filtros aplicados</p>
          </div>
        )}

        {/* Ingredientes Críticos */}
  {tab==='manufacturados' && criticalIngredients.length > 0 && (
          <div className="mt-8 bg-dark-surface rounded-xl p-6 border border-red-500/20">
            <h3 className="text-xl font-display text-red-400 mb-4 flex items-center gap-2">
              <FontAwesomeIcon icon={faExclamationTriangle} />
              Insumos Críticos
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {criticalIngredients.slice(0, 6).map((ingredient, index) => (
                <div key={index} className="bg-dark-primary rounded-lg p-4 border border-red-500/30">
                  <h4 className="font-medium text-text-dark-primary mb-2">{ingredient.nombre}</h4>
                  <p className="text-red-400 text-sm">Afecta {ingredient.productosAfectados} productos</p>
                  <p className="text-text-dark-secondary text-sm">
                    Stock: {ingredient.cantidadDisponible} {ingredient.unidadMedida}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal de Simulación */}
        {showSimulation && simulationResults && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-dark-surface rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-display text-accent-cyan">Resultados de Simulación</h3>
                <div className="flex items-center gap-3">
                  <button
                    onClick={exportSimulationResults}
                    className="bg-accent-cyan hover:bg-accent-cyan-hover text-white px-3 py-1 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    <FontAwesomeIcon icon={faDownload} />
                    Exportar
                  </button>
                  <button
                    onClick={() => setShowSimulation(false)}
                    className="text-text-dark-secondary hover:text-text-dark-primary text-xl"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className={`p-4 rounded-lg border ${
                  simulationResults.viable 
                    ? 'bg-green-900/20 border-green-500/30' 
                    : 'bg-red-900/20 border-red-500/30'
                }`}>
                  <p className={`font-medium ${simulationResults.viable ? 'text-green-400' : 'text-red-400'}`}>
                    {simulationResults.viable ? '✓ Producción Viable' : '✗ Producción No Viable'}
                  </p>
                </div>

                {simulationResults.conflictos.length > 0 && (
                  <div>
                    <h4 className="font-medium text-text-dark-primary mb-2">Conflictos:</h4>
                    <ul className="space-y-1">
                      {simulationResults.conflictos.map((conflicto: string, index: number) => (
                        <li key={index} className="text-red-400 text-sm">• {conflicto}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h4 className="font-medium text-text-dark-primary mb-2">Stock Resultante:</h4>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {simulationResults.stockResultante.map((stock: any, index: number) => (
                      <div key={index} className="flex justify-between items-center text-sm p-2 bg-dark-primary rounded">
                        <span>{stock.nombre}</span>
                        <span className={stock.stockResultante < 5 ? 'text-red-400' : 'text-green-400'}>
                          {stock.stockResultante}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductionCalculatorView; 
// Componente de paginación simple local
interface PaginationProps {
  current: number;
  totalItems: number;
  pageSize: number;
  onChange: (p:number)=>void;
}

const Pagination: React.FC<PaginationProps> = ({ current, totalItems, pageSize, onChange }) => {
  const totalPages = Math.ceil(totalItems / pageSize);
  if (totalPages <= 1) return null;

  const go = (p:number) => {
    if (p < 1 || p > totalPages) return;
    onChange(p);
    // scroll top suave
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Construir rango compacto (1 ... prev current next ... last)
  const pages: (number|string)[] = [];
  for (let p=1; p<= totalPages; p++) {
    if (p===1 || p=== totalPages || Math.abs(p-current) <=1) {
      pages.push(p);
    } else if (pages[pages.length-1] !== '...') {
      pages.push('...');
    }
  }

  return (
    <div className="flex items-center justify-center gap-2 mt-6 mb-10">
      <button
        onClick={()=> go(current-1)}
        disabled={current===1}
        className="px-3 py-1 rounded bg-dark-surface border border-gray-700 text-sm disabled:opacity-40 hover:border-accent-cyan/50"
      >Anterior</button>
      {pages.map((p,i)=> p==='...'
        ? <span key={i} className="px-2 text-text-dark-secondary">...</span>
        : <button
            key={p as number}
            onClick={()=> go(p as number)}
            className={`px-3 py-1 rounded text-sm border ${p===current? 'bg-accent-cyan text-white border-accent-cyan':'bg-dark-surface border-gray-700 hover:border-accent-cyan/50 text-text-dark-secondary'}`}
          >{p}</button>
      )}
      <button
        onClick={()=> go(current+1)}
        disabled={current=== totalPages}
        className="px-3 py-1 rounded bg-dark-surface border border-gray-700 text-sm disabled:opacity-40 hover:border-accent-cyan/50"
      >Siguiente</button>
    </div>
  );
};