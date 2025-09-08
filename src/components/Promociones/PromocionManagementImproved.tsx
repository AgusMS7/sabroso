import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { PromocionDto, GetPromocionesQueryDto } from '../../Interfaces/ABM/Promocion';
import { SucursalDto } from '../../Interfaces/ABM/Sucursal';
import SucursalService from '../../API/Requests/SucursalRequests/SucursalService';
import { Button } from '../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTags,
  faEdit,
  faToggleOn,
  faToggleOff,
  faPlus,
  faFilter,
  faRedo,
  faTimesCircle,
  faCheckCircle,
  faCalendarAlt,
  faTrash,
  faEye,
  faSearch,
  faStore,
  faGlobe,
  faClock,
  faUtensils,
  faCalculator,
  faChevronDown,
  faChevronUp,
  faBoxOpen,
} from '@fortawesome/free-solid-svg-icons';
import { ProductionCalculatorService } from '../../API/Services/ProductionCalculatorService';
import { apiService } from '../../API/Services/ApiService';
import { notify, ToastAlert } from '../Toast/ToastAlert';
import { PaginationControls } from '../Pagination/PaginationControls';
import { ABMPageHeader } from '../ABM/Common/ABMPageHeader';
import { ConfirmationModal } from '../Modal/ConfirmationModal';
import { formatearSoloFecha } from '../../Utils/DateUtils';
import { formatearPrecio } from '../../Utils/CalculosUtils';
import { PromocionDetailImproved } from './PromocionDetailImproved';

const ITEMS_PER_PAGE_PROMOCIONES = 12;

interface PromocionFiltersState {
  denominacion?: string;
  sucursalId?: string;
  activa?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  tipoPromocion?: string;
}

const initialPromocionFilters: PromocionFiltersState = {
  denominacion: '',
  sucursalId: '',
  activa: '',
  fechaDesde: '',
  fechaHasta: '',
  tipoPromocion: '',
};

export const PromocionManagementImproved = () => {
  const navigate = useNavigate();

  const [promociones, setPromociones] = useState<PromocionDto[]>([]);
  const [sucursales, setSucursales] = useState<SucursalDto[]>([]);
  const [filters, setFilters] = useState<PromocionFiltersState>(initialPromocionFilters);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [selectedPromocion, setSelectedPromocion] = useState<string | null>(null);
  // viewMode eliminado por no uso

  // Estados para cálculo de costos
  const [costosCalculados, setCostosCalculados] = useState<Record<string, any>>({});
  const [loadingCostos, setLoadingCostos] = useState<Record<string, boolean>>({});
  const [expandedCostos, setExpandedCostos] = useState<Record<string, boolean>>({});

  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE_PROMOCIONES);

  // Cargar datos iniciales
  const loadInitialData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [, sucursalesResponse] = await Promise.all([
        fetchPromociones(),
        SucursalService.getSucursales({ limit: 100, activa: true }),
      ]);

      if (sucursalesResponse?.data && Array.isArray(sucursalesResponse.data)) {
        setSucursales(sucursalesResponse.data);
      } else if (Array.isArray(sucursalesResponse)) {
        setSucursales(sucursalesResponse);
      }
    } catch (error: any) {
      console.error('Error loading initial data:', error);
      notify(`Error al cargar datos: ${error.message}`, 'error');
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  // Cargar promociones
  const fetchPromociones = useCallback(async () => {
    setIsLoading(true);
    try {
      const queryParams: GetPromocionesQueryDto = {
        page: currentPage,
        limit: ITEMS_PER_PAGE_PROMOCIONES,
      };

      // Agregar filtros si están definidos
      if (filters.denominacion?.trim()) {
        queryParams.denominacion = filters.denominacion.trim();
      }
      if (filters.sucursalId && filters.sucursalId !== '') {
        queryParams.sucursalId = filters.sucursalId;
      }
      if (filters.activa && filters.activa !== '') {
        queryParams.activa = filters.activa === 'true';
      }
      if (filters.fechaDesde) {
        queryParams.fechaDesde = filters.fechaDesde;
      }
      if (filters.fechaHasta) {
        queryParams.fechaHasta = filters.fechaHasta;
      }

  const response = await PromocionService.getPromociones(queryParams);

      let loaded: any[] = [];
      let total = 0;
      if (response && Array.isArray(response.data)) {
        loaded = response.data;
        total = response.total || response.data.length;
      } else if (Array.isArray(response)) {
        loaded = response;
        total = response.length;
      }

      if (loaded.length) {
        try {
          const prodService = ProductionCalculatorService.getInstance();
          const idsSet = new Set<string>();
          // Recolectar TODOS los posibles identificadores de artículos manufacturados usados en los detalles
          loaded.forEach(p => (p.detalles || []).forEach((d: any) => {
            const manufacturadoId = d.articuloManufacturadoId || d.articuloId || d.articuloManufacturado?.id || d.articulo?.id;
            if (manufacturadoId && typeof manufacturadoId === 'string') idsSet.add(manufacturadoId);
          }));
          const ids = Array.from(idsSet);
          let capacityMap: Record<string, { maxProduccion: number; puedeSerFabricado: boolean }> = {};
          if (ids.length) {
            try {
              const batch = await prodService.getBatchProductionCapacity(ids);
              if (batch?.productos) {
                batch.productos.forEach((c: any) => {
                  capacityMap[c.articuloManufacturadoId] = { maxProduccion: c.maxProduccion, puedeSerFabricado: c.puedeSerFabricado };
                });
              }
            } catch (e) { console.warn('⚠️ No se pudo obtener capacidad batch promociones ABM', e); }
          }
          let insumosVendibles: any[] = [];
          const insumoStock: Record<string, number> = {};
          try {
            insumosVendibles = await apiService.get<any[]>('/articulos-insumo/vendibles');
            insumosVendibles.forEach(i => { if (i?.id) insumoStock[i.id] = Number(i.stockActual) || 0; });
          } catch (e) { console.warn('⚠️ No se pudieron obtener insumos vendibles ABM', e); }

          loaded = loaded.map(p => {
            let maxBundles: number | null = null;
            const faltantes: string[] = [];
            (p.detalles || []).forEach((d: any) => {
              // Compatibilidad amplia de campos
              const manufacturadoId = d.articuloManufacturadoId || d.articuloId || d.articuloManufacturado?.id || d.articulo?.id;
              const insumoId = d.insumoId || d.articuloInsumoId || d.insumo?.id || d.articuloInsumo?.id;
              const qty = Number(d.cantidad) || 1;

              // Si no hay ningún identificador válido, ignoramos este detalle (no lo hacemos limitante)
              if (!manufacturadoId && !insumoId) return;

              if (manufacturadoId && capacityMap[manufacturadoId]) {
                const cap = capacityMap[manufacturadoId];
                const producibles = cap.puedeSerFabricado && cap.maxProduccion > 0 ? Math.floor(cap.maxProduccion / qty) : 0;
                if (producibles <= 0) faltantes.push(d.articuloManufacturado?.denominacion || d.articulo?.denominacion || manufacturadoId);
                maxBundles = maxBundles === null ? producibles : Math.min(maxBundles, producibles);
              } else if (insumoId && insumoStock[insumoId] !== undefined) {
                const producibles = Math.floor(insumoStock[insumoId] / qty);
                if (producibles <= 0) faltantes.push(d.insumo?.denominacion || d.articuloInsumo?.denominacion || insumoId);
                maxBundles = maxBundles === null ? producibles : Math.min(maxBundles, producibles);
              } else {
                // Si conocemos el id pero no hay datos de capacidad/stock, no forzamos 0: asumimos que no limita hasta tener datos.
              }
            });
            if (maxBundles === null) maxBundles = 0;
            const disponible = maxBundles > 0;
            return { ...p, _stockEvaluado: { disponible, cantidad: maxBundles, faltantes } };
          });
        } catch (e) { console.warn('⚠️ Error evaluando stock promociones ABM', e); }
      }

      setPromociones(loaded);
      setTotalItems(total);
    } catch (error: any) {
      console.error('Error fetching promociones:', error);
      notify(`Error al cargar promociones: ${error.message}`, 'error');
      setPromociones([]);
      setTotalItems(0);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, filters]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    fetchPromociones();
  }, [fetchPromociones]);

  const handleFilterChange = (key: keyof PromocionFiltersState, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleFilterSubmit = () => {
    setCurrentPage(1);
    fetchPromociones();
  };

  const handleClearFilters = () => {
    setFilters(initialPromocionFilters);
    setCurrentPage(1);
  };

  const handleToggleActiva = async (promocion: PromocionDto) => {
    try {
      if (promocion.activa) {
        await PromocionService.deactivatePromocion(promocion.id);
      } else {
        await PromocionService.activatePromocion(promocion.id);
      }
      fetchPromociones();
    } catch (error: any) {
      notify(
        `Error al ${promocion.activa ? 'desactivar' : 'activar'} promoción: ${error.message}`,
        'error'
      );
    }
  };

  const handleCreateNew = () => {
    navigate('/employee/ABM/Promociones/AddOrUpdate');
  };

  const handleEdit = (id: string) => {
    navigate(`/employee/ABM/Promociones/AddOrUpdate/${id}`);
  };

  const handleViewDetail = (id: string) => {
    setSelectedPromocion(id);
  };

  const handleDelete = async (promocion: PromocionDto) => {
    try {
      await PromocionService.deletePromocion(promocion.id);
      notify(`Promoción "${promocion.denominacion}" eliminada exitosamente`, 'success');
      fetchPromociones();
    } catch (error: any) {
      notify(`Error al eliminar promoción: ${error.message}`, 'error');
    }
  };

  // Función para probar la conectividad del servidor
  const handleTestConexion = async () => {
    try {
      console.log('🔍 [Frontend] Probando conectividad del servidor...');

      // Probar endpoint de health check
      const baseUrl = 'http://localhost:3000';
      const healthUrl = `${baseUrl}/api/promocion/health`;

      console.log('🔗 [Frontend] URL de health check:', healthUrl);

      const response = await fetch(healthUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('❌ [Frontend] Respuesta del servidor:', text.substring(0, 200));

        if (text.includes('<!DOCTYPE html>')) {
          throw new Error('Servidor no encontrado. Verifica que esté corriendo en http://localhost:3000');
        } else {
          throw new Error(`Error HTTP ${response.status}: ${response.statusText}`);
        }
      }

      const data = await response.json();
      console.log('✅ [Frontend] Servidor funcionando:', data);

      const message = `✅ Servidor OK - ${data.module} | ${data.endpoints.length} endpoints disponibles`;
      notify(message, 'success');

    } catch (error: any) {
      console.error('❌ [Frontend] Error de conectividad:', error);

      if (error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
        notify('❌ No se puede conectar al servidor. ¿Está corriendo en http://localhost:3000?', 'error');
      } else if (error.message.includes('DOCTYPE')) {
        notify('❌ Servidor no encontrado. Verifica que esté corriendo.', 'error');
      } else {
        notify(`❌ Error de conectividad: ${error.message}`, 'error');
      }
    }
  };

  // Función para listar promociones disponibles
  const handleListarPromociones = async () => {
    try {
      console.log('🔍 [Frontend] Listando promociones disponibles...');

      // Usar el servicio PromocionService en lugar de fetch directo
      const queryParams: GetPromocionesQueryDto = {
        limit: 20,
        // Incluir sucursalId si está seleccionado en los filtros
        ...(filters.sucursalId && filters.sucursalId !== '' && {
          sucursalId: filters.sucursalId
        })
      };

      console.log('🔧 [Frontend] Parámetros de búsqueda:', queryParams);

      const response = await PromocionService.getPromociones(queryParams);

      console.log('✅ [Frontend] Promociones encontradas:', response);

      if (response && response.data && response.data.length > 0) {
        const promocionesInfo = response.data.map((p: any) =>
          `${p.id.substring(0, 8)}...: ${p.denominacion}`
        ).join('\n');
        notify(`Promociones encontradas:\n${promocionesInfo}`, 'info');
      } else {
        notify('No se encontraron promociones', 'warning');
      }
    } catch (error: any) {
      console.error('❌ [Frontend] Error al listar promociones:', error);
      console.error('❌ [Frontend] Detalles del error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      notify(`Error al listar promociones: ${error.message}`, 'error');
    }
  };

  // Función de diagnóstico para promociones como productos
  const handleDiagnosticarPromocionesProductos = async () => {
    try {
      console.log('🔍 [Frontend] Diagnosticando promociones como productos...');

      // Verificar estado del localStorage
      const stored = localStorage.getItem('sucursalActiva');
      console.log('🔧 [Frontend] localStorage sucursalActiva:', stored);

      let sucursalId = '';

      if (stored) {
        try {
          const sucursal = JSON.parse(stored);
          sucursalId = sucursal?.id || '';
          console.log('🔧 [Frontend] Sucursal parseada:', sucursal);
          console.log('🔧 [Frontend] Sucursal activa encontrada:', {
            id: sucursalId,
            nombre: sucursal?.nombre,
            activa: sucursal?.activa
          });
        } catch (error) {
          console.error('❌ [Frontend] Error parseando sucursal de localStorage:', error);
          notify('Error al parsear la sucursal del localStorage', 'error');
          return;
        }
      } else {
        console.warn('⚠️ [Frontend] No hay sucursal en localStorage');
        notify('No hay sucursal activa en localStorage. Por favor selecciona una sucursal.', 'warning');
        return;
      }

      if (!sucursalId) {
        notify('La sucursal no tiene ID válido. Por favor selecciona otra sucursal.', 'warning');
        return;
      }

      console.log('🔧 [Frontend] Probando endpoint /productos con sucursalId:', sucursalId);

      // Intentar obtener promociones como productos
      const promociones = await PromocionService.getPromocionesComoProductos(sucursalId);

      console.log('✅ [Frontend] Promociones como productos obtenidas:', promociones);
      console.log('✅ [Frontend] Número de promociones:', promociones?.length || 0);

      if (promociones && promociones.length > 0) {
        const info = promociones.map(p =>
          `${p.id.substring(0, 8)}...: ${p.denominacion} ($${p.precio})`
        ).join('\n');
        notify(`✅ Endpoint /productos funcionando correctamente:\n${info}`, 'success');
      } else {
        notify(`⚠️ El endpoint /productos responde correctamente pero no hay promociones para esta sucursal (ID: ${sucursalId})`, 'warning');
        console.warn('⚠️ [Frontend] No hay promociones para esta sucursal');
      }
    } catch (error: any) {
      console.error('❌ [Frontend] Error en diagnóstico:', error);
      console.error('❌ [Frontend] Detalles completos del error:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message,
        stack: error.stack,
        config: error.config
      });

      if (error.response?.status === 400) {
        notify(`Error 400: ${error.response.data?.message || 'Header X-Sucursal-Id requerido'}`, 'error');
      } else if (error.response?.status === 404) {
        notify(`Error 404: ${error.response.data?.message || 'Endpoint no encontrado'}`, 'error');
      } else {
        notify(`Error en diagnóstico: ${error.message}`, 'error');
      }
    }
  };

  // Función para verificar estado del sistema
  const handleVerificarEstadoSistema = () => {
    try {
      console.log('🔍 [Frontend] Verificando estado del sistema...');

      // Verificar localStorage
      const stored = localStorage.getItem('sucursalActiva');
      const userStored = localStorage.getItem('user');

      console.log('🔧 [Frontend] Estado del localStorage:', {
        sucursalActiva: stored ? JSON.parse(stored) : null,
        user: userStored ? JSON.parse(userStored).email : null
      });

      // Verificar configuración del API
      const backendUrl = import.meta.env.VITE_API_SERVER_URL;
      console.log('🔧 [Frontend] Configuración del backend:', {
        backendUrl,
        environment: import.meta.env.MODE
      });

      // Mostrar información al usuario
      const info = [
        `Backend URL: ${backendUrl || 'No configurado'}`,
        `Sucursal activa: ${stored ? JSON.parse(stored).nombre : 'Ninguna'}`,
        `Usuario: ${userStored ? JSON.parse(userStored).email : 'No autenticado'}`
      ].join('\n');

      notify(`Estado del sistema:\n${info}`, 'info');
    } catch (error) {
      console.error('❌ [Frontend] Error verificando estado del sistema:', error);
      notify('Error al verificar estado del sistema', 'error');
    }
  };

  // Función para calcular costos de una promoción
  const handleCalcularCostos = async (promocionId: string) => {
    if (costosCalculados[promocionId]) {
      // Si ya están calculados, solo alternar la expansión
      setExpandedCostos(prev => ({
        ...prev,
        [promocionId]: !prev[promocionId]
      }));
      return;
    }

    setLoadingCostos(prev => ({ ...prev, [promocionId]: true }));

    try {
      console.log(`🔍 [Frontend] Calculando costos para promoción: ${promocionId}`);

      // Usar URL directa para evitar problemas de configuración
      const baseUrl = 'http://localhost:3000';
      const costosUrl = `${baseUrl}/api/promocion/${promocionId}/costos`;

      console.log('🔗 [Frontend] URL de costos:', costosUrl);

      const response = await fetch(costosUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        const textResponse = await response.text();
        console.error('❌ [Frontend] Respuesta del servidor:', textResponse.substring(0, 500));

        if (response.status === 404) {
          throw new Error('Endpoint no encontrado. Verifica que el servidor esté corriendo.');
        } else {
          throw new Error(`Error HTTP ${response.status}: ${response.statusText}`);
        }
      }

      const costos = await response.json();
      console.log(`✅ [Frontend] Costos calculados:`, costos);

      setCostosCalculados(prev => ({
        ...prev,
        [promocionId]: costos
      }));

      setExpandedCostos(prev => ({
        ...prev,
        [promocionId]: true
      }));

      notify('Costos calculados exitosamente', 'success');

    } catch (error: any) {
      console.error('❌ [Frontend] Error al calcular costos:', error);
      console.error('❌ [Frontend] Detalles del error:', {
        message: error.message,
        stack: error.stack
      });

      if (error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
        notify('No se puede conectar al servidor. ¿Está corriendo en http://localhost:3000?', 'error');
      } else if (error.message.includes('Unexpected token')) {
        notify('El servidor devolvió una respuesta HTML en lugar de JSON. Verifica el endpoint.', 'error');
      } else {
        notify(`Error al calcular costos: ${error.message}`, 'error');
      }
    } finally {
      setLoadingCostos(prev => ({ ...prev, [promocionId]: false }));
    }
  };

  const isActiveNow = (promocion: PromocionDto) => {
    if (!promocion.activa) return false;

    try {
      const now = new Date();

      // Convertir fechas de manera segura
      const fechaDesde = new Date(promocion.fechaDesde + 'T00:00:00');
      const fechaHasta = new Date(promocion.fechaHasta + 'T23:59:59');

      // Verificar que las fechas son válidas
      if (isNaN(fechaDesde.getTime()) || isNaN(fechaHasta.getTime())) {
        return false;
      }

      return now >= fechaDesde && now <= fechaHasta;
    } catch (error) {
      console.warn('Error al validar fechas de promoción:', error);
      return false;
    }
  };

  const getStatusInfo = (promocion: PromocionDto) => {
    if (isActiveNow(promocion)) {
      return {
        text: 'Activa ahora',
        icon: faCheckCircle,
        color: 'text-green-400 bg-green-500/20',
        badge: true,
      };
    }
    if (promocion.activa) {
      return {
        text: 'Programada',
        icon: faClock,
        color: 'text-yellow-400 bg-yellow-500/20',
        badge: true,
      };
    }
    return {
      text: 'Inactiva',
      icon: faTimesCircle,
      color: 'text-red-400 bg-red-500/20',
      badge: true,
    };
  };

  const getSucursalInfo = (promocion: PromocionDto) => {
    if (!promocion.sucursal) {
      return { text: 'Global', icon: faGlobe, color: 'text-accent-cyan' };
    }
    return { text: promocion.sucursal.nombre, icon: faStore, color: 'text-accent-cyan' };
  };

  if (selectedPromocion) {
    return (
      <PromocionDetailImproved
        promocionId={selectedPromocion}
        onClose={() => setSelectedPromocion(null)}
        showActions={true}
      />
    );
  }

  if (isLoadingData) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-xl bg-dark-surface p-8">
        <MoonLoader color="#00D2FF" size={40} />
        <p className="mt-4 text-text-dark-secondary">Cargando promociones...</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 lg:p-12 font-body">
      <div className="mx-auto max-w-7xl">
        <ABMPageHeader
          title="Gestión de Promociones"
          subtitle="Gestiona las promociones y ofertas especiales"
          icon={faTags}
          backPath="/employee"
          addLink="/employee/ABM/Promociones/AddOrUpdate"
          addTitle="Nueva Promoción"
          totalLabel={`Mostrando ${promociones.length} de ${totalItems}`}
          searchValue={filters.denominacion || ''}
          onSearchChange={(v) => handleFilterChange('denominacion', v)}
          filtersContent={(
            <div className="space-y-3 w-full">
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs text-text-dark-secondary">Sucursal</label>
                  <select value={filters.sucursalId || ''} onChange={(e)=>handleFilterChange('sucursalId', e.target.value)} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan">
                    <option value="">Todas las sucursales</option>
                    {sucursales.map(s=> <option key={s.id} value={s.id}>{s.nombre}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-text-dark-secondary">Estado</label>
                  <select value={filters.activa || ''} onChange={(e)=>handleFilterChange('activa', e.target.value)} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan">
                    <option value="">Todas</option>
                    <option value="true">Activas</option>
                    <option value="false">Inactivas</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-text-dark-secondary">Tipo</label>
                  <select value={filters.tipoPromocion || ''} onChange={(e)=>handleFilterChange('tipoPromocion', e.target.value)} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan">
                    <option value="">Todos</option>
                    <option value="PRECIO_FIJO">Precio fijo</option>
                    <option value="DESCUENTO">Descuento</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-text-dark-secondary">Desde</label>
                    <input type="date" value={filters.fechaDesde || ''} onChange={(e)=>handleFilterChange('fechaDesde', e.target.value)} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-text-dark-secondary">Hasta</label>
                    <input type="date" value={filters.fechaHasta || ''} onChange={(e)=>handleFilterChange('fechaHasta', e.target.value)} className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button content={<FontAwesomeIcon icon={faFilter} />} callback={handleFilterSubmit} className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover p-2 rounded-full" title="Aplicar filtros" />
                <Button content={<FontAwesomeIcon icon={faRedo} />} callback={handleClearFilters} className="bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/80 p-2 rounded-full" title="Limpiar filtros" />
              </div>
            </div>
          )}
        />

        {/* Estadísticas rápidas */}
        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-green-500/20 bg-gradient-to-br from-green-500/10 to-green-500/5 p-4">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faCheckCircle} className="mr-3 text-2xl text-green-400" />
              <div>
                <p className="text-sm text-text-dark-secondary">Promociones Activas</p>
                <p className="text-xl font-bold text-green-400">
                  {promociones.filter((p) => isActiveNow(p)).length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-yellow-500/20 bg-gradient-to-br from-yellow-500/10 to-yellow-500/5 p-4">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faClock} className="mr-3 text-2xl text-yellow-400" />
              <div>
                <p className="text-sm text-text-dark-secondary">Programadas</p>
                <p className="text-xl font-bold text-yellow-400">
                  {promociones.filter((p) => p.activa && !isActiveNow(p)).length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-red-500/20 bg-gradient-to-br from-red-500/10 to-red-500/5 p-4">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faTimesCircle} className="mr-3 text-2xl text-red-400" />
              <div>
                <p className="text-sm text-text-dark-secondary">Inactivas</p>
                <p className="text-xl font-bold text-red-400">
                  {promociones.filter((p) => !p.activa).length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-accent-cyan/20 bg-gradient-to-br from-accent-cyan/10 to-accent-cyan/5 p-4">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faTags} className="mr-3 text-2xl text-accent-cyan" />
              <div>
                <p className="text-sm text-text-dark-secondary">Total</p>
                <p className="text-xl font-bold text-accent-cyan">{totalItems}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lista de promociones */}
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <MoonLoader color="#00D2FF" size={40} />
          </div>
        ) : promociones.length === 0 ? (
          <div className="rounded-xl bg-dark-surface p-12 text-center">
            <FontAwesomeIcon icon={faTags} className="mb-4 text-6xl text-text-dark-secondary/50" />
            <h3 className="mb-2 text-xl font-semibold text-text-dark-primary">
              No hay promociones
            </h3>
            <p className="mb-6 text-text-dark-secondary">
              No se encontraron promociones con los filtros aplicados.
            </p>
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faPlus} className="mr-2" />
                  Crear Primera Promoción
                </>
              }
              callback={handleCreateNew}
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
            />
          </div>
        ) : (
          <>
            {/* Botones de diagnóstico */}
            <div className="mb-6 flex justify-center gap-4">
              <Button
                type="button"
                content={
                  <>
                    <FontAwesomeIcon icon={faGlobe} className="mr-2" />
                    Probar Servidor
                  </>
                }
                callback={handleTestConexion}
                className="bg-blue-500 text-white hover:bg-blue-600 px-4 py-2 rounded-lg"
                title="Probar conexión con el servidor"
              />
              <Button
                type="button"
                content={
                  <>
                    <FontAwesomeIcon icon={faTags} className="mr-2" />
                    Listar Promociones
                  </>
                }
                callback={handleListarPromociones}
                className="bg-green-500 text-white hover:bg-green-600 px-4 py-2 rounded-lg"
                title="Listar promociones disponibles"
              />
              <Button
                type="button"
                content={
                  <>
                    <FontAwesomeIcon icon={faSearch} className="mr-2" />
                    Diagnosticar Productos
                  </>
                }
                callback={handleDiagnosticarPromocionesProductos}
                className="bg-blue-500 text-white hover:bg-blue-600 px-4 py-2 rounded-lg"
                title="Diagnosticar endpoint de promociones como productos"
              />
              <Button
                type="button"
                content={
                  <>
                    <FontAwesomeIcon icon={faStore} className="mr-2" />
                    Ver Estado Sistema
                  </>
                }
                callback={handleVerificarEstadoSistema}
                className="bg-purple-500 text-white hover:bg-purple-600 px-4 py-2 rounded-lg"
                title="Verificar estado del sistema y configuración"
              />
            </div>

            {/* Grid de promociones */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
              {promociones.map((promocion) => {
                const statusInfo = getStatusInfo(promocion);
                const stockInfo = (promocion as any)._stockEvaluado as { disponible: boolean; cantidad: number; faltantes: string[] } | undefined;
                const sucursalInfo = getSucursalInfo(promocion);

                return (
                  <div
                    key={promocion.id}
                    className="group rounded-xl bg-dark-surface p-6 shadow-card-dark transition-all hover:scale-[1.02] hover:shadow-xl"
                  >
                    {/* Header con estado */}
                    <div className="mb-4 flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-text-dark-primary transition-colors group-hover:text-accent-cyan">
                          {promocion.denominacion}
                        </h3>
                        <div className="mt-1 flex items-center">
                          <FontAwesomeIcon
                            icon={sucursalInfo.icon}
                            className={`mr-2 ${sucursalInfo.color}`}
                          />
                          <span className="text-sm text-text-dark-secondary">
                            {sucursalInfo.text}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.color}`}>
                          <FontAwesomeIcon icon={statusInfo.icon} className="mr-1" />
                          {statusInfo.text}
                        </span>
                        {stockInfo && (
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${stockInfo.disponible ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}
                            title={stockInfo.disponible ? `Capacidad estimada para producir combos: ${stockInfo.cantidad}` : `Faltantes: ${stockInfo.faltantes.slice(0,3).join(', ')}${stockInfo.faltantes.length>3?'…':''}`}
                          >
                            <FontAwesomeIcon icon={faBoxOpen} className="mr-1" />
                            {stockInfo.disponible ? `Con stock (${stockInfo.cantidad})` : 'Sin stock'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Imagen */}
                    {promocion.urlImagen && (
                      <div className="mb-4 overflow-hidden rounded-lg">
                        <img
                          src={promocion.urlImagen}
                          alt={promocion.denominacion}
                          className="h-32 w-full object-cover transition-transform group-hover:scale-105"
                        />
                      </div>
                    )}

                    {/* Información de precio */}
                    <div className="mb-4 rounded-lg bg-dark-primary/50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-text-dark-secondary">
                          Precio promocional:
                        </span>
                        <span className="text-lg font-bold text-accent-cyan">
                          {(() => {
                            if (promocion.tipoPromocion === 'PRECIO_FIJO') {
                              return formatearPrecio(promocion.precioPromocional || 0);
                            } else {
                              // Para descuento, calcular precio final basado en artículos
                              const precioOriginal =
                                promocion.articulos?.reduce(
                                  (sum, art: any) =>
                                    sum + Number(art.precioVenta || 0) * (art.cantidadEnPromocion || 1),
                                  0
                                ) || 0;
                              const descuento =
                                (precioOriginal * Number(promocion.precioPromocional || 0)) / 100;
                              return formatearPrecio(precioOriginal - descuento);
                            }
                          })()}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-text-dark-secondary">
                        {promocion.tipoPromocion === 'PRECIO_FIJO'
                          ? 'Tipo: Precio fijo'
                          : `Tipo: Descuento (${promocion.precioPromocional || 0}%)`}
                      </div>
                    </div>

                    {/* Fechas */}
                    <div className="mb-4 text-sm text-text-dark-secondary">
                      <div className="flex items-center">
                        <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                        <span>
                          {formatearSoloFecha(promocion.fechaDesde)} -{' '}
                          {formatearSoloFecha(promocion.fechaHasta)}
                        </span>
                      </div>
                    </div>

                    {/* Artículos */}
                    {promocion.detalles && promocion.detalles.length > 0 && (
                      <div className="mb-4">
                        <div className="mb-2 text-xs text-text-dark-secondary">
                          <FontAwesomeIcon icon={faUtensils} className="mr-1" />
                          {promocion.detalles.length} artículo
                          {promocion.detalles.length !== 1 ? 's' : ''}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {promocion.detalles.slice(0, 3).map((detalle, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center rounded-md bg-accent-cyan/10 px-2 py-1 text-xs text-accent-cyan"
                            >
                              {detalle.cantidad}x {detalle.articuloManufacturado?.denominacion}
                            </span>
                          ))}
                          {promocion.detalles.length > 3 && (
                            <span className="inline-flex items-center rounded-md bg-text-dark-secondary/10 px-2 py-1 text-xs text-text-dark-secondary">
                              +{promocion.detalles.length - 3} más
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Acciones */}
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        content={<FontAwesomeIcon icon={faEye} />}
                        callback={() => handleViewDetail(promocion.id)}
                        className="flex-1 min-w-0 bg-dark-primary text-accent-cyan hover:bg-dark-primary/80"
                        title="Ver detalle"
                      />
                      <Button
                        type="button"
                        content={<FontAwesomeIcon icon={faEdit} />}
                        callback={() => handleEdit(promocion.id)}
                        className="flex-1 min-w-0 bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
                        title="Editar"
                      />
                      <Button
                        type="button"
                        content={
                          loadingCostos[promocion.id] ? (
                            <MoonLoader size={14} color="#ffffff" />
                          ) : (
                            <FontAwesomeIcon icon={faCalculator} />
                          )
                        }
                        callback={() => handleCalcularCostos(promocion.id)}
                        className={`flex-1 min-w-0 ${
                          costosCalculados[promocion.id]
                            ? 'bg-purple-500 text-white hover:bg-purple-600'
                            : 'bg-blue-500 text-white hover:bg-blue-600'
                        }`}
                        title={promocion.activa ? 'Desactivar' : 'Activar'}
                      />
                      <ConfirmationModal
                        triggerButtonContent={<FontAwesomeIcon icon={faTrash} />}
                        triggerButtonClassName="flex-1 bg-red-500 text-white hover:bg-red-600 rounded-md py-2"
                        variant="warning"
                        contentText={`Eliminar promoción "${promocion.denominacion}"`}
                        aditionalInfo={<span>Esta acción es irreversible y se eliminará toda la información referida a esta promoción.</span>}
                        confirmationText="Eliminar definitivamente"
                        callback={() => handleDelete(promocion)}
                      />
                      <div className="flex gap-1 flex-1">
                        <Button
                          type="button"
                          content={
                            <FontAwesomeIcon icon={promocion.activa ? faToggleOn : faToggleOff} />
                          }
                          callback={() => handleToggleActiva(promocion)}
                          className={`flex-1 min-w-0 ${
                            promocion.activa
                              ? 'bg-yellow-500 text-dark-primary hover:bg-yellow-600'
                              : 'bg-green-500 text-white hover:bg-green-600'
                          }`}
                          title={promocion.activa ? 'Desactivar' : 'Activar'}
                        />
                        <Button
                          type="button"
                          content={<FontAwesomeIcon icon={faTrash} />}
                          callback={() => handleDelete(promocion)}
                          className="flex-1 min-w-0 bg-red-500 text-white hover:bg-red-600"
                          title="Eliminar"
                        />
                      </div>
                    </div>

                    {/* Sección de costos calculados */}
                    {costosCalculados[promocion.id] && (
                      <div className="mt-4 border-t border-dark-primary/30 pt-4">
                        <div
                          className="flex items-center justify-between cursor-pointer mb-2"
                          onClick={() => setExpandedCostos(prev => ({
                            ...prev,
                            [promocion.id]: !prev[promocion.id]
                          }))}
                        >
                          <h4 className="text-sm font-semibold text-accent-cyan flex items-center">
                            <FontAwesomeIcon icon={faCalculator} className="mr-2" />
                            Costos Calculados
                          </h4>
                          <FontAwesomeIcon
                            icon={expandedCostos[promocion.id] ? faChevronUp : faChevronDown}
                            className="text-accent-cyan"
                          />
                        </div>

                        {expandedCostos[promocion.id] && (
                          <div className="bg-dark-primary/20 rounded-lg p-3 space-y-2">
                            {/* Costo total */}
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-text-dark-secondary">Costo Total:</span>
                              <span className="font-bold text-green-400">
                                {formatearPrecio(costosCalculados[promocion.id].costoTotal)}
                              </span>
                            </div>

                            {/* Desglose por artículo */}
                            <div className="space-y-2">
                              <h5 className="text-xs text-text-dark-secondary font-medium">Desglose por artículo:</h5>
                              {costosCalculados[promocion.id]?.articulos?.map((articulo: any, index: number) => (
                                <div key={index} className="bg-dark-primary/30 rounded p-2">
                                  <div className="flex justify-between items-center text-xs mb-1">
                                    <span className="text-text-dark-primary font-medium">
                                      {articulo?.denominacion || 'Artículo sin nombre'} (x{articulo?.cantidadEnPromocion || 0})
                                    </span>
                                    <span className="text-green-400 font-semibold">
                                      {formatearPrecio(articulo?.costoTotalArticulo || 0)}
                                    </span>
                                  </div>

                                  {/* Desglose de insumos */}
                                  {articulo?.insumos && articulo.insumos.length > 0 && (
                                    <div className="ml-2 space-y-1">
                                      {articulo.insumos.map((insumo: any, insumoIndex: number) => (
                                        <div key={insumoIndex} className="flex justify-between items-center text-xs text-text-dark-secondary">
                                          <span>• {insumo?.denominacion || 'Insumo sin nombre'} (x{insumo?.cantidadRequerida || 0})</span>
                                          <span>{formatearPrecio(insumo?.costoTotalInsumo || 0)}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>

                            {/* Información adicional */}
                            <div className="text-xs text-text-dark-secondary mt-2 p-2 bg-dark-primary/10 rounded">
                              <strong>💡 Información:</strong> Los costos se calculan multiplicando la cantidad requerida de cada insumo por su precio unitario y la cantidad de artículos en la promoción.
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="mt-8">
                <PaginationControls
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  itemsPerPage={ITEMS_PER_PAGE_PROMOCIONES}
                  totalItems={totalItems}
                />
              </div>
            )}
          </>
        )}

        <ToastAlert />
      </div>
    </div>
  );
};

export default PromocionManagementImproved;
