import { EmployeeMain } from '../views/EmployeeViews/EmployeeMain';
import { ClientMain } from '../views/generalViews/ClientMain';
import { ProductsView } from '../views/generalViews/ProductsView';
import { PedidoClienteView } from '../views/generalViews/PedidoClienteView';
import { AuthenticationGuard } from '../components/Auth0/AuthenticationGuard';
import { IngredienteABMRoutes } from './ABMRoutes/IngredienteRoutes';
import { ProductoRoutes, RankingRoutes, ProductionRoutes } from './ABMRoutes/ProductoRoutes';
import { RubroArticuloRoutes } from './ABMRoutes/RubroArticuloRoutes';
import { CategoriaRoutes } from './ABMRoutes/CategoriaRoutes';
import { UnidadDeMedidaRoutes } from './ABMRoutes/UnidadDeMedidaRoutes';
import { PedidoFacturaRoutes } from './ABMRoutes/PedidoAndFacturaRoutes';
import { MenuABMRoutes } from './ABMRoutes/MenuRoutes';
import { PedidoABMRoutes } from './ABMRoutes/PedidoRoutes'; // Importar las nuevas rutas de Pedido
import { FacturaABMRoutes } from './ABMRoutes/FacturaRoutes'; // Importar las nuevas rutas de Factura
import { UsuarioManagementRoutes } from './ABMRoutes/UsuarioManagementRoutes'; // Importar las nuevas rutas de Usuario
import { SucursalABMRoutes } from './ABMRoutes/SucursalRoutes'; // Importar las nuevas rutas de Sucursal
import { PromocionABMRoutes } from './ABMRoutes/PromocionRoutes'; // Importar las nuevas rutas de Promocion
import { EmpresaABMRoutes } from './ABMRoutes/EmpresaRoutes'; // Importar las nuevas rutas de Empresa
import { CajeroRoutes } from './ABMRoutes/CajeroRoutes'; // Importar las rutas de Cajero
import { CocineroRoutes } from './ABMRoutes/CocineroRoutes'; // Importar las rutas de Cocinero
import { DeliveryRoutes } from './ABMRoutes/DeliveryRoutes'; // Importar las rutas de Delivery
import { employeeRoles } from '../Utils/Constants/UserRoles';

// Combinamos todas las rutas disponibles para cualquier tipo de empleado
const AllEmployeeDinamicRoutes = [
  ...IngredienteABMRoutes,
  ...ProductoRoutes,
  ...RubroArticuloRoutes,
  ...CategoriaRoutes,
  ...UnidadDeMedidaRoutes,
  ...PedidoFacturaRoutes,
  ...MenuABMRoutes,
  ...PedidoABMRoutes, // Añadir las rutas de Pedido aquí
  ...FacturaABMRoutes, // Añadir las rutas de Factura aquí
  ...UsuarioManagementRoutes, // Añadir las rutas de Usuario aquí
  ...SucursalABMRoutes, // Añadir las rutas de Sucursal aquí
  ...PromocionABMRoutes, // Añadir las rutas de Promocion aquí
  ...EmpresaABMRoutes, // Añadir las rutas de Empresa aquí
  ...CajeroRoutes, // Añadir las rutas de Cajero aquí
  ...CocineroRoutes, // Añadir las rutas de Cocinero aquí
  ...DeliveryRoutes, // Añadir las rutas de Delivery aquí
  ...RankingRoutes,
  ...ProductionRoutes, // Nuevas rutas de calculadora de producción
];

export const EmployeeStaticRoutes = [
  {
    // Ruta oculta para el dashboard - DashboardHeaderButton maneja la navegación visual
    name: '__hidden_employee_dashboard__',
    path: '/employee',
    element: <EmployeeMain />,
    hidden: true,
  },
  { name: 'Inicio', path: '/', element: <ClientMain /> },
  { name: 'Productos', path: '/Productos', element: <ProductsView /> },
  {
    name: 'Tu pedido',
    path: '/TuPedido',
    element: <PedidoClienteView />,
  },
];

// Siempre devolvemos todas las rutas, independientemente del rol
export const getEmployeeRoutes = (role: string) => {
  return [...AllEmployeeDinamicRoutes, ...EmployeeStaticRoutes];
};

export default AllEmployeeDinamicRoutes;
