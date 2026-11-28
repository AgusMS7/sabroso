import { createContext, useContext, useEffect, useState } from 'react';

interface ThemeContextProps {
  isDarkMode: boolean;
  toggleTheme: () => void;
  setDarkMode: (isDark: boolean) => void;
  theme: 'light' | 'dark';
}

interface ThemeProviderProps {
  children: React.ReactNode;
}

const ThemeContext = createContext<ThemeContextProps>({} as ThemeContextProps);

const ThemeContextProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  // Verificar preferencia del sistema al inicio
  const prefersDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const storedDarkMode = localStorage.getItem('isDarkMode');
    return storedDarkMode !== null ? JSON.parse(storedDarkMode) : prefersDarkMode;
  });

  useEffect(() => {
    // Actualizar cuando cambie la preferencia del sistema
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      const userHasPreference = localStorage.getItem('isDarkMode') !== null;
      if (!userHasPreference) {
        setIsDarkMode(e.matches);
      }
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Aplicar el modo oscuro/claro al cambiar el estado
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('isDarkMode', JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  const toggleTheme = () => {
    setIsDarkMode((prev: any) => !prev);
  };
  
  const setDarkMode = (isDark: boolean) => {
    setIsDarkMode(isDark);
  };


  const darkModeClass = isDarkMode ? 'dark' : ''; // Agrega la clase 'dark' si el modo oscuro está habilitado

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme, setDarkMode, theme: isDarkMode ? 'dark' : 'light' }}>
      <div className={`app ${darkModeClass}`}>{children}</div>
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextProps => {
  const context = useContext(ThemeContext);
  return context;
};

export { ThemeContext, ThemeContextProvider };
