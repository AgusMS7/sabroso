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

  // Inicializar desde localStorage - DISABLED for production use
  useEffect(() => {
    // Force disable dev mode to use real Auth0 users
    setIsDevModeActive(false);
    localStorage.removeItem('sabroso_dev_mode_active');
  }, []);

  // Guardar en localStorage cuando cambie
  useEffect(() => {
    localStorage.setItem('sabroso_dev_mode_active', isDevModeActive.toString());
    // Disparar evento para notificar a otros componentes
    window.dispatchEvent(new CustomEvent('devModeChanged', { 
      detail: { isActive: isDevModeActive } 
    }));
  }, [isDevModeActive]);

  // Keyboard shortcuts DISABLED for production use
  useEffect(() => {
    // Dev mode activation disabled to ensure real Auth0 users are used
    return;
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
