import { Fragment, useEffect, useState } from 'react';
import { Menu, Transition } from '@headlessui/react';
import {
  Bars3Icon,
  MoonIcon,
  ShoppingCartIcon,
  SunIcon,
  UserIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { NavLink as RouterNavLink, useLocation } from 'react-router-dom';
import { useUser } from '../../context/UserProvider';
import { EmployeeStaticRoutes } from '../../routes/EmployeeRoutesConfigs';
import { ClientStaticRoutes } from '../../routes/ClientRoutesConfigs';

import { useTheme } from '../../context/ThemeProvider';
import { useAuth0 } from '@auth0/auth0-react';
import { useCart } from '../../context/CarritoProvider';
import { employeeRoles } from '../../Utils/Constants/UserRoles';
import { HeaderTestUserSelector } from './HeaderTestUserSelector';
import { useDevelopmentContext } from '../Auth0/Auth0ProviderWithNavigate';
import { useDevMode } from '../../context/DevModeProvider';
import { SucursalSelector } from './SucursalSelector';
import { SucursalSelectionModal } from './SucursalSelectionModal';
import { useSucursal } from '../../context/SucursalProvider';

// Componente ThemeToggler interno
const ThemeToggler = () => {
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDarkMode ? 'Activar modo claro' : 'Activar modo oscuro'}
      className="p-1.5 rounded-full text-text-dark-secondary hover:text-accent-cyan transition-colors duration-200 focus:outline-none"
    >
      {isDarkMode ? (
        <SunIcon className="h-6 w-6 text-text-dark-secondary" aria-hidden="true" />
      ) : (
        <MoonIcon className="h-6 w-6 text-text-dark-secondary" aria-hidden="true" />
      )}
    </button>
  );
};

// Componente Login interno
interface LoginProps {
  scrolled: boolean;
  isMobileMenuOpen: boolean;
}

const Login = ({ scrolled, isMobileMenuOpen }: LoginProps) => {
  const { user, isAuthenticated, loginWithRedirect, logout } = useAuth0();
  
  return (
    <Menu as="div" className="relative">
      <div>
        <Menu.Button 
          className={`flex items-center justify-center rounded-full transition-colors duration-200 focus:outline-none 
            text-text-dark-secondary hover:text-accent-cyan 
            ${scrolled || isMobileMenuOpen ? 'hover:bg-dark-primary' : 'hover:bg-dark-primary/50'}`}
        >
          {isAuthenticated && user?.picture ? (
            <img 
              src={user.picture} 
              alt={user.name || "Usuario"} 
              className="h-8 w-8 rounded-full object-cover border-2 border-accent-cyan"
            />
          ) : (
            <span className="p-1.5">
              <UserIcon className="h-5 w-5 text-text-dark-secondary group-hover:text-accent-cyan" aria-hidden="true" />
            </span>
          )}
        </Menu.Button>
      </div>
      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <Menu.Items className="absolute right-0 z-10 mt-2 w-56 origin-top-right rounded-xl bg-dark-surface shadow-xl ring-1 ring-accent-cyan/30 focus:outline-none overflow-hidden">
          {isAuthenticated ? (
            <>
              <div className="px-4 py-3 border-b border-border-dark-subtle">
                <p className="text-sm text-text-dark-secondary">Conectado como</p>
                <p className="truncate text-sm font-medium text-text-dark-primary">{user?.name || user?.email}</p>
              </div>
              <Menu.Item>
                {({ active }) => (
                  <RouterNavLink
                    to="/perfil"
                    className={`${active ? 'bg-dark-primary text-accent-cyan' : 'text-text-dark-secondary'} flex items-center gap-3 px-4 py-2 text-sm hover:bg-dark-primary hover:text-accent-cyan`}
                  >
                    <UserIcon className={`h-5 w-5 ${active ? 'text-accent-cyan' : 'text-text-dark-secondary'}`} aria-hidden="true" />
                    Mi Perfil
                  </RouterNavLink>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <RouterNavLink
                    to="/TuPedido"
                    className={`${active ? 'bg-dark-primary text-accent-cyan' : 'text-text-dark-secondary'} flex items-center gap-3 px-4 py-2 text-sm hover:bg-dark-primary hover:text-accent-cyan`}
                  >
                    <ShoppingCartIcon className={`h-5 w-5 ${active ? 'text-accent-cyan' : 'text-text-dark-secondary'}`} aria-hidden="true" />
                    Mis Pedidos
                  </RouterNavLink>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
                    className={`${active ? 'bg-dark-primary' : ''} flex w-full items-center gap-3 px-4 py-2 text-sm text-accent-magenta hover:bg-dark-primary hover:text-accent-magenta/80`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0 text-accent-magenta" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M3 3a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.414l-1 1V16H4V4h9v2.586l1-1V4a1 1 0 0 0-1-1H3zm14.707 3.707a1 1 0 0 0-1.414-1.414L10 11.586l-2.293-2.293a1 1 0 1 0-1.414 1.414L8.586 13l-2.293 2.293a1 1 0 0 0 1.414 1.414L10 14.414l2.293 2.293a1 1 0 0 0 1.414-1.414L11.414 13l2.293-2.293z" clipRule="evenodd" />
                    </svg>
                    Cerrar sesión
                  </button>
                )}
              </Menu.Item>
            </>
          ) : (
            <>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => loginWithRedirect({ appState: { returnTo: window.location.pathname } })}
                    className={`${active ? 'bg-dark-primary text-accent-cyan' : 'text-accent-cyan'} flex w-full items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-dark-primary hover:text-accent-cyan/80`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0 text-accent-cyan" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm.75-11.25a.75.75 0 0 0-1.5 0v2.5h-2.5a.75.75 0 0 0 0 1.5h2.5v2.5a.75.75 0 0 0 1.5 0v-2.5h2.5a.75.75 0 0 0 0-1.5h-2.5v-2.5z" clipRule="evenodd" />
                    </svg>
                    Iniciar sesión
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <RouterNavLink
                    to="/registro"
                    className={`${active ? 'bg-dark-primary text-accent-cyan' : 'text-text-dark-secondary'} flex items-center gap-3 px-4 py-3 text-sm hover:bg-dark-primary hover:text-accent-cyan`}
                  >
                    <UserIcon className={`h-5 w-5 ${active ? 'text-accent-cyan' : 'text-text-dark-secondary'}`} aria-hidden="true" />
                    Registrarse
                  </RouterNavLink>
                )}
              </Menu.Item>
            </>
          )}
        </Menu.Items>
      </Transition>
    </Menu>
  );
};

export const Header = () => {
  const { userRole } = useUser();
  const { cart } = useCart();
  const location = useLocation();
  const { logout, isAuthenticated } = useAuth0();
  const devContext = useDevelopmentContext();
  useDevMode();
  const { sucursalActiva, isSucursalRequired } = useSucursal();
  const [scrolled, setScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Debug logging para el rol en Header

  // Estado para el modal de selección de sucursal
  const showSucursalModal = isAuthenticated && isSucursalRequired() && !sucursalActiva;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Delivery ve tanto las rutas de cliente como las de empleado
  const baseNavigation = Object.values(employeeRoles).includes(userRole)
    ? EmployeeStaticRoutes
    : ClientStaticRoutes;

  // Filtrar navegación basada en autenticación
  const navigation = baseNavigation.filter(item => {
    // Ocultar elementos marcados como hidden
    if ((item as any).hidden) return false;

    // Ocultar "Tu pedido" si no está autenticado
    if (item.name === 'Tu pedido' && !isAuthenticated) {
      return false;
    }

    return true;
  });

  const isEmployeeRole = Object.values(employeeRoles).includes(userRole);

  // Debug logging para navegación


  const headerBaseClass = "bg-dark-surface shadow-card-dark backdrop-blur-md";
  const headerPaddingClass = scrolled || isMobileMenuOpen ? "py-2" : "py-4";

  return (
    <header 
      className={`fixed top-0 z-50 w-full transition-all duration-300 ${headerBaseClass} ${headerPaddingClass}`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between px-container-x">
        <RouterNavLink to="/" className="flex items-center space-x-3 group relative z-10">
          <img src="/logo.png" alt="Sabroso logo" className="h-24 w-24 object-contain rounded-md" />
          <span className="font-display text-3xl text-text-dark-primary group-hover:text-accent-cyan transition-colors duration-300">Sabroso</span>
        </RouterNavLink>
        
        <div className="md:hidden">
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="relative z-10 inline-flex items-center justify-center p-2 rounded-md text-text-dark-secondary hover:text-accent-cyan hover:bg-dark-primary focus:outline-none focus:ring-2 focus:ring-inset focus:ring-accent-cyan"
            aria-label="Menú principal"
          >
            {isMobileMenuOpen ? (
              <XMarkIcon className="block h-6 w-6 text-text-dark-secondary" aria-hidden="true" />
            ) : (
              <Bars3Icon className="block h-6 w-6 text-text-dark-secondary" aria-hidden="true" />
            )}
          </button>
          
          {isMobileMenuOpen && (
            <div className="absolute top-full inset-x-0 p-4 mt-0 shadow-lg bg-dark-surface border-t border-border-dark-subtle">
              <div className="flex flex-col gap-2">
                {/* Selector de Sucursal para móvil */}
                {isAuthenticated && (
                  <div className="px-3 py-2 border-b border-border-dark-subtle mb-2">
                    <SucursalSelector className="w-full" />
                  </div>
                )}
                {navigation.map((item) => (
                  <RouterNavLink
                    key={item.name}
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive: active }) =>
                      `${active ? 'text-accent-cyan bg-dark-primary' : 'text-text-dark-secondary'} block px-3 py-2 rounded-md text-base font-medium hover:text-accent-cyan hover:bg-dark-primary transition-colors`
                    }
                  >
                    {item.name}
                  </RouterNavLink>
                ))}
                {/* Dashboard integrado como pestaña normal solo para empleados */}
                {isEmployeeRole && (
                  <RouterNavLink
                    to="/employee"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive: active }) =>
                      `${active ? 'text-accent-cyan bg-dark-primary' : 'text-text-dark-secondary'} block px-3 py-2 rounded-md text-base font-medium hover:text-accent-cyan hover:bg-dark-primary transition-colors`
                    }
                  >
                    Dashboard
                  </RouterNavLink>
                )}
              </div>
            </div>
          )}
        </div>
        
        <nav className="hidden md:flex flex-1 justify-center items-center space-x-2">
          {navigation.map((item) => (
            <RouterNavLink
              key={item.name}
              to={item.path}
              className={({ isActive: active }) =>
                `relative px-3 py-2 text-base font-medium transition-colors duration-200 nav-link
                ${active ? 'text-accent-cyan nav-active font-semibold' : 'text-text-dark-secondary hover:text-accent-cyan'}`
              }
            >
              {item.name}
            </RouterNavLink>
          ))}
          {/* Dashboard integrado como pestaña normal solo para empleados */}
          {isEmployeeRole && (
            <RouterNavLink
              to="/employee"
              className={({ isActive: active }) =>
                `relative px-3 py-2 text-base font-medium transition-colors duration-200 nav-link
                ${active ? 'text-accent-cyan nav-active font-semibold' : 'text-text-dark-secondary hover:text-accent-cyan'}`
              }
            >
              Dashboard
            </RouterNavLink>
          )}

        </nav>

        <div className="flex items-center gap-3">
          {/* Selector de Sucursal - solo para usuarios autenticados */}
          {isAuthenticated && (
            <SucursalSelector className="hidden md:flex" />
          )}

          {isAuthenticated && (
            <RouterNavLink to="/Carrito" className="relative text-text-dark-secondary hover:text-accent-cyan p-1.5">
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent-cyan text-xs font-bold text-dark-primary">
                  {cart.length}
                </span>
              )}
              <ShoppingCartIcon className="h-6 w-6 text-text-dark-secondary group-hover:text-accent-cyan" aria-hidden="true" />
            </RouterNavLink>
          )}
          
          {/* Selector de usuarios de prueba */}
          {devContext?.isDevelopmentMode && (
            <HeaderTestUserSelector
              currentUser={devContext?.mockUser || undefined}
              onUserChange={devContext?.handleUserChange || (() => {})}
              onLogout={logout}
            />
          )}

          <ThemeToggler />
          <Login scrolled={scrolled} isMobileMenuOpen={isMobileMenuOpen} />
        </div>
      </div>

      {/* Modal de selección de sucursal */}
      <SucursalSelectionModal isOpen={showSucursalModal} />
    </header>
  );
};
