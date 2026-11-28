import React, { useState, useEffect } from 'react';
import { HealthService } from '../../API/Services/HealthService';

export const ConnectivityStatus: React.FC = () => {
  const [status, setStatus] = useState<{
    backend: boolean;
    api: boolean;
    healthy: boolean;
    loading: boolean;
    error?: string;
  }>({
    backend: false,
    api: false,
    healthy: false,
    loading: true
  });

  const checkConnectivity = async () => {
    setStatus(prev => ({ ...prev, loading: true }));
    
    try {
      const result = await HealthService.checkFullConnectivity();
      setStatus({
        backend: result.backend,
        api: result.api,
        healthy: result.healthy,
        loading: false,
        error: result.error
      });
    } catch (error) {
      setStatus({
        backend: false,
        api: false,
        healthy: false,
        loading: false,
        error: (error as Error).message
      });
    }
  };

  useEffect(() => {
    checkConnectivity();
  }, []);

  if (!import.meta.env.DEV) {
    return null; // Solo mostrar en desarrollo
  }

  return (
    <div className="fixed bottom-4 left-4 bg-white border rounded-lg shadow-lg p-3 z-50 max-w-xs">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-bold text-sm text-gray-700">🔌 Conectividad</h4>
        <button
          onClick={checkConnectivity}
          className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded"
          disabled={status.loading}
        >
          {status.loading ? '⏳' : '🔄'}
        </button>
      </div>
      
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between">
          <span>Backend:</span>
          <span className={status.backend ? 'text-green-600' : 'text-red-600'}>
            {status.backend ? '✅' : '❌'}
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <span>API:</span>
          <span className={status.api ? 'text-green-600' : 'text-red-600'}>
            {status.api ? '✅' : '❌'}
          </span>
        </div>
        
        <div className="flex items-center justify-between font-medium">
          <span>Estado:</span>
          <span className={status.healthy ? 'text-green-600' : 'text-red-600'}>
            {status.healthy ? '✅ OK' : '❌ Error'}
          </span>
        </div>
        
        {status.error && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-xs">
            {status.error}
          </div>
        )}
      </div>
    </div>
  );
};
