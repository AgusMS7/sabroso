import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { SucursalService } from '../API/Requests/SucursalRequests/SucursalService';

// Interfaces
interface Sucursal {
  id: string;
  nombre: string;
  horarioApertura: string;
  horarioCierre: string;
  activa: boolean;
  empresa?: {
    id: string;
    nombre: string;
  } | null;
  domicilio?: {
    id?: string;
    calle?: string;
    numero?: string;
    localidad?: string;
    codigoPostal?: string;
  } | null;
}

interface SucursalContextType {
  // Estado
  sucursalActiva: Sucursal | null;
  sucursales: Sucursal[];
  isLoading: boolean;
  error: string | null;
  
  // Acciones
  setSucursalActiva: (sucursal: Sucursal) => void;
  loadSucursales: () => Promise<void>;
  clearSucursal: () => void;
  
  // Helpers
  isSucursalRequired: () => boolean;
  getSucursalHeader: () => { 'X-Sucursal-Id': string } | {};
}

// Constantes
const STORAGE_KEY = 'sucursalActiva';

// Context
const SucursalContext = createContext<SucursalContextType | undefined>(undefined);

// Provider Props
interface SucursalProviderProps {
  children: ReactNode;
}

// Provider Component
export const SucursalProvider: React.FC<SucursalProviderProps> = ({ children }) => {
  // Estado
  const [sucursalActiva, setSucursalActivaState] = useState<Sucursal | null>(null);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cargar sucursal desde localStorage al inicializar
  useEffect(() => {
    const loadStoredSucursal = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const sucursal = JSON.parse(stored) as Sucursal;
          // Validar que la sucursal almacenada tenga los campos mínimos
          if (sucursal.id && sucursal.nombre) {
            setSucursalActivaState(sucursal);
            console.log('✅ Sucursal cargada desde localStorage:', sucursal.nombre);
          } else {
            console.warn('⚠️ Sucursal almacenada inválida, limpiando...');
            localStorage.removeItem(STORAGE_KEY);
          }
        }
      } catch (error) {
        console.error('❌ Error cargando sucursal desde localStorage:', error);
        localStorage.removeItem(STORAGE_KEY);
      }
    };

    loadStoredSucursal();
  }, []);

  // Cargar lista de sucursales al inicializar
  useEffect(() => {
    loadSucursales();
  }, []);

  // Función para cargar sucursales desde API
  const loadSucursales = async () => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('🔄 Cargando sucursales desde API...');
      const response = await SucursalService.getSucursales();

      // El servicio devuelve PaginatedSucursalesResponse, extraer el array de data
      const sucursalesData = response.data || [];

      // Filtrar solo sucursales activas
      const sucursalesActivas = sucursalesData.filter((s: Sucursal) => s.activa);
      setSucursales(sucursalesActivas);

      console.log('✅ Sucursales cargadas:', sucursalesActivas.length);

      // Si hay sucursal activa almacenada, verificar que siga siendo válida
      if (sucursalActiva) {
        const sucursalValida = sucursalesActivas.find(s => s.id === sucursalActiva.id);
        if (!sucursalValida) {
          console.warn('⚠️ Sucursal activa ya no está disponible, limpiando...');
          clearSucursal();
        } else if (sucursalValida.nombre !== sucursalActiva.nombre) {
          // Actualizar datos si cambió la información de la sucursal
          console.log('🔄 Actualizando datos de sucursal activa...');
          setSucursalActiva(sucursalValida);
        }
      }

    } catch (error) {
      console.error('❌ Error cargando sucursales:', error);
      setError('Error al cargar las sucursales. Por favor, intenta nuevamente.');
    } finally {
      setIsLoading(false);
    }
  };

  // Función para establecer sucursal activa
  const setSucursalActiva = (sucursal: Sucursal) => {
    console.log('🏢 Estableciendo sucursal activa:', sucursal.nombre);
    
    // Validar sucursal
    if (!sucursal.id || !sucursal.nombre) {
      console.error('❌ Sucursal inválida:', sucursal);
      setError('Sucursal inválida');
      return;
    }
    
    // Verificar que esté en la lista de sucursales disponibles
    const sucursalValida = sucursales.find(s => s.id === sucursal.id);
    if (!sucursalValida) {
      console.error('❌ Sucursal no encontrada en lista disponible:', sucursal.id);
      setError('Sucursal no disponible');
      return;
    }
    
    // Establecer sucursal
    setSucursalActivaState(sucursalValida);
    
    // Guardar en localStorage
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sucursalValida));
      console.log('💾 Sucursal guardada en localStorage');
    } catch (error) {
      console.error('❌ Error guardando sucursal en localStorage:', error);
    }
    
    // Limpiar errores
    setError(null);
  };

  // Función para limpiar sucursal activa
  const clearSucursal = () => {
    console.log('🧹 Limpiando sucursal activa');
    setSucursalActivaState(null);
    localStorage.removeItem(STORAGE_KEY);
    setError(null);
  };

  // Helper: Verificar si se requiere sucursal para la operación actual
  const isSucursalRequired = (): boolean => {
    // Basado en la documentación del backend, la mayoría de endpoints requieren sucursal
    return true;
  };

  // Helper: Obtener header para requests API
  const getSucursalHeader = (): { 'X-Sucursal-Id': string } | {} => {
    if (sucursalActiva?.id) {
      return { 'X-Sucursal-Id': sucursalActiva.id };
    }
    return {};
  };

  // Context value
  const contextValue: SucursalContextType = {
    // Estado
    sucursalActiva,
    sucursales,
    isLoading,
    error,
    
    // Acciones
    setSucursalActiva,
    loadSucursales,
    clearSucursal,
    
    // Helpers
    isSucursalRequired,
    getSucursalHeader,
  };

  return (
    <SucursalContext.Provider value={contextValue}>
      {children}
    </SucursalContext.Provider>
  );
};

// Hook personalizado
export const useSucursal = (): SucursalContextType => {
  const context = useContext(SucursalContext);
  if (context === undefined) {
    throw new Error('useSucursal debe ser usado dentro de un SucursalProvider');
  }
  return context;
};

// Hook para requerir sucursal (para componentes que la necesitan obligatoriamente)
export const useSucursalRequired = (): SucursalContextType & { sucursalActiva: Sucursal } => {
  const sucursalContext = useSucursal();
  
  if (!sucursalContext.sucursalActiva) {
    throw new Error('Este componente requiere una sucursal activa');
  }
  
  return {
    ...sucursalContext,
    sucursalActiva: sucursalContext.sucursalActiva,
  };
};

// Exportar tipos para uso en otros componentes
export type { Sucursal, SucursalContextType };
