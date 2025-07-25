import React from 'react';
import { Link } from 'react-router-dom';
import { ABMRoutes, PlanillaRoutes } from '../../Interfaces/NavigationInterfaces/Routes';
import { useUser } from '../../context/UserProvider';
import { useDevMode } from '../../context/DevModeProvider';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCogs,
  faBoxOpen,
  faBoxesStacked,
  faTag,
  faClipboardList,
  faReceipt,
  faRankingStar,
  faUsersCog,
  faChevronRight,
  faTags,
  faIndustry,
  faCalculator,
  faCashRegister,
  faFireAlt,
  faMotorcycle,
  faStore,
  faPercent,
  faBuilding,
} from '@fortawesome/free-solid-svg-icons';
// Mapeo de nombres de ruta a iconos y rutas específicas
const routeMap: { [key: string]: { icon: any; path: string } } = {
  'Gestión de Empresas | Empresas': {
    icon: faIndustry,
    path: 'employee/ABM/Empresas',
  },
  'Gestión de Sucursales | Sucursales': {
    icon: faBuilding,
    path: 'employee/ABM/Sucursales',
  },
  'Rubro de los Artículos | Categorías': {
    icon: faCogs,
    path: 'employee/ABM/RubroArticulos',
  },
  'Gestión de Categorías | Categorías': {
    icon: faTags,
    path: 'employee/ABM/Categorias',
  },
  'Artículos Insumos | Ingredientes': {
    icon: faBoxOpen,
    path: 'employee/ABM/Ingredientes',
  },
  'Artículos Manufacturados | Productos': {
    icon: faBoxesStacked,
    path: 'employee/ABM/Productos',
  },
  'Unidad De Medida': {
    icon: faTag,
    path: 'employee/ABM/UnidadDeMedida',
  },
  'Gestión de Usuarios | Usuarios': {
    icon: faUsersCog,
    path: 'employee/ABM/Usuarios',
  },
  'Gestión de Promociones | Promociones': {
    icon: faPercent,
    path: 'employee/ABM/Promociones',
  },
  Pedidos: {
    icon: faClipboardList,
    path: 'employee/ABM/Pedidos',
  },
  Facturas: {
    icon: faReceipt,
    path: 'employee/ABM/Facturas',
  },
  'Ranking Productos': {
    icon: faRankingStar,
    path: 'employee/Ranking/Productos',
  },
};

export const DashboardABMSection: React.FC = () => {
  const { userRole } = useUser();
  const { isDevModeActive } = useDevMode();

  // Debug log para verificar el rol actual
  console.log('🔧 [DashboardABMSection] Rol actual:', userRole);

  // Función para filtrar rutas según el rol del usuario
  const filterRoutesByRole = (routes: typeof ABMRoutes) => {
    return routes.filter(route => {
      // Si no hay allowedRoles definido, permitir acceso (compatibilidad hacia atrás)
      if (!route.allowedRoles || route.allowedRoles.length === 0) {
        return true;
      }
      // Verificar si el rol actual está en la lista de roles permitidos
      return route.allowedRoles.includes(userRole);
    });
  };

  const filteredABMRoutes = filterRoutesByRole(ABMRoutes);
  const filteredPlanillaRoutes = filterRoutesByRole(PlanillaRoutes);

  return (
    <section className="mb-16">
      <h2 className="mb-8 text-center font-display text-2xl font-bold text-text-dark-primary md:text-3xl">
        Consola de Gestión Rápida
      </h2>

      {/* Indicador temporal de rol para debug */}
      {import.meta.env.DEV && isDevModeActive && (
        <div className="mb-4 text-center">
          <span className="inline-block px-3 py-1 bg-blue-600 text-white text-sm rounded-full">
            🔧 ROL ACTUAL: {userRole}
          </span>
        </div>
      )}

      <div className="mx-auto max-w-6xl">
        {/* Sección ABM - Solo mostrar si hay elementos */}
        {filteredABMRoutes.length > 0 && (
          <div className="mb-10">
            <h3 className="mb-6 flex items-center border-l-4 border-accent-cyan px-3 text-xl font-semibold text-text-dark-primary">
              <FontAwesomeIcon icon={faCogs} className="mr-3 text-accent-cyan" />
              Administración de Datos (ABM)
            </h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredABMRoutes.map((route) => {
                const targetPath =
                  routeMap[route.name]?.path || `employee/${route.type}/${route.route}`;
                const icon = routeMap[route.name]?.icon || faCogs;

                return (
                  <Link
                    to={`/${targetPath}`}
                    key={route.name + route.type}
                    className="hover:bg-dark-hover group flex transform flex-col items-center rounded-xl border border-gray-700/50 bg-dark-surface p-6 shadow-md transition-all duration-300 ease-in-out hover:-translate-y-1 hover:border-accent-cyan hover:shadow-lg"
                  >
                    <FontAwesomeIcon
                      icon={icon}
                      className="group-hover:text-accent-purple mb-4 text-3xl text-accent-cyan transition-colors duration-300"
                    />
                    <div className="text-center">
                      <span className="group-hover:text-accent-purple mb-1 block text-sm font-semibold text-text-dark-primary transition-colors duration-300">
                        {route.name.split(' | ')[0]}
                      </span>
                      {route.name.split(' | ')[1] && (
                        <span className="group-hover:text-accent-purple/80 text-xs text-text-dark-secondary transition-colors duration-300">
                          {route.name.split(' | ')[1]}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Sección Planillas y Reportes - Solo mostrar si hay elementos */}
        {filteredPlanillaRoutes.length > 0 && (
          <div className="mb-8">
            <h3 className="border-accent-purple mb-6 flex items-center border-l-4 px-3 text-xl font-semibold text-text-dark-primary">
              <FontAwesomeIcon icon={faClipboardList} className="text-accent-purple mr-3" />
              Planillas y Reportes
            </h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPlanillaRoutes.map((route) => {
                const targetPath =
                  routeMap[route.name]?.path || `employee/${route.type}/${route.route}`;
                const icon = routeMap[route.name]?.icon || faClipboardList;

                return (
                  <Link
                    to={`/${targetPath}`}
                    key={route.name + route.type}
                    className="hover:bg-dark-hover hover:border-accent-purple group flex transform items-center justify-between rounded-xl border border-gray-700/50 bg-dark-surface p-5 shadow-md transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center space-x-4">
                      <FontAwesomeIcon
                        icon={icon}
                        className="text-accent-purple text-2xl transition-colors duration-300 group-hover:text-accent-cyan"
                      />
                      <div>
                        <span className="block text-sm font-semibold text-text-dark-primary transition-colors duration-300 group-hover:text-accent-cyan">
                          {route.name}
                        </span>
                        <span className="text-xs text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan/80">
                          {route.type}
                        </span>
                      </div>
                    </div>
                    <FontAwesomeIcon
                      icon={faChevronRight}
                      className="text-sm text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan"
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Sección Herramientas de Producción */}
        <div className="mb-8">
          <h3 className="mb-6 flex items-center border-l-4 border-accent-magenta px-3 text-xl font-semibold text-text-dark-primary">
            <FontAwesomeIcon icon={faIndustry} className="mr-3 text-accent-magenta" />
            Herramientas de Producción
          </h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(userRole === 'administrador' || userRole === 'empleado') && (
              <Link
                to="/ProductionCalculator"
                className="hover:bg-dark-hover group flex transform items-center justify-between rounded-xl border border-gray-700/50 bg-dark-surface p-5 shadow-md transition-all duration-300 ease-in-out hover:-translate-y-1 hover:border-accent-magenta hover:shadow-lg"
              >
                <div className="flex items-center space-x-4">
                  <FontAwesomeIcon
                    icon={faCalculator}
                    className="text-2xl text-accent-magenta transition-colors duration-300 group-hover:text-accent-cyan"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-text-dark-primary transition-colors duration-300 group-hover:text-accent-cyan">
                      Calculadora de Producción
                    </span>
                    <span className="text-xs text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan/80">
                      Analiza capacidad basada en stock de insumos
                    </span>
                  </div>
                </div>
                <FontAwesomeIcon
                  icon={faChevronRight}
                  className="text-sm text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan"
                />
              </Link>
            )}

            {(userRole === 'administrador' || userRole === 'empleado' || userRole === 'cajero') && (
              <Link
                to="/cajero"
                className="hover:bg-dark-hover group flex transform items-center justify-between rounded-xl border border-gray-700/50 bg-dark-surface p-5 shadow-md transition-all duration-300 ease-in-out hover:-translate-y-1 hover:border-accent-magenta hover:shadow-lg"
              >
                <div className="flex items-center space-x-4">
                  <FontAwesomeIcon
                    icon={faCashRegister}
                    className="text-2xl text-accent-magenta transition-colors duration-300 group-hover:text-accent-cyan"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-text-dark-primary transition-colors duration-300 group-hover:text-accent-cyan">
                      Vista Cajero
                    </span>
                    <span className="text-xs text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan/80">
                      Confirma pedidos y descuenta stock automáticamente
                    </span>
                  </div>
                </div>
                <FontAwesomeIcon
                  icon={faChevronRight}
                  className="text-sm text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan"
                />
              </Link>
            )}

            {(userRole === 'administrador' || userRole === 'empleado' || userRole === 'cocinero') && (
              <Link
                to="/cocinero"
                className="hover:bg-dark-hover group flex transform items-center justify-between rounded-xl border border-gray-700/50 bg-dark-surface p-5 shadow-md transition-all duration-300 ease-in-out hover:-translate-y-1 hover:border-accent-magenta hover:shadow-lg"
              >
                <div className="flex items-center space-x-4">
                  <FontAwesomeIcon
                    icon={faFireAlt}
                    className="text-2xl text-accent-magenta transition-colors duration-300 group-hover:text-accent-cyan"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-text-dark-primary transition-colors duration-300 group-hover:text-accent-cyan">
                      Vista Cocinero
                    </span>
                    <span className="text-xs text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan/80">
                      Gestiona preparación de pedidos en cocina
                    </span>
                  </div>
                </div>
                <FontAwesomeIcon
                  icon={faChevronRight}
                  className="text-sm text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan"
                />
              </Link>
            )}

            {(userRole === 'administrador' || userRole === 'empleado' || userRole === 'cajero') && (
              <Link
                to="/employee/cajero-extendido"
                className="hover:bg-dark-hover group flex transform items-center justify-between rounded-xl border border-gray-700/50 bg-dark-surface p-5 shadow-md transition-all duration-300 ease-in-out hover:-translate-y-1 hover:border-accent-magenta hover:shadow-lg"
              >
                <div className="flex items-center space-x-4">
                  <FontAwesomeIcon
                    icon={faStore}
                    className="text-2xl text-accent-magenta transition-colors duration-300 group-hover:text-accent-cyan"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-text-dark-primary transition-colors duration-300 group-hover:text-accent-cyan">
                      Cajero Extendido
                    </span>
                    <span className="text-xs text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan/80">
                      Gestiona entregas y asigna deliveries
                    </span>
                  </div>
                </div>
                <FontAwesomeIcon
                  icon={faChevronRight}
                  className="text-sm text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan"
                />
              </Link>
            )}

            {(userRole === 'delivery' || userRole === 'administrador') && (
              <Link
                to="/employee/delivery"
                className="hover:bg-dark-hover group flex transform items-center justify-between rounded-xl border border-gray-700/50 bg-dark-surface p-5 shadow-md transition-all duration-300 ease-in-out hover:-translate-y-1 hover:border-accent-magenta hover:shadow-lg"
              >
                <div className="flex items-center space-x-4">
                  <FontAwesomeIcon
                    icon={faMotorcycle}
                    className="text-2xl text-accent-magenta transition-colors duration-300 group-hover:text-accent-cyan"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-text-dark-primary transition-colors duration-300 group-hover:text-accent-cyan">
                      Panel Delivery
                    </span>
                    <span className="text-xs text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan/80">
                      Vista para repartidores y entregas
                    </span>
                  </div>
                </div>
                <FontAwesomeIcon
                  icon={faChevronRight}
                  className="text-sm text-text-dark-secondary transition-colors duration-300 group-hover:text-accent-cyan"
                />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default DashboardABMSection;
