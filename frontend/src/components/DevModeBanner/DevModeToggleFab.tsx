import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faTools, 
  faShield, 
  faEye,
  faEyeSlash,
  faSpinner
} from '@fortawesome/free-solid-svg-icons';
import { useDevMode } from '../../context/DevModeProvider';
import { useDevelopmentContext } from '../Auth0/Auth0ProviderWithNavigate';
import { TEST_USERS } from '../Auth0/TestUserSelector';

export const DevModeToggleFab: React.FC = () => {
  const { isDevModeActive, toggleDevMode, isDevEnvironment } = useDevMode();
  const devContext = useDevelopmentContext();
  const [isToggling, setIsToggling] = useState(false);

  // Solo mostrar en entorno de desarrollo
  if (!isDevEnvironment) {
    return null;
  }

  const handleToggle = async () => {
    setIsToggling(true);

    // Pequeña animación
    setTimeout(() => {
      toggleDevMode();
      setIsToggling(false);
    }, 200);
  };

  return (
    <div className="fixed bottom-6 left-6 z-50">
      <button
        onClick={handleToggle}
        disabled={isToggling}
        className={`
          group relative flex items-center justify-center
          w-14 h-14 rounded-full shadow-lg
          transition-all duration-300 ease-in-out
          hover:scale-110 hover:shadow-xl
          ${isDevModeActive 
            ? 'bg-yellow-500 hover:bg-yellow-600' 
            : 'bg-gray-600 hover:bg-gray-700'
          }
          ${isToggling ? 'animate-pulse' : ''}
        `}
        title={isDevModeActive ? 'Desactivar Modo Desarrollador' : 'Activar Modo Desarrollador'}
      >
        {/* Icono principal */}
        <FontAwesomeIcon 
          icon={isToggling ? faSpinner : (isDevModeActive ? faTools : faShield)} 
          className={`
            w-6 h-6 text-white transition-transform duration-300
            ${isToggling ? 'animate-spin' : 'group-hover:scale-110'}
          `}
        />

        {/* Indicador de estado */}
        <div className={`
          absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white
          ${isDevModeActive ? 'bg-green-500' : 'bg-red-500'}
        `}>
          <FontAwesomeIcon 
            icon={isDevModeActive ? faEye : faEyeSlash} 
            className="w-2 h-2 text-white absolute top-0.5 left-0.5"
          />
        </div>

        {/* Tooltip expandido */}
        <div className="
          absolute left-16 top-1/2 transform -translate-y-1/2
          bg-gray-900 text-white text-sm px-3 py-2 rounded-lg
          opacity-0 pointer-events-none group-hover:opacity-100
          transition-opacity duration-200 whitespace-nowrap
          border border-gray-700 shadow-xl
        ">
          <div className="font-medium">
            {isDevModeActive ? '🔧 Modo Desarrollador' : '👁️ Vista Normal'}
          </div>
          <div className="text-xs text-gray-300 mt-1">
            Click para {isDevModeActive ? 'ocultar' : 'mostrar'} herramientas
          </div>
          
          {/* Flecha del tooltip */}
          <div className="
            absolute right-full top-1/2 transform -translate-y-1/2
            border-4 border-transparent border-r-gray-900
          "></div>
        </div>
      </button>

      {/* Indicador de combinación de teclas (solo cuando está inactivo) */}
      {!isDevModeActive && (
        <div className="
          absolute -top-12 left-1/2 transform -translate-x-1/2
          bg-gray-800 text-gray-300 text-xs px-2 py-1 rounded
          opacity-70 pointer-events-none
        ">
          Ctrl+Shift+DEV
        </div>
      )}
    </div>
  );
};
