import { createContext, useContext, ReactNode, useState, useEffect } from 'react';
import { AppState, Auth0Provider, useAuth0, User } from '@auth0/auth0-react';
import { useNavigate } from 'react-router-dom';
import { TEST_USERS, TestUser } from './TestUserSelector';

type Props = {
  children: JSX.Element;
};

// Development context to manage mock users within real Auth0 flow
interface DevelopmentContext {
  isDevelopmentMode: boolean;
  mockUser: TestUser | null;
  handleUserChange: (user: TestUser) => void;
  generateMockToken: (user: TestUser) => string;
}

const DevelopmentContext = createContext<DevelopmentContext | null>(null);

// Enhanced Auth0Provider that works in development mode with mock users
class EnhancedAuth0Provider {
  private static instance: EnhancedAuth0Provider;
  private mockUser: TestUser | null = null;
  // Nota: callbacks eliminados por no usarse actualmente

  static getInstance(): EnhancedAuth0Provider {
    if (!EnhancedAuth0Provider.instance) {
      EnhancedAuth0Provider.instance = new EnhancedAuth0Provider();
    }
    return EnhancedAuth0Provider.instance;
  }

  setMockUser(user: TestUser) {
    this.mockUser = user;
    console.log('🔧 [DESARROLLO] Usuario mock establecido:', user.name, `(${user.role})`);
  }

  getMockUser(): TestUser | null {
    return this.mockUser;
  }

  generateMockToken(user: TestUser): string {
    // Create a mock JWT token that mimics Auth0 structure
    const header = {
      alg: 'HS256', // HS256 para desarrollo como espera jwt-dev strategy
      typ: 'JWT',
      kid: 'mock-key-id'
    };

    const payload = {
      sub: user.sub,
      name: user.name,
      email: user.email,
      nickname: user.username,
      picture: user.picture,
      // Auth0 style custom claims en múltiples formatos que acepta el backend
      [`${import.meta.env.VITE_AUTH0_AUDIENCE || 'https://api-test/'}roles`]: [user.role],
      'https://sabroso.com/roles': [user.role], // Custom namespace
      'roles': [user.role], // Formato simple
      'role': user.role, // Formato singular
      aud: [import.meta.env.VITE_AUTH0_AUDIENCE || 'https://api-test/', import.meta.env.VITE_AUTH0_CLIENT_ID],
      iss: 'mock-auth0', // Formato específico que espera el backend en desarrollo
      exp: Math.floor(Date.now() / 1000) + 3600,
      iat: Math.floor(Date.now() / 1000),
      azp: import.meta.env.VITE_AUTH0_CLIENT_ID || 'mock-client-id',
      scope: 'openid profile email'
    };

    // Base64 URL encoding
    const encodedHeader = btoa(JSON.stringify(header))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
    const encodedPayload = btoa(JSON.stringify(payload))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

    // Mock signature for development
    const signature = btoa('development-mock-signature')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

    const token = `${encodedHeader}.${encodedPayload}.${signature}`;

    // Debug en desarrollo - convertir base64url a base64 estándar para decodificar
    try {
      const headerBase64 = encodedHeader.replace(/-/g, '+').replace(/_/g, '/');
      const payloadBase64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');

      console.log('🔧 [DESARROLLO] Token mock generado:', {
        header: JSON.parse(atob(headerBase64.padEnd(headerBase64.length + (4 - headerBase64.length % 4) % 4, '='))),
        payload: JSON.parse(atob(payloadBase64.padEnd(payloadBase64.length + (4 - payloadBase64.length % 4) % 4, '='))),
        tokenPreview: token.substring(0, 50) + '...'
      });
    } catch (debugError) {
      console.log('🔧 [DESARROLLO] Token mock generado (debug falló):', token.substring(0, 50) + '...');
    }

    return token;
  }
}

const DevelopmentProvider = ({ children }: { children: ReactNode }) => {
  const [mockUser, setMockUser] = useState<TestUser | null>(null);
  const enhancedProvider = EnhancedAuth0Provider.getInstance();

  // Escuchar cambios en dev mode
  useEffect(() => {
    const handleDevModeChange = (event: CustomEvent) => {
      const isActive = event.detail?.isActive;

      if (isActive && !mockUser) {
        // Activar dev mode - establecer usuario administrador por defecto
        const defaultUser = TEST_USERS[0]; // Juan Administrador - más práctico
        setMockUser(defaultUser);
        enhancedProvider.setMockUser(defaultUser);
        console.log('🔧 [DESARROLLO] Dev mode activado con usuario:', defaultUser.name);
      } else if (!isActive) {
        // Desactivar dev mode - limpiar usuario mock
        setMockUser(null);
        console.log('🔧 [DESARROLLO] Dev mode desactivado');
      }
    };

    // Verificar estado inicial
    const savedDevMode = localStorage.getItem('sabroso_dev_mode_active');
    if (savedDevMode === 'true' && !mockUser) {
      const defaultUser = TEST_USERS[0];
      setMockUser(defaultUser);
      enhancedProvider.setMockUser(defaultUser);
    }

    // Escuchar eventos de cambio
    window.addEventListener('devModeChanged', handleDevModeChange as EventListener);

    return () => {
      window.removeEventListener('devModeChanged', handleDevModeChange as EventListener);
    };
  }, [mockUser]);

  const handleUserChange = (user: TestUser) => {
    console.log('🔧 [DevelopmentProvider] Cambiando usuario a:', user.name, `(${user.role})`);
    setMockUser(user);
    enhancedProvider.setMockUser(user);

    // Forzar un pequeño delay para asegurar que el cambio se propague
    setTimeout(() => {
      console.log('🔧 [DevelopmentProvider] Usuario cambiado completamente a:', user.name, `(${user.role})`);
    }, 100);
  };

  const generateMockToken = (user: TestUser) => {
    return enhancedProvider.generateMockToken(user);
  };

  const isDevEnvironment = import.meta.env.DEV;
  const isDevelopmentModeActive = localStorage.getItem('sabroso_dev_mode_active') === 'true';

  return (
    <DevelopmentContext.Provider
      value={{
        isDevelopmentMode: isDevEnvironment && isDevelopmentModeActive,
        mockUser,
        handleUserChange,
        generateMockToken
      }}
    >
      {children}
    </DevelopmentContext.Provider>
  );
};

// Custom Auth0Provider wrapper that handles both real and mock users
const CustomAuth0Provider = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();
  const devContext = useContext(DevelopmentContext);

  const domain = import.meta.env.VITE_AUTH0_DOMAIN;
  const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID;
  const redirectUri = import.meta.env.VITE_AUTH0_CALLBACK_URL;
  const audience = import.meta.env.VITE_AUTH0_AUDIENCE;

  const onRedirectCallback = (appState: AppState | undefined) => {
    navigate(appState?.returnTo || window.location.pathname);
  };

  // In development mode, we'll still use Auth0Provider but override some behavior
  if (devContext?.isDevelopmentMode) {
    console.log('🔧 [DESARROLLO] Auth0Provider en modo desarrollo con usuarios mock');
    if (!audience) {
      console.warn('⚠️ [Auth0] VITE_AUTH0_AUDIENCE no definido. El access token para la API no se podrá obtener.');
    }

    // We still use the real Auth0Provider, but with mock configuration
    return (
      <Auth0Provider
        domain={domain || 'dev-mock.auth0.com'}
        clientId={clientId || 'mock-client-id'}
        authorizationParams={{
          redirect_uri: redirectUri || window.location.origin,
            // Incluir audience para que Auth0 emita access_token válido para API
          audience: audience,
          scope: 'openid profile email'
        }}
        onRedirectCallback={onRedirectCallback}
        cacheLocation="localstorage"
        useRefreshTokens={false} // Deshabilitar refresh tokens temporalmente
        useRefreshTokensFallback={false}
        // Override some props for development
        skipRedirectCallback={true}
      >
        <MockUserInjector>{children}</MockUserInjector>
      </Auth0Provider>
    );
  }

  // Production: Use real Auth0
  if (!audience) {
    console.warn('⚠️ [Auth0] VITE_AUTH0_AUDIENCE no definido en producción. Configure el audience para recibir access_token para la API.');
  }

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        redirect_uri: redirectUri,
        audience: audience,
        scope: 'openid profile email'
      }}
      onRedirectCallback={onRedirectCallback}
      cacheLocation="localstorage"
      useRefreshTokens={false} // Deshabilitar refresh tokens temporalmente
      useRefreshTokensFallback={false}
    >
      {children}
    </Auth0Provider>
  );
};

// Enhanced Auth0 context for development mode
const MockUserInjector = ({ children }: { children: ReactNode }) => {
  return <>{children}</>;
};

export const Auth0ProviderWithNavigate = ({ children }: Props) => {
  return (
    <DevelopmentProvider>
      <CustomAuth0Provider>
        {children}
      </CustomAuth0Provider>
    </DevelopmentProvider>
  );
};

// Hook to get development context for user switching
export const useDevelopmentContext = () => {
  return useContext(DevelopmentContext);
};

// Enhanced useAuth0 hook that prioritizes real Auth0 users
export const useAuth0Enhanced = () => {
  const auth0 = useAuth0();
  const devContext = useContext(DevelopmentContext);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Always use real Auth0 loading state unless explicitly in dev mode with mock user
    setIsLoading(auth0.isLoading);
  }, [auth0.isLoading]);

  // ONLY use mock users if explicitly in development mode AND has mock user
  // This ensures real Auth0 users take precedence
  if (devContext?.isDevelopmentMode && devContext.mockUser && !auth0.isAuthenticated) {
    console.log('🔧 [useAuth0Enhanced] Usando contexto mock para:', devContext.mockUser.name, `(${devContext.mockUser.role})`);

    return {
      ...auth0,
      isAuthenticated: true,
      isLoading,
      user: {
        sub: devContext.mockUser.sub,
        name: devContext.mockUser.name,
        email: devContext.mockUser.email,
        nickname: devContext.mockUser.username,
        picture: devContext.mockUser.picture,
        // Add Auth0-style custom claims
        [`${import.meta.env.VITE_AUTH0_AUDIENCE || 'https://api-test/'}roles`]: [devContext.mockUser.role],
        'https://sabroso.com/roles': [devContext.mockUser.role]
      } as User,
      getAccessTokenSilently: async () => {
        if (devContext.mockUser) {
          console.log('🔧 [DESARROLLO] Generando token mock para:', devContext.mockUser.name, `(${devContext.mockUser.role})`);
          return devContext.generateMockToken(devContext.mockUser);
        }
        console.warn('⚠️ [DESARROLLO] Solicitud de token mock sin mockUser.');
        return '';
      },
      loginWithRedirect: async () => {
        console.log('🔧 [DESARROLLO] Mock login - Usuario ya autenticado');
      },
      logout: () => {
        console.log('🔧 [DESARROLLO] Mock logout');
        window.location.reload();
      }
    };
  }

  // Always return real Auth0 context by default
  console.log('🔧 [useAuth0Enhanced] Usando Auth0 real para:', auth0.user?.name || 'usuario no autenticado');
  return auth0;
};

// For backward compatibility, export the standard useAuth0 hook
// Components should use the standard useAuth0 hook
export { useAuth0 };
