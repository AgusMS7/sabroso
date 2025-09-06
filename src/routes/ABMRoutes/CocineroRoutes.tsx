import CocineroView from '../../views/cocineroViews/CocineroView';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const CocineroRoutes = [
  {
    name: 'Vista Cocinero',
    path: '/cocinero',
    element: <AuthenticationGuard component={CocineroView} roles={[employeeRoles.COCINERO, employeeRoles.ADMINISTRADOR]} />,
  },
  {
    name: 'Cocinero - Gestión de Pedidos',
    path: '/cocinero/pedidos',
    element: <AuthenticationGuard component={CocineroView} roles={[employeeRoles.COCINERO, employeeRoles.ADMINISTRADOR]} />,
  },
  {
    name: 'Cocina - Vista Principal',
    path: '/cocina',
    element: <AuthenticationGuard component={CocineroView} roles={[employeeRoles.COCINERO, employeeRoles.ADMINISTRADOR]} />,
  },
]; 