import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { ABMUsuarios } from '../../components/ABM/Tables/ABMUsuarios';
import { UsuarioAddOrUpdate } from '../../components/ABM/AddOrUpdate/UsuarioAddOrUpdate';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const UsuarioABMRoutes = [
  {
    path: '/employee/ABM/Usuarios',
    element: (
      <AuthenticationGuard component={ABMUsuarios} roles={[employeeRoles.ADMINISTRADOR]} />
    ),
  },
  {
    path: '/employee/ABM/Usuarios/newRegister',
    element: (
      <AuthenticationGuard component={UsuarioAddOrUpdate} roles={[employeeRoles.ADMINISTRADOR]} />
    ),
  },
  {
    path: '/employee/ABM/Usuarios/edit/:id',
    element: (
      <AuthenticationGuard component={UsuarioAddOrUpdate} roles={[employeeRoles.ADMINISTRADOR]} />
    ),
  },
  // Detalle de usuario se maneja en el mismo form de edición por ahora.
]; 