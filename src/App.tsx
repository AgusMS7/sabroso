import { Route, Routes, useLocation } from 'react-router';
import './App.css';
import { Header } from './components/Header/Header';
import { AllClientRoutes } from './routes/ClientRoutesConfigs';
import { Footer } from './components/Footer/Footer';
import { NotFoundView } from './views/generalViews/NotFoundView';
import { ThemeContextProvider } from './context/ThemeProvider';
import CallbackPage from './components/Auth0/CallbackPage';
import { CartProvider } from './context/CarritoProvider';
import { useUser } from './context/UserProvider';
import { useEffect, useState } from 'react';
import { getEmployeeRoutes } from './routes/EmployeeRoutesConfigs';
import { DevModeBanner } from './components/DevModeBanner/DevModeBanner';
import { DevModeToggle } from './components/DevModeBanner/DevModeToggle';
import { DevModeToggleFab } from './components/DevModeBanner/DevModeToggleFab';
import { DevModeHint } from './components/DevModeBanner/DevModeHint';
import { AuthStatus } from './components/Auth0/AuthStatus';
import { useDevMode } from './context/DevModeProvider';

import './utils/ClearViteOverlay';
import './utils/FixUsuarioEndpoints';
import { FloatingCart } from './components/Header/FloatingCart';

function App() {
  const location = useLocation();
  const { userRole } = useUser();
  const { isDevModeActive } = useDevMode();
  const [loading, setLoading] = useState(false);
  const [showDevBanner, setShowDevBanner] = useState(true);
  const isDevelopment = import.meta.env.DEV;

  // Efecto para manejar la transición entre rutas
  useEffect(() => {
    // Scroll suave al inicio de la página al cambiar de ruta
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Transición de carga para mejorar la experiencia entre páginas
    setLoading(true);
    document.body.classList.add('loading');

    const timer = setTimeout(() => {
      setLoading(false);
      document.body.classList.remove('loading');
    }, 400);

    return () => {
      clearTimeout(timer);
      document.body.classList.remove('loading');
    };
  }, [location.pathname]);

  useEffect(() => {}, [userRole]);

  return (
    <>
      <ThemeContextProvider>
        <CartProvider>
          <div
            className={`flex min-h-screen flex-col bg-zinc-50 transition-colors duration-300 dark:bg-neutral-900`}
          >
            {isDevelopment && isDevModeActive && showDevBanner && (
              <DevModeBanner onDismiss={() => setShowDevBanner(false)} />
            )}
            <Header />
            <div className="flex-grow pt-24 md:pt-28">
              <main
                className={`page-container container mx-auto px-4 py-6 transition-opacity duration-300 md:px-8 ${
                  loading ? 'opacity-0' : 'opacity-100'
                }`}
              >
                <Routes>
                  {getEmployeeRoutes(userRole).map((route, index) => (
                    <Route key={index} path={route.path} element={route.element} />
                  ))}
                  {AllClientRoutes.map((route, index) => (
                    <Route key={index} path={route.path} element={route.element} />
                  ))}
                  <Route path="/callback" element={<CallbackPage />} />
                  <Route path="*" element={<NotFoundView />} />
                </Routes>
              </main>
            </div>
            <Footer />

            {/* Toggle de modo desarrollo (solo cuando está activo) */}
            {isDevModeActive && <DevModeToggle />}

            {/* Indicador de estado de autenticación (solo cuando está activo) */}
            {isDevModeActive && <AuthStatus />}

            {/* Toggle flotante para modo desarrollador (oculto) */}
            {false && <DevModeToggleFab />}

            {/* Pista para activar dev mode (oculto) */}
            {false && <DevModeHint /> }
          </div>
        </CartProvider>


      </ThemeContextProvider>
    </>
  );
}

export default App;
