/**
 * Hook personalizado para manejar el monitoreo automático de stock
 * Se debe usar en componentes principales de la aplicación
 */

import { useEffect, useRef } from 'react';
import { StockNotificationService } from '../Services/StockNotificationService';
import { useAuth0 } from '@auth0/auth0-react';

interface UseStockMonitoringOptions {
  enabled?: boolean;
  employeeOnly?: boolean; // Solo monitorear para empleados
  intervalMinutes?: number;
}

export const useStockMonitoring = (options: UseStockMonitoringOptions = {}) => {
  const { isAuthenticated, user } = useAuth0();
  const stockServiceRef = useRef<StockNotificationService | null>(null);
  const { 
    enabled = true, 
    employeeOnly = true, 
    intervalMinutes = 5 
  } = options;

  useEffect(() => {
    // Solo inicializar si está habilitado y el usuario cumple los requisitos
    if (!enabled || !isAuthenticated) {
      return;
    }

    // Si es solo para empleados, verificar rol
    if (employeeOnly) {
      const userRoles = user?.['https://el-buen-sabor.com/roles'] || [];
      const isEmployee = Array.isArray(userRoles) && 
        userRoles.some(role => ['administrador', 'cajero', 'cocinero'].includes(role));
      
      if (!isEmployee) {
        console.log('🔍 Monitoreo de stock: Usuario no es empleado, saltando inicialización');
        return;
      }
    }

    console.log('🚀 Inicializando monitoreo automático de stock...');

    // Crear instancia del servicio de notificaciones
    stockServiceRef.current = StockNotificationService.getInstance({
      checkInterval: intervalMinutes * 60 * 1000 // Convertir a ms
    });

    // Iniciar monitoreo
    stockServiceRef.current.startMonitoring();

    // Cleanup al desmontar
    return () => {
      if (stockServiceRef.current) {
        console.log('🛑 Deteniendo monitoreo de stock...');
        stockServiceRef.current.stopMonitoring();
        stockServiceRef.current = null;
      }
    };
  }, [isAuthenticated, user, enabled, employeeOnly, intervalMinutes]);

  // Funciones para interactuar con el servicio
  const checkStock = async () => {
    if (stockServiceRef.current) {
      return await stockServiceRef.current.checkStockLevels();
    }
    return [];
  };

  const getStockSummary = async () => {
    if (stockServiceRef.current) {
      return await stockServiceRef.current.getStockSummary();
    }
    return {
      total: 0,
      normal: 0,
      warning: 0,
      critical: 0,
      emergency: 0,
      alerts: []
    };
  };

  const resetAlerts = () => {
    if (stockServiceRef.current) {
      stockServiceRef.current.resetAlerts();
    }
  };

  const stopMonitoring = () => {
    if (stockServiceRef.current) {
      stockServiceRef.current.stopMonitoring();
    }
  };

  const startMonitoring = () => {
    if (stockServiceRef.current) {
      stockServiceRef.current.startMonitoring();
    }
  };

  return {
    checkStock,
    getStockSummary,
    resetAlerts,
    stopMonitoring,
    startMonitoring,
    isMonitoring: stockServiceRef.current !== null
  };
}; 