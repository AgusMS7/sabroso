import { Fragment, useEffect } from 'react';
import { Disclosure, Menu, Transition } from '@headlessui/react';
import {
  Bars3Icon,
  MoonIcon,
  ShoppingCartIcon,
  SunIcon,
  UserIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { useUser } from '../../context/UserProvider';
import { EmployeeStaticRoutes } from '../../routes/EmployeeRoutesConfigs';
import { ClientStaticRoutes } from '../../routes/ClientRoutesConfigs';
import { DropdownHeader } from './HeaderComponents/DropdownHeader';
import EmployeeRoutes, {
  ABMRoutes,
  PlanillaRoutes,
} from '../../Interfaces/NavigationInterfaces/Routes';
import { useTheme } from '../../context/ThemeProvider';
import { useAuth0 } from '@auth0/auth0-react';
import styles from './Header.module.css';
import { frontend_url } from '../../Utils/ConstUtils';
import { useCart } from '../../context/CarritoProvider';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

// Componente ThemeToggler interno
const ThemeToggler = () => {
  const { isDarkMode, toggleTheme } = useTheme();
  
  return (
    <button
      onClick={toggleTheme}
      type="button"
      className="rounded-full bg-neutral-800 p-1 text-neutral-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-neutral-800"
    >
      {isDarkMode ? (
        <MoonIcon className="h-6 w-6" aria-hidden="true" />
      ) : (
        <SunIcon className="h-6 w-6" aria-hidden="true" />
      )}
    </button>
  );
};

// Componente Login interno
const Login = () => {
  const { user, isAuthenticated, loginWithRedirect, logout } = useAuth0();
  
  return (
    <Menu as="div" className="relative">
      <div>
        <Menu.Button className="flex rounded-full bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-neutral-800">
          <span className="rounded-full bg-neutral-800 p-1 text-neutral-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-neutral-800">
            <UserIcon className="h-6 w-6" aria-hidden="true" />
          </span>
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
        <Menu.Items className="absolute right-0 z-10 mt-2 w-48 origin-top-right overflow-hidden rounded-md bg-neutral-100 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
          {isAuthenticated ? (
            <Menu.Item>
              <Link
                to="/perfil"
                className={`inline-block px-3 py-2 text-start text-sm font-semibold
                text-neutral-900 outline-none transition duration-100
                focus-visible:ring 
                ${styles.header_button} w-full hover:bg-gray-200`}
              >
                {user?.name}
              </Link>
            </Menu.Item>
          ) : (
            <Menu.Item>
              <Link
                to="/registro"
                className={`inline-block px-3 py-2 text-start text-sm font-semibold
                text-neutral-900 outline-none transition duration-100
                focus-visible:ring 
                ${styles.header_button} w-full hover:bg-gray-200`}
              >
                Registrarse
              </Link>
            </Menu.Item>
          )}
          {isAuthenticated ? (
            <Menu.Item>
              <button
                onClick={() =>
                  logout({ logoutParams: { returnTo: window.location.origin } })
                }
                className={`inline-block px-3 py-2 text-start text-sm font-semibold
                text-neutral-900 outline-none transition duration-100
                focus-visible:ring 
                ${styles.header_button} w-full hover:bg-gray-200`}
              >
                Cerrar sesión
              </button>
            </Menu.Item>
          ) : (
            <Menu.Item>
              <button
                onClick={() =>
                  loginWithRedirect({
                    appState: {
                      returnTo: window.location.pathname,
                    },
                  })
                }
                className={`inline-block px-3 py-2 text-start text-sm font-semibold
                text-neutral-900 outline-none transition duration-100
                focus-visible:ring 
                ${styles.header_button} w-full hover:bg-gray-200`}
              >
                Iniciar sesión
              </button>
            </Menu.Item>
          )}
        </Menu.Items>
      </Transition>
    </Menu>
  );
};

export const Header = () => {
  const { userRole } = useUser();
  const { cart } = useCart();
  const { isDarkMode } = useTheme();

  useEffect(() => {}, [cart.length, userRole]);

  const navigation = Object.values(employeeRoles).includes(userRole)
    ? EmployeeStaticRoutes
    : ClientStaticRoutes;
  return (
    <header className="bg-neutral-100 dark:bg-neutral-900 shadow-md sticky top-0 z-50 w-full">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 py-2 md:py-3">
        {/* Logo y navegación */}
        <div className="flex items-center gap-8 w-full">
          <Link to="/" reloadDocument={true} className="flex items-center gap-2">
            <img
              src={isDarkMode ? '/logo-dark.png' : '/logo.png'}
              width="140"
              height="60"
              alt="El Buen Sabroso Logo"
              className="object-contain"
            />
          </Link>
          <nav className="flex-1 flex justify-center gap-2 md:gap-4">
            {navigation.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center rounded-md px-3 py-2 text-sm text-amber-400 hover:border-b-4 hover:border-b-neutral-700 hover:bg-neutral-800 hover:text-amber-500 transition-all duration-150 lg:text-lg"
              >
                {item.name}
              </Link>
            ))}
            {[employeeRoles.ADMINISTRADOR, employeeRoles.LOGISTICA]
              .toLocaleString()
              .toLowerCase()
              .includes(userRole.toLowerCase()) && (
              <DropdownHeader
                routes={
                  userRole === employeeRoles.ADMINISTRADOR
                    ? [...ABMRoutes, ...PlanillaRoutes]
                    : [...ABMRoutes]
                }
              />
            )}
          </nav>
          {/* Botones a la derecha */}
          <div className="flex items-center gap-2 ml-auto">
            <Link to="/employee">
              <button className="flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-center text-sm font-medium text-white hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-700 shadow">
                Panel de Administrador
              </button>
            </Link>
            <ThemeToggler />
            <Login />
          </div>
        </div>
      </div>
    </header>
  );
};
