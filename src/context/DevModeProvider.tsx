import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface DevModeContextType {
  isDevModeActive: boolean;
  isDevEnvironment: boolean;
  toggleDevMode: () => void;
}

const DevModeContext = createContext<DevModeContextType | undefined>(undefined);

interface Props {
  children: ReactNode;
}

export const DevModeProvider: React.FC<Props> = ({ children }) => {
  const [isDevModeActive, setIsDevModeActive] = useState(false);
  const isDevEnvironment = import.meta.env.DEV;

  // Inicializar desde localStorage
  useEffect(() => {
    const savedDevMode = localStorage.getItem('sabroso_dev_mode_active');
    if (savedDevMode === 'true') {
      setIsDevModeActive(true);
    }
  }, []);

  // Guardar en localStorage cuando cambie
  useEffect(() => {
    localStorage.setItem('sabroso_dev_mode_active', isDevModeActive.toString());
    // Disparar evento para notificar a otros componentes
    window.dispatchEvent(new CustomEvent('devModeChanged', { 
      detail: { isActive: isDevModeActive } 
    }));
  }, [isDevModeActive]);

  // Escuchar combinación de teclas secreta
  useEffect(() => {
    if (!isDevEnvironment) return;

    let keySequence: string[] = [];
    const targetSequence = ['Control', 'Shift', 'd', 'e', 'v'];
    let sequenceTimeout: NodeJS.Timeout;

    const handleKeyPress = (event: KeyboardEvent) => {
      // Agregar tecla a la secuencia
      if (event.ctrlKey && event.shiftKey) {
        keySequence.push(event.key.toLowerCase());
      } else if (['Control', 'Shift'].includes(event.key)) {
        keySequence.push(event.key);
      }

      // Limpiar secuencia después de 2 segundos de inactividad
      clearTimeout(sequenceTimeout);
      sequenceTimeout = setTimeout(() => {
        keySequence = [];
      }, 2000);

      // Verificar si se completó la secuencia
      if (keySequence.length >= targetSequence.length) {
        const lastFive = keySequence.slice(-targetSequence.length);
        const isMatch = targetSequence.every((key, index) => key === lastFive[index]);
        
        if (isMatch) {
          setIsDevModeActive(prev => {
            const newValue = !prev;
            keySequence = [];
            
            // Mostrar notificación
            const message = newValue 
              ? '🔧 Modo desarrollador activado'
              : '🔒 Modo desarrollador desactivado';
            
            // Crear notificación temporal
            const notification = document.createElement('div');
            notification.style.cssText = `
              position: fixed;
              top: 20px;
              right: 20px;
              background: #1f2937;
              color: white;
              padding: 12px 20px;
              border-radius: 8px;
              border-left: 4px solid #06b6d4;
              box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
              z-index: 9999;
              font-family: system-ui, -apple-system, sans-serif;
              font-size: 14px;
              font-weight: 500;
            `;
            notification.textContent = message;
            document.body.appendChild(notification);
            
            setTimeout(() => {
              if (document.body.contains(notification)) {
                document.body.removeChild(notification);
              }
            }, 3000);
            
            return newValue;
          });
        }
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => {
      document.removeEventListener('keydown', handleKeyPress);
      clearTimeout(sequenceTimeout);
    };
  }, [isDevEnvironment]);

  const toggleDevMode = () => {
    setIsDevModeActive(prev => !prev);
  };

  return (
    <DevModeContext.Provider value={{
      isDevModeActive,
      isDevEnvironment,
      toggleDevMode
    }}>
      {children}
    </DevModeContext.Provider>
  );
};

export const useDevMode = () => {
  const context = useContext(DevModeContext);
  if (!context) {
    throw new Error('useDevMode must be used within a DevModeProvider');
  }
  return context;
};
