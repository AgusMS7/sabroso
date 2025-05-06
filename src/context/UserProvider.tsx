import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import jwtDecode from 'jwt-decode';

interface UserContextProps {
  userRole: string;
}

const UserContext = createContext<UserContextProps | undefined>(undefined);

interface UserProviderProps {
  children: ReactNode;
}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const { user, isAuthenticated, getAccessTokenSilently } = useAuth0();
  const [userRole, setUserRole] = useState<string>('empleado');

  useEffect(() => {
    getAccessTokenSilently({
      authorizationParams: {
        audience: import.meta.env.VITE_AUTH0_AUDIENCE,
      },
    })
      .then((res) => {
        const decodedToken: { [key: string]: any } = jwtDecode(res);
        const rol = decodedToken[`${import.meta.env.VITE_AUTH0_AUDIENCE}/roles`]?.[0];
        console.log('Rol extraído del token:', rol);
        setUserRole(rol);
      })
      .catch(() => {});
  }, [getAccessTokenSilently]);

  useEffect(() => {
    const crearUsuario = async () => {
      if (isAuthenticated && user) {
        try {
          const token = await getAccessTokenSilently({
            authorizationParams: {
              audience: import.meta.env.VITE_AUTH0_AUDIENCE,
            },
          });

          await fetch('http://localhost:3000/api/v1/usuarios', { // Cambia el puerto si es necesario
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              auth0Id: user.sub,
              username: user.nickname || user.name,
              role: 'cliente',
            }),
          });
        } catch (err) {
          console.error('Error creando usuario', err);
        }
      }
    };

    crearUsuario();
  }, [isAuthenticated, user, getAccessTokenSilently]);

  useEffect(() => {
    const mostrarToken = async () => {
      if (isAuthenticated) {
        try {
          const token = await getAccessTokenSilently({
            authorizationParams: {
              audience: import.meta.env.VITE_AUTH0_AUDIENCE,
            },
          });
          console.log('Access Token del usuario:', token);
        } catch (err) {
          console.error('Error obteniendo el access token:', err);
        }
      }
    };

    mostrarToken();
  }, [isAuthenticated, getAccessTokenSilently]);

  return <UserContext.Provider value={{ userRole: userRole }}>{children}</UserContext.Provider>;
};

export const useUser = (): UserContextProps => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
