import React, { createContext, PropsWithChildren, useContext, useState, useCallback } from 'react';
// import { useAuth0 } from '@auth0/auth0-react'; // Auth0 deshabilitado
// import jwtDecode from 'jwt-decode'; // JWT deshabilitado
import { RegistroFormData } from '../Interfaces/ClientSide/RegistroUnificado';

interface UserContextProps {
  userRole: string;
  userId: string | null;
  clienteId: string | null;
  isLoading: boolean;
  error: string | null;
  tieneClienteAsociado: boolean;
  verificarClienteAsociado: () => Promise<boolean>;
  registrarUsuario: (datos: RegistroFormData) => Promise<any>;
  limpiarError: () => void;
}

const UserContext = createContext<UserContextProps>({
  userRole: 'admin', // Por defecto admin para acceso completo
  userId: 'default-user-id',
  clienteId: 'default-client-id',
  isLoading: false,
  error: null,
  tieneClienteAsociado: true,
  verificarClienteAsociado: async () => true,
  registrarUsuario: async () => ({}),
  limpiarError: () => {}
});

export const useUser = () => useContext(UserContext);

interface UserProviderProps extends PropsWithChildren {}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  // Auth0 completamente deshabilitado - usar valores fijos para desarrollo
  const [userRole] = useState<string>('admin'); // Admin por defecto para acceso completo
  const [userId] = useState<string | null>('default-user-id');
  const [clienteId] = useState<string | null>('default-client-id');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [tieneClienteAsociado] = useState<boolean>(true);

  // Función para limpiar errores
  const limpiarError = useCallback(() => {
    setError(null);
  }, []);

  // Función mock para verificar cliente asociado
  const verificarClienteAsociado = useCallback(async (): Promise<boolean> => {
    return true; // Siempre devuelve true para desarrollo
  }, []);

  // Función mock para registrar usuario
  const registrarUsuario = useCallback(async (datos: RegistroFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      // Mock de registro exitoso
      return {
        userId: 'default-user-id',
        clienteId: 'default-client-id',
        yaExistia: false
      };
    } catch (err) {
      setError('Error al registrar usuario');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const contextValue: UserContextProps = {
    userRole,
    userId,
    clienteId,
    isLoading,
    error,
    tieneClienteAsociado,
    verificarClienteAsociado,
    registrarUsuario,
    limpiarError
  };

  return (
    <UserContext.Provider value={contextValue}>
      {children}
    </UserContext.Provider>
  );
};
