import CajeroView from '../../views/cajeroViews/CajeroView';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const CajeroRoutes = [
  {
    name: 'Vista Cajero',
    path: '/cajero',
    element: <AuthenticationGuard component={CajeroView} roles={[employeeRoles.CAJERO, employeeRoles.ADMINISTRADOR]} />,
  },
  {
    name: 'Cajero - Gestión de Pedidos',
    path: '/cajero/pedidos',
    element: <AuthenticationGuard component={CajeroView} roles={[employeeRoles.CAJERO, employeeRoles.ADMINISTRADOR]} />,
  },
];
