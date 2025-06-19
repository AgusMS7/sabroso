import { useState, useEffect, useCallback } from 'react';
import { 
  PromocionDto, 
  CreatePromocionDto, 
  UpdatePromocionDto, 
  GetPromocionesQueryDto,
  PromocionVigenteDto,
  PromocionActivaDto
} from '../Interfaces/ABM/Promocion';
import PromocionService from '../API/Requests/PromocionRequests/PromocionService';
import { notify } from '../components/Toast/ToastAlert';

interface UsePromocionesOptions {
  autoFetch?: boolean;
  filters?: GetPromocionesQueryDto;
}

interface UsePromocionesResult {
  // Estado
  promociones: PromocionDto[];
  isLoading: boolean;
  error: string | null;
  
  // Operaciones CRUD
  fetchPromociones: (filters?: GetPromocionesQueryDto) => Promise<void>;
  fetchPromocionesActivas: (filters?: Omit<GetPromocionesQueryDto, 'activa'>) => Promise<PromocionVigenteDto[]>;
  fetchPromocionesVigentes: (filters?: Omit<GetPromocionesQueryDto, 'vigentes'>) => Promise<PromocionActivaDto[]>;
  createPromocion: (data: CreatePromocionDto, imagen?: File) => Promise<PromocionDto | null>;
  updatePromocion: (id: string, data: UpdatePromocionDto, imagen?: File) => Promise<PromocionDto | null>;
  deletePromocion: (id: string) => Promise<boolean>;
  activarPromocion: (id: string) => Promise<boolean>;
  desactivarPromocion: (id: string) => Promise<boolean>;
  
  // Utilidades
  getPromocionById: (id: string) => PromocionDto | null;
  isVigente: (promocion: PromocionDto) => boolean;
  calcularAhorro: (promocion: PromocionDto) => number | null;
  refresh: () => Promise<void>;
}

export const usePromociones = (options: UsePromocionesOptions = {}): UsePromocionesResult => {
  const { autoFetch = true, filters } = options;
  
  const [promociones, setPromociones] = useState<PromocionDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch promociones
  const fetchPromociones = useCallback(async (customFilters?: GetPromocionesQueryDto) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await PromocionService.getPromociones(customFilters || filters);
      setPromociones(response.data);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Error al cargar promociones';
      setError(errorMessage);
      console.error('Error fetching promociones:', err);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  // Fetch promociones activas
  const fetchPromocionesActivas = useCallback(async (customFilters?: Omit<GetPromocionesQueryDto, 'activa'>): Promise<PromocionVigenteDto[]> => {
    try {
      return await PromocionService.getPromocionesActivas(customFilters);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Error al cargar promociones activas';
      notify(errorMessage, 'error');
      console.error('Error fetching promociones activas:', err);
      return [];
    }
  }, []);

  // Fetch promociones vigentes
  const fetchPromocionesVigentes = useCallback(async (customFilters?: Omit<GetPromocionesQueryDto, 'vigentes'>): Promise<PromocionActivaDto[]> => {
    try {
      return await PromocionService.getPromocionesVigentes(customFilters);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Error al cargar promociones vigentes';
      notify(errorMessage, 'error');
      console.error('Error fetching promociones vigentes:', err);
      return [];
    }
  }, []);

  // Crear promoción
  const createPromocion = useCallback(async (data: CreatePromocionDto, imagen?: File): Promise<PromocionDto | null> => {
    try {
      let result: PromocionDto;
      
      if (imagen) {
        result = await PromocionService.createPromocionWithImage(data, imagen);
      } else {
        result = await PromocionService.createPromocion(data);
      }
      
      // Actualizar lista local
      setPromociones(prev => [result, ...prev]);
      return result;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Error al crear promoción';
      notify(errorMessage, 'error');
      console.error('Error creating promocion:', err);
      return null;
    }
  }, []);

  // Actualizar promoción
  const updatePromocion = useCallback(async (id: string, data: UpdatePromocionDto, imagen?: File): Promise<PromocionDto | null> => {
    try {
      let result: PromocionDto;
      
      if (imagen) {
        result = await PromocionService.updatePromocionWithImage(id, data, imagen);
      } else {
        result = await PromocionService.updatePromocion(id, data);
      }
      
      // Actualizar lista local
      setPromociones(prev => prev.map(p => p.id === id ? result : p));
      return result;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Error al actualizar promoción';
      notify(errorMessage, 'error');
      console.error('Error updating promocion:', err);
      return null;
    }
  }, []);

  // Eliminar promoción
  const deletePromocion = useCallback(async (id: string): Promise<boolean> => {
    try {
      await PromocionService.deletePromocion(id);
      
      // Remover de lista local
      setPromociones(prev => prev.filter(p => p.id !== id));
      return true;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Error al eliminar promoción';
      notify(errorMessage, 'error');
      console.error('Error deleting promocion:', err);
      return false;
    }
  }, []);

  // Activar promoción
  const activarPromocion = useCallback(async (id: string): Promise<boolean> => {
    try {
      const result = await PromocionService.activatePromocion(id);
      
      // Actualizar lista local
      setPromociones(prev => prev.map(p => p.id === id ? { ...p, activa: true } : p));
      return true;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Error al activar promoción';
      notify(errorMessage, 'error');
      console.error('Error activating promocion:', err);
      return false;
    }
  }, []);

  // Desactivar promoción
  const desactivarPromocion = useCallback(async (id: string): Promise<boolean> => {
    try {
      const result = await PromocionService.deactivatePromocion(id);
      
      // Actualizar lista local
      setPromociones(prev => prev.map(p => p.id === id ? { ...p, activa: false } : p));
      return true;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Error al desactivar promoción';
      notify(errorMessage, 'error');
      console.error('Error deactivating promocion:', err);
      return false;
    }
  }, []);

  // Obtener promoción por ID
  const getPromocionById = useCallback((id: string): PromocionDto | null => {
    return promociones.find(p => p.id === id) || null;
  }, [promociones]);

  // Verificar si una promoción está vigente
  const isVigente = useCallback((promocion: PromocionDto): boolean => {
    const now = new Date();
    const fechaDesde = new Date(promocion.fechaDesde);
    const fechaHasta = new Date(promocion.fechaHasta);
    
    // Verificar rango de fechas
    const fechaActual = new Date();
    fechaActual.setHours(0, 0, 0, 0);
    fechaDesde.setHours(0, 0, 0, 0);
    fechaHasta.setHours(23, 59, 59, 999);
    
    const enRangoFecha = fechaActual >= fechaDesde && fechaActual <= fechaHasta;
    
    // Verificar rango de horas
    const horaActual = now.getHours() * 60 + now.getMinutes();
    const [horasDesde, minutosDesde] = promocion.horaDesde.split(':').map(Number);
    const [horasHasta, minutosHasta] = promocion.horaHasta.split(':').map(Number);
    const minutosDesdeTotal = horasDesde * 60 + minutosDesde;
    const minutosHastaTotal = horasHasta * 60 + minutosHasta;
    
    const enRangoHora = horaActual >= minutosDesdeTotal && horaActual <= minutosHastaTotal;
    
    return promocion.activa && enRangoFecha && enRangoHora;
  }, []);

  // Calcular ahorro de una promoción
  const calcularAhorro = useCallback((promocion: PromocionDto): number | null => {
    if (!promocion.precioPromocional || !promocion.articulos?.length) return null;
    
    const precioOriginal = promocion.articulos.reduce((sum, art) => sum + art.precioVenta, 0);
    const ahorro = precioOriginal - promocion.precioPromocional;
    
    return ahorro > 0 ? ahorro : null;
  }, []);

  // Refrescar datos
  const refresh = useCallback(async () => {
    await fetchPromociones();
  }, [fetchPromociones]);

  // Auto-fetch en mount
  useEffect(() => {
    if (autoFetch) {
      fetchPromociones();
    }
  }, [autoFetch, fetchPromociones]);

  return {
    // Estado
    promociones,
    isLoading,
    error,
    
    // Operaciones CRUD
    fetchPromociones,
    fetchPromocionesActivas,
    fetchPromocionesVigentes,
    createPromocion,
    updatePromocion,
    deletePromocion,
    activarPromocion,
    desactivarPromocion,
    
    // Utilidades
    getPromocionById,
    isVigente,
    calcularAhorro,
    refresh
  };
};

export default usePromociones; 