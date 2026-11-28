import { RouteObject } from 'react-router-dom';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import UsuarioManagementTable from '../../components/ABM/Tables/UsuarioManagementTable';
import UsuarioManagementForm from '../../components/ABM/AddOrUpdate/UsuarioManagementForm';
import UsuarioManagementDetail from '../../components/ABM/Details/UsuarioManagementDetail';

export const UsuarioManagementRoutes: RouteObject[] = [
  {
    path: '/employee/ABM/Usuarios',
    element: <AuthenticationGuard component={UsuarioManagementTable} requiredRoles={['administrador']} />,
  },
  {
    path: '/employee/ABM/Usuarios/newRegister',
    element: <AuthenticationGuard component={UsuarioManagementForm} requiredRoles={['administrador']} />,
  },
  {
    path: '/employee/ABM/Usuarios/edit/:id',
    element: <AuthenticationGuard component={UsuarioManagementForm} requiredRoles={['administrador']} />,
  },
  {
    path: '/employee/ABM/Usuarios/detail/:id',
    element: <AuthenticationGuard component={UsuarioManagementDetail} requiredRoles={['administrador']} />,
  },
];

export default UsuarioManagementRoutes;
