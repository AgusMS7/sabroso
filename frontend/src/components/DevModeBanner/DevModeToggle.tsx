import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faToggleOn,
  faToggleOff,
  faTools,
  faShield,
  faInfoCircle
} from '@fortawesome/free-solid-svg-icons';
import { useDevelopmentContext } from '../Auth0/Auth0ProviderWithNavigate';
import { useDevMode } from '../../context/DevModeProvider';

export const DevModeToggle: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { isDevModeActive, toggleDevMode, isDevEnvironment } = useDevMode();
  const devContext = useDevelopmentContext();

  // Solo mostrar en desarrollo
  if (!isDevEnvironment) {
    return null;
  }

  const handleToggleDevMode = () => {
    toggleDevMode();

    if (isDevModeActive) {
      // Si se está desactivando, recargar para usar Auth0 real
      setTimeout(() => {
        window.location.reload();
      }, 100);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {/* Botón flotante */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`
          flex items-center gap-2 px-4 py-2 rounded-full shadow-lg transition-all duration-300
          ${isDevModeActive
            ? 'bg-yellow-500 hover:bg-yellow-600 text-white'
            : 'bg-green-500 hover:bg-green-600 text-white'
          }
        `}
        title={isDevModeActive ? 'Modo Desarrollo Activo' : 'Modo Producción'}
      >
        <FontAwesomeIcon
          icon={isDevModeActive ? faTools : faShield}
          className="w-4 h-4"
        />
        {isDevModeActive ? 'DEV' : 'PROD'}
      </button>

      {/* Panel expandido */}
      {isExpanded && (
        <div className="absolute bottom-16 right-0 w-80 bg-dark-surface rounded-lg shadow-xl border border-border-dark-subtle p-4 mb-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-text-dark-primary flex items-center gap-2">
              <FontAwesomeIcon icon={faInfoCircle} className="text-accent-cyan" />
              Control de Entorno
            </h3>
            <button
              onClick={() => setIsExpanded(false)}
              className="text-text-dark-secondary hover:text-text-dark-primary"
            >
              ✕
            </button>
          </div>

          <div className="space-y-4">
            {/* Toggle principal */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-medium text-text-dark-primary">Modo Desarrollo</span>
                <p className="text-xs text-text-dark-secondary">
                  Usar usuarios mock y datos de prueba
                </p>
              </div>
              <button
                onClick={handleToggleDevMode}
                className={`
                  transition-colors duration-200
                  ${isDevModeActive ? 'text-yellow-400' : 'text-gray-400'}
                `}
              >
                <FontAwesomeIcon
                  icon={isDevModeActive ? faToggleOn : faToggleOff}
                  className="w-8 h-8"
                />
              </button>
            </div>

            {/* Estado actual */}
            <div className="border-t border-border-dark-subtle pt-3">
              <div className="text-xs text-text-dark-secondary mb-2">Estado Actual:</div>
              <div className={`
                px-3 py-2 rounded-lg text-xs font-medium
                ${isDevModeActive
                  ? 'bg-yellow-500/20 text-yellow-300'
                  : 'bg-green-500/20 text-green-300'
                }
              `}>
                {isDevModeActive ? (
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <FontAwesomeIcon icon={faTools} />
                      <span>Modo Desarrollo</span>
                    </div>
                    <div>• Usuarios mock disponibles</div>
                    <div>• Auth0 simulado</div>
                    <div>• Datos de prueba</div>
                    {devContext?.mockUser && (
                      <div className="mt-2 pt-2 border-t border-yellow-400/30">
                        Usuario: <strong>{devContext.mockUser.name}</strong> ({devContext.mockUser.role})
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <FontAwesomeIcon icon={faShield} />
                      <span>Modo Producción</span>
                    </div>
                    <div>• Auth0 real</div>
                    <div>• Usuarios reales</div>
                    <div>• Datos de producción</div>
                  </div>
                )}
              </div>
            </div>

            {/* Advertencia de recarga */}
            {isDevModeActive && (
              <div className="bg-orange-500/20 text-orange-300 p-2 rounded text-xs">
                ⚠️ Al desactivar el modo desarrollo, la página se recargará para usar Auth0 real.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
