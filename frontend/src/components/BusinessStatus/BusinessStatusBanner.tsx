/**
 * Componente que muestra el estado actual del negocio
 * Indica si está abierto, cerrado y próximo horario de apertura
 */

import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faClock, 
  faCheckCircle, 
  faTimesCircle, 
  faInfoCircle,
  faStore 
} from '@fortawesome/free-solid-svg-icons';
import { BusinessHoursValidator } from '../../Utils/BusinessHours/BusinessHoursValidator';

interface BusinessStatusBannerProps {
  className?: string;
  showDetails?: boolean;
  autoUpdate?: boolean;
  updateInterval?: number; // en segundos
}

export const BusinessStatusBanner: React.FC<BusinessStatusBannerProps> = ({
  className = '',
  showDetails = false,
  autoUpdate = true,
  updateInterval = 60 // 1 minuto por defecto
}) => {
  const [businessStatus, setBusinessStatus] = useState(() => 
    BusinessHoursValidator.getDetailedStatus()
  );

  useEffect(() => {
    if (!autoUpdate) return;

    const interval = setInterval(() => {
      const newStatus = BusinessHoursValidator.getDetailedStatus();
      setBusinessStatus(newStatus);
    }, updateInterval * 1000);

    return () => clearInterval(interval);
  }, [autoUpdate, updateInterval]);

  const getStatusColor = () => {
    if (businessStatus.isOpen) {
      return 'bg-green-600 text-white border-green-500';
    } else {
      return 'bg-red-600 text-white border-red-500';
    }
  };

  const getStatusIcon = () => {
    if (businessStatus.isOpen) {
      return faCheckCircle;
    } else {
      return faTimesCircle;
    }
  };

  const formatSchedule = (schedule: string[]) => {
    return schedule.join(' • ');
  };

  return (
    <div className={`rounded-lg border-2 p-4 shadow-md ${getStatusColor()} ${className}`}>
      <div className="flex items-center justify-between">
        {/* Estado principal */}
        <div className="flex items-center space-x-3">
          <FontAwesomeIcon 
            icon={faStore} 
            className="text-2xl" 
          />
          <div>
            <div className="flex items-center space-x-2">
              <FontAwesomeIcon 
                icon={getStatusIcon()} 
                className="text-lg" 
              />
              <span className="font-semibold text-lg">
                {businessStatus.isOpen ? 'ABIERTO' : 'CERRADO'}
              </span>
            </div>
            {businessStatus.currentPeriod && (
              <p className="text-sm opacity-90">
                {businessStatus.currentPeriod}
              </p>
            )}
          </div>
        </div>

        {/* Información adicional */}
        <div className="text-right">
          <div className="flex items-center space-x-2">
            <FontAwesomeIcon icon={faClock} className="text-lg" />
            <span className="text-sm">
              {new Date().toLocaleTimeString('es-AR', {
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>
          {!businessStatus.isOpen && businessStatus.nextOpenTime && (
            <p className="text-xs mt-1 opacity-90">
              Próxima apertura: {businessStatus.nextOpenTime}
            </p>
          )}
        </div>
      </div>

      {/* Detalles expandidos */}
      {showDetails && (
        <div className="mt-4 pt-4 border-t border-white/20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Horarios */}
            <div>
              <h4 className="font-semibold mb-2 flex items-center space-x-2">
                <FontAwesomeIcon icon={faInfoCircle} />
                <span>Horarios de Atención</span>
              </h4>
              <div className="text-sm space-y-1">
                {businessStatus.schedule.map((schedule, index) => (
                  <p key={index} className="opacity-90">
                    {schedule}
                  </p>
                ))}
              </div>
            </div>

            {/* Estado actual */}
            <div>
              <h4 className="font-semibold mb-2">Estado Actual</h4>
              <p className="text-sm opacity-90">
                {businessStatus.message}
              </p>
              {!businessStatus.isOpen && (
                <div className="mt-2 p-2 bg-white/10 rounded text-xs">
                  <p>
                    <strong>Próxima apertura:</strong><br />
                    {businessStatus.nextOpenTime || 'Consultar horarios'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Componente compacto para usar en headers
export const BusinessStatusCompact: React.FC<{ className?: string }> = ({ 
  className = '' 
}) => {
  const [isOpen, setIsOpen] = useState(() => 
    BusinessHoursValidator.isBusinessOpen().isOpen
  );

  useEffect(() => {
    const interval = setInterval(() => {
      const status = BusinessHoursValidator.isBusinessOpen();
      setIsOpen(status.isOpen);
    }, 30000); // Actualizar cada 30 segundos

    return () => clearInterval(interval);
  }, []);

  return (
    <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
      isOpen 
        ? 'bg-green-100 text-green-800 border border-green-300' 
        : 'bg-red-100 text-red-800 border border-red-300'
    } ${className}`}>
      <FontAwesomeIcon 
        icon={isOpen ? faCheckCircle : faTimesCircle} 
        className="text-xs" 
      />
      <span className="font-medium">
        {isOpen ? 'Abierto' : 'Cerrado'}
      </span>
    </div>
  );
};

// Hook para usar el estado del negocio
export const useBusinessStatus = (autoUpdate = true) => {
  const [status, setStatus] = useState(() => 
    BusinessHoursValidator.getDetailedStatus()
  );

  useEffect(() => {
    if (!autoUpdate) return;

    const interval = setInterval(() => {
      const newStatus = BusinessHoursValidator.getDetailedStatus();
      setStatus(newStatus);
    }, 60000); // Actualizar cada minuto

    return () => clearInterval(interval);
  }, [autoUpdate]);

  const checkStatus = () => {
    const newStatus = BusinessHoursValidator.getDetailedStatus();
    setStatus(newStatus);
    return newStatus;
  };

  return {
    ...status,
    checkStatus
  };
}; 