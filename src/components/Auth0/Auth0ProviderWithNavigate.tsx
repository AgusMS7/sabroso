import { AppState, Auth0Provider } from '@auth0/auth0-react';
import { useNavigate } from 'react-router-dom';
import { createContext, useContext, ReactNode, useState, useEffect } from 'react';

type Props = {
  children: JSX.Element;
};

// Mock Auth0 context for development when Auth0 is blocked
interface MockAuth0Context {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: any;
  loginWithRedirect: () => Promise<void>;
  logout: () => void;
  getAccessTokenSilently: () => Promise<string>;
}

const MockAuth0Context = createContext<MockAuth0Context | null>(null);

const MockAuth0Provider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user] = useState({
    sub: 'mock-user-id',
    name: 'Usuario Demo',
    email: 'demo@sabroso.com',
    picture: null,
  });

  useEffect(() => {
    // Simulate loading and auto-authenticate for development
    const timer = setTimeout(() => {
      setIsAuthenticated(true);
      setIsLoading(false);
      console.log('🔧 [DESARROLLO] Auth0 simulado - Usuario autenticado automáticamente');
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const loginWithRedirect = async () => {
    console.log('🔧 [DESARROLLO] Mock login - Usuario ya autenticado');
    setIsAuthenticated(true);
  };

  const logout = () => {
    console.log('🔧 [DESARROLLO] Mock logout');
    setIsAuthenticated(false);
  };

  const getAccessTokenSilently = async () => {
    console.log('🔧 [DESARROLLO] Mock token generado');
    return 'mock-jwt-token-for-development';
  };

  return (
    <MockAuth0Context.Provider
      value={{
        isAuthenticated,
        isLoading,
        user: isAuthenticated ? user : undefined,
        loginWithRedirect,
        logout,
        getAccessTokenSilently,
      }}
    >
      {children}
    </MockAuth0Context.Provider>
  );
};

export const Auth0ProviderWithNavigate = ({ children }: Props) => {
  const navigate = useNavigate();

  const domain = import.meta.env.VITE_AUTH0_DOMAIN;
  const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID;
  const redirectUri = import.meta.env.VITE_AUTH0_CALLBACK_URL;
  const audience = import.meta.env.VITE_AUTH0_AUDIENCE;

  const onRedirectCallback = (appState: AppState | undefined) => {
    navigate(appState?.returnTo || window.location.pathname);
  };

  // Check if we're in development and Auth0 might be blocked
  const isDevelopment = import.meta.env.DEV;
  const [useAuth0Mock, setUseAuth0Mock] = useState(false);

  useEffect(() => {
    if (isDevelopment) {
      // Test Auth0 connectivity
      const testAuth0Connection = async () => {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 3000);

          await fetch(`https://${domain}/.well-known/openid_configuration`, {
            signal: controller.signal,
            mode: 'no-cors',
          });

          clearTimeout(timeoutId);
          console.log('✅ Auth0 conectado correctamente');
        } catch (error) {
          console.warn('⚠️ Auth0 no disponible, usando modo desarrollo:', error.message);
          setUseAuth0Mock(true);
        }
      };

      testAuth0Connection();
    }
  }, [domain, isDevelopment]);

  // If Auth0 is blocked or unavailable, use mock provider
  if (isDevelopment && (useAuth0Mock || !domain || !clientId)) {
    console.log('🔧 [DESARROLLO] Usando Auth0 simulado debido a problemas de conectividad');
    return <MockAuth0Provider>{children}</MockAuth0Provider>;
  }

  // Use real Auth0 if everything is configured and available
  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        audience: audience,
        redirect_uri: redirectUri,
      }}
      onRedirectCallback={onRedirectCallback}
    >
      {children}
    </Auth0Provider>
  );
};

// Export hook to use either real or mock Auth0
export const useAuth0Mock = () => {
  const mockContext = useContext(MockAuth0Context);
  if (mockContext) {
    return mockContext;
  }
  // Fallback to real useAuth0 if not using mock
  const { useAuth0 } = require('@auth0/auth0-react');
  return useAuth0();
};
