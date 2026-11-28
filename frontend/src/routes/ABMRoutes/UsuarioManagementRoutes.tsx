import { RouteObject } from 'react-router-dom';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { ABMUsuarios } from '../../components/ABM/Tables/ABMUsuarios';
import UsuarioManagementForm from '../../components/ABM/AddOrUpdate/UsuarioManagementForm';
import UsuarioManagementDetail from '../../components/ABM/Details/UsuarioManagementDetail';

export const UsuarioManagementRoutes: RouteObject[] = [
  {
    path: '/employee/ABM/Usuarios',
    element: <AuthenticationGuard component={ABMUsuarios} roles={['administrador']} />,
  },
  {
    path: '/employee/ABM/Usuarios/newRegister',
    element: <AuthenticationGuard component={UsuarioManagementForm} roles={['administrador']} />,
  },
  {
    path: '/employee/ABM/Usuarios/edit/:id',
    element: <AuthenticationGuard component={UsuarioManagementForm} roles={['administrador']} />,
  },
  {
    path: '/employee/ABM/Usuarios/detail/:id',
    element: <AuthenticationGuard component={UsuarioManagementDetail} roles={['administrador']} />,
  },
];

export default UsuarioManagementRoutes;
