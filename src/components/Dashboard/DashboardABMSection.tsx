import React from 'react';
import { Link } from 'react-router-dom';
import { ABMRoutes, PlanillaRoutes } from '../../Interfaces/NavigationInterfaces/Routes';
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
  faUtensils,
  faBuilding,
  faChevronRight,
  faTags,
  faIndustry,
  faCalculator,
  faCashRegister,
  faFireAlt,
  faMotorcycle,
  faStore
} from '@fortawesome/free-solid-svg-icons';

// Mapeo de nombres de ruta a iconos y rutas específicas
const routeMap: { [key: string]: { icon: any, path: string } } = {
  'Rubro de los Artículos | Categorías': { 
    icon: faCogs, 
    path: 'employee/ABM/RubroArticulos' 
  },
  'Gestión de Categorías | Categorías': { 
    icon: faTags, 
    path: 'employee/ABM/Categorias' 
  },
  'Artículos Insumos | Ingredientes': { 
    icon: faBoxOpen, 
    path: 'employee/ABM/Ingredientes' 
  },
  'Artículos Manufacturados | Productos': { 
    icon: faBoxesStacked, 
    path: 'employee/ABM/Productos' 
  },
  'Unidad De Medida': { 
    icon: faTag, 
    path: 'employee/ABM/UnidadDeMedida' 
  },
  'Gestión de Menús | Menús': { 
    icon: faUtensils, 
    path: 'employee/ABM/Menus' 
  },
  'Gestión de Usuarios | Usuarios': { 
    icon: faUsersCog, 
    path: 'employee/ABM/Usuarios' 
  },
  'Gestión de Sucursales | Sucursales': { 
    icon: faBuilding, 
    path: 'employee/ABM/Sucursales' 
  },
  'Gestión de Promociones | Promociones': { 
    icon: faTags,
    path: 'employee/ABM/Promociones' 
  },
  'Pedidos': { 
    icon: faClipboardList, 
    path: 'employee/ABM/Pedidos'
  },
  'Facturas': { 
    icon: faReceipt, 
    path: 'employee/ABM/Facturas'
  },
  'Ranking Productos': { 
    icon: faRankingStar, 
    path: 'employee/Ranking/Productos' 
  },
};

export const DashboardABMSection: React.FC = () => {
  return (
    <section className="mb-16">
      <h2 className="text-2xl md:text-3xl font-bold font-display text-text-dark-primary mb-8 text-center">
        Consola de Gestión Rápida
      </h2>
      
      <div className="max-w-6xl mx-auto">
        {/* Sección ABM */}
        <div className="mb-10">
          <h3 className="text-xl font-semibold text-text-dark-primary mb-6 px-3 border-l-4 border-accent-cyan flex items-center">
            <FontAwesomeIcon icon={faCogs} className="mr-3 text-accent-cyan" />
            Administración de Datos (ABM)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">            
            {ABMRoutes.map((route) => {
              const targetPath = routeMap[route.name]?.path || `employee/${route.type}/${route.route}`;
              const icon = routeMap[route.name]?.icon || faCogs;

              return (
                <Link
                  to={`/${targetPath}`}
                  key={route.name + route.type}
                  className="group flex flex-col items-center p-6 bg-dark-surface hover:bg-dark-hover rounded-xl shadow-md hover:shadow-lg transition-all duration-300 ease-in-out border border-gray-700/50 hover:border-accent-cyan transform hover:-translate-y-1"
                >
                  <FontAwesomeIcon 
                    icon={icon}
                    className="text-3xl text-accent-cyan group-hover:text-accent-purple transition-colors duration-300 mb-4" 
                  />
                  <div className="text-center">
                    <span className="text-sm font-semibold text-text-dark-primary group-hover:text-accent-purple transition-colors duration-300 block mb-1">
                      {route.name.split(' | ')[0]}
                    </span>
                    {route.name.split(' | ')[1] && (
                      <span className="text-xs text-text-dark-secondary group-hover:text-accent-purple/80 transition-colors duration-300">
                        {route.name.split(' | ')[1]}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Sección Planillas y Reportes */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-text-dark-primary mb-6 px-3 border-l-4 border-accent-purple flex items-center">
            <FontAwesomeIcon icon={faClipboardList} className="mr-3 text-accent-purple" />
            Planillas y Reportes
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">            
            {PlanillaRoutes.map((route) => {
              const targetPath = routeMap[route.name]?.path || `employee/${route.type}/${route.route}`;
              const icon = routeMap[route.name]?.icon || faClipboardList;

              return (
                <Link
                  to={`/${targetPath}`}
                  key={route.name + route.type}
                  className="group flex items-center justify-between p-5 bg-dark-surface hover:bg-dark-hover rounded-xl shadow-md hover:shadow-lg transition-all duration-300 ease-in-out border border-gray-700/50 hover:border-accent-purple transform hover:-translate-y-1"
                >
                  <div className="flex items-center space-x-4">
                    <FontAwesomeIcon 
                      icon={icon}
                      className="text-2xl text-accent-purple group-hover:text-accent-cyan transition-colors duration-300" 
                    />
                    <div>
                      <span className="text-sm font-semibold text-text-dark-primary group-hover:text-accent-cyan transition-colors duration-300 block">
                        {route.name}
                      </span>
                      <span className="text-xs text-text-dark-secondary group-hover:text-accent-cyan/80 transition-colors duration-300">
                        {route.type}
                      </span>
                    </div>
                  </div>
                  <FontAwesomeIcon 
                    icon={faChevronRight}
                    className="text-sm text-text-dark-secondary group-hover:text-accent-cyan transition-colors duration-300" 
                  />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Sección Herramientas de Producción */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-text-dark-primary mb-6 px-3 border-l-4 border-accent-magenta flex items-center">
            <FontAwesomeIcon icon={faIndustry} className="mr-3 text-accent-magenta" />
            Herramientas de Producción
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <Link
              to="/ProductionCalculator"
              className="group flex items-center justify-between p-5 bg-dark-surface hover:bg-dark-hover rounded-xl shadow-md hover:shadow-lg transition-all duration-300 ease-in-out border border-gray-700/50 hover:border-accent-magenta transform hover:-translate-y-1"
            >
              <div className="flex items-center space-x-4">
                <FontAwesomeIcon 
                  icon={faCalculator}
                  className="text-2xl text-accent-magenta group-hover:text-accent-cyan transition-colors duration-300" 
                />
                <div>
                  <span className="text-sm font-semibold text-text-dark-primary group-hover:text-accent-cyan transition-colors duration-300 block">
                    Calculadora de Producción
                  </span>
                  <span className="text-xs text-text-dark-secondary group-hover:text-accent-cyan/80 transition-colors duration-300">
                    Analiza capacidad basada en stock de insumos
                  </span>
                </div>
              </div>
              <FontAwesomeIcon 
                icon={faChevronRight}
                className="text-sm text-text-dark-secondary group-hover:text-accent-cyan transition-colors duration-300" 
              />
            </Link>
            
            <Link
              to="/cajero"
              className="group flex items-center justify-between p-5 bg-dark-surface hover:bg-dark-hover rounded-xl shadow-md hover:shadow-lg transition-all duration-300 ease-in-out border border-gray-700/50 hover:border-accent-magenta transform hover:-translate-y-1"
            >
              <div className="flex items-center space-x-4">
                <FontAwesomeIcon 
                  icon={faCashRegister}
                  className="text-2xl text-accent-magenta group-hover:text-accent-cyan transition-colors duration-300" 
                />
                <div>
                  <span className="text-sm font-semibold text-text-dark-primary group-hover:text-accent-cyan transition-colors duration-300 block">
                    Vista Cajero
                  </span>
                  <span className="text-xs text-text-dark-secondary group-hover:text-accent-cyan/80 transition-colors duration-300">
                    Confirma pedidos y descuenta stock automáticamente
                  </span>
                </div>
              </div>
              <FontAwesomeIcon 
                icon={faChevronRight}
                className="text-sm text-text-dark-secondary group-hover:text-accent-cyan transition-colors duration-300" 
              />
            </Link>

            <Link
              to="/cocinero"
              className="group flex items-center justify-between p-5 bg-dark-surface hover:bg-dark-hover rounded-xl shadow-md hover:shadow-lg transition-all duration-300 ease-in-out border border-gray-700/50 hover:border-accent-magenta transform hover:-translate-y-1"
            >
              <div className="flex items-center space-x-4">
                <FontAwesomeIcon 
                  icon={faFireAlt}
                  className="text-2xl text-accent-magenta group-hover:text-accent-cyan transition-colors duration-300" 
                />
                <div>
                  <span className="text-sm font-semibold text-text-dark-primary group-hover:text-accent-cyan transition-colors duration-300 block">
                    Vista Cocinero
                  </span>
                  <span className="text-xs text-text-dark-secondary group-hover:text-accent-cyan/80 transition-colors duration-300">
                    Gestiona preparación de pedidos en cocina
                  </span>
                </div>
              </div>
              <FontAwesomeIcon 
                icon={faChevronRight}
                className="text-sm text-text-dark-secondary group-hover:text-accent-cyan transition-colors duration-300" 
              />
            </Link>

            <Link
              to="/employee/cajero-extendido"
              className="group flex items-center justify-between p-5 bg-dark-surface hover:bg-dark-hover rounded-xl shadow-md hover:shadow-lg transition-all duration-300 ease-in-out border border-gray-700/50 hover:border-accent-magenta transform hover:-translate-y-1"
            >
              <div className="flex items-center space-x-4">
                <FontAwesomeIcon 
                  icon={faStore}
                  className="text-2xl text-accent-magenta group-hover:text-accent-cyan transition-colors duration-300" 
                />
                <div>
                  <span className="text-sm font-semibold text-text-dark-primary group-hover:text-accent-cyan transition-colors duration-300 block">
                    Cajero Extendido
                  </span>
                  <span className="text-xs text-text-dark-secondary group-hover:text-accent-cyan/80 transition-colors duration-300">
                    Gestiona entregas y asigna deliveries
                  </span>
                </div>
              </div>
              <FontAwesomeIcon 
                icon={faChevronRight}
                className="text-sm text-text-dark-secondary group-hover:text-accent-cyan transition-colors duration-300" 
              />
            </Link>

            <Link
              to="/employee/delivery"
              className="group flex items-center justify-between p-5 bg-dark-surface hover:bg-dark-hover rounded-xl shadow-md hover:shadow-lg transition-all duration-300 ease-in-out border border-gray-700/50 hover:border-accent-magenta transform hover:-translate-y-1"
            >
              <div className="flex items-center space-x-4">
                <FontAwesomeIcon 
                  icon={faMotorcycle}
                  className="text-2xl text-accent-magenta group-hover:text-accent-cyan transition-colors duration-300" 
                />
                <div>
                  <span className="text-sm font-semibold text-text-dark-primary group-hover:text-accent-cyan transition-colors duration-300 block">
                    Panel Delivery
                  </span>
                  <span className="text-xs text-text-dark-secondary group-hover:text-accent-cyan/80 transition-colors duration-300">
                    Vista para repartidores y entregas
                  </span>
                </div>
              </div>
              <FontAwesomeIcon 
                icon={faChevronRight}
                className="text-sm text-text-dark-secondary group-hover:text-accent-cyan transition-colors duration-300" 
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DashboardABMSection;
