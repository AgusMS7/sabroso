import React, { useState, useEffect } from 'react';
import { useDevMode } from '../../context/DevModeProvider';

export const DevModeHint: React.FC = () => {
  const { isDevModeActive, isDevEnvironment } = useDevMode();
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    // Solo mostrar en desarrollo cuando el modo dev NO está activo
    if (isDevEnvironment && !isDevModeActive) {
      // Mostrar pista después de 3 segundos
      const timer = setTimeout(() => {
        setShowHint(true);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isDevEnvironment, isDevModeActive]);

  // Ocultar después de 10 segundos
  useEffect(() => {
    if (showHint) {
      const timer = setTimeout(() => {
        setShowHint(false);
      }, 10000);

      return () => clearTimeout(timer);
    }
  }, [showHint]);

  // No mostrar si no es desarrollo o si ya está activo el modo dev
  if (!isDevEnvironment || isDevModeActive || !showHint) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 z-30">
      <div className="bg-gray-800/90 text-gray-300 px-3 py-2 rounded-lg shadow-lg max-w-xs text-xs border border-gray-600">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
          <span className="font-medium">Modo Desarrollador</span>
        </div>
        <div className="text-gray-400">
          <kbd className="bg-gray-700 px-1 rounded text-xs">Ctrl</kbd> + 
          <kbd className="bg-gray-700 px-1 rounded text-xs mx-1">Shift</kbd> + 
          <span className="font-mono">D E V</span>
        </div>
        <button
          onClick={() => setShowHint(false)}
          className="absolute -top-1 -right-1 w-5 h-5 bg-gray-700 hover:bg-gray-600 rounded-full text-gray-400 hover:text-white text-xs flex items-center justify-center"
        >
          ×
        </button>
      </div>
    </div>
  );
};
