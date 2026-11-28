import { ABMProductos } from '../../components/ABM/Tables/ABMProductos';
import { ProductoAddOrUpdate } from '../../components/ABM/AddOrUpdate/ProductoAddOrUpdate';
import { ProductoDetailMigrado } from '../../components/ABM/Details/ProductoDetailMigrado';
import { ABMProductosEliminados } from '../../components/ABM/Tables/ABMProductosEliminados';
import { RankingView } from '../../views/EmployeeViews/RankingView';
import { ProductionCalculatorView } from '../../views/adminViews/ProductionCalculatorView';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const ProductoRoutes = [
  {
    name: 'ABM Productos',
    path: '/employee/ABM/Productos',
    element: <AuthenticationGuard component={ABMProductos} />,
  },
  {
    name: 'Productos Eliminados',
    path: '/employee/ABM/Productos/eliminados',
    element: <AuthenticationGuard component={ABMProductosEliminados} />,
  },
  {
    name: 'Detalle Producto',
    path: '/employee/ABM/Productos/:id',
    element: <AuthenticationGuard component={ProductoDetailMigrado} />,
  },
  {
    name: 'Nuevo Producto',
    path: '/employee/ABM/Productos/newRegister',
  element: <AuthenticationGuard component={ProductoAddOrUpdate} />,
  },
  {
    name: 'Editar Producto',
    path: '/employee/ABM/Productos/edit/:id',
  element: <AuthenticationGuard component={ProductoAddOrUpdate} />,
  },
];

export const RankingRoutes = [
  {
    name: 'Ranking Productos',
    path: '/employee/Ranking/Productos',
    element: <AuthenticationGuard component={RankingView} />,
  },
];

export const ProductionRoutes = [
  {
    name: 'Calculadora Producción',
    path: '/employee/Production/Calculator',
    element: <AuthenticationGuard component={ProductionCalculatorView} roles={[employeeRoles.CAJERO, employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />,
  },
  {
    name: 'Calculadora Producción Admin',
    path: '/admin/Production/Calculator',
    element: <AuthenticationGuard component={ProductionCalculatorView} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.CAJERO, employeeRoles.COCINERO]} />,
  },
  {
    name: 'ProductionCalculator',
    path: '/ProductionCalculator',
    element: <AuthenticationGuard component={ProductionCalculatorView} roles={[employeeRoles.CAJERO, employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />,
  },
];
