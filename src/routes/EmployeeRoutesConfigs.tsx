import { EmployeeMain } from '../views/EmployeeViews/EmployeeMain';
import ClientDinamicRoutes, { ClientStaticRoutes } from './ClientRoutesConfigs';
import { AuthenticationGuard } from '../components/Auth0/AuthenticationGuard';
import { IngredienteABMRoutes } from './ABMRoutes/IngredienteRoutes';
import { ProductoRoutes, RankingRoutes } from './ABMRoutes/ProductoRoutes';
import { RubroArticuloRoutes } from './ABMRoutes/RubroArticuloRoutes';
import { UnidadDeMedidaRoutes } from './ABMRoutes/UnidadDeMedidaRoutes';
import { PedidoFacturaRoutes } from './ABMRoutes/PedidoAndFacturaRoutes';
import { employeeRoles } from '../Utils/Constants/UserRoles';

// Combinamos todas las rutas disponibles para cualquier tipo de empleado
const AllEmployeeDinamicRoutes = [
  ...ClientDinamicRoutes,
  ...IngredienteABMRoutes,
  ...ProductoRoutes,
  ...RubroArticuloRoutes,
  ...UnidadDeMedidaRoutes,
  ...PedidoFacturaRoutes,
  ...RankingRoutes,
];

export const EmployeeStaticRoutes = [
  ...ClientStaticRoutes,
  {
    name: 'Empleado',
    path: '/employee',
    element: <AuthenticationGuard component={EmployeeMain} />,
  },
];

// Siempre devolvemos todas las rutas, independientemente del rol
export const getEmployeeRoutes = (role: string) => {
  return [...AllEmployeeDinamicRoutes, ...EmployeeStaticRoutes];
};

export default AllEmployeeDinamicRoutes;
