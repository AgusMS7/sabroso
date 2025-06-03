import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { ABMSucursales } from '../../components/ABM/Tables/ABMSucursales';
import { SucursalAddOrUpdate } from '../../components/ABM/AddOrUpdate/SucursalAddOrUpdate';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const SucursalABMRoutes = [
  {
    path: '/employee/ABM/Sucursales',
    element: (
      <AuthenticationGuard component={ABMSucursales} roles={[employeeRoles.ADMINISTRADOR]} />
    ),
  },
  {
    path: '/employee/ABM/Sucursales/newRegister',
    element: (
      <AuthenticationGuard component={SucursalAddOrUpdate} roles={[employeeRoles.ADMINISTRADOR]} />
    ),
  },
  {
    path: '/employee/ABM/Sucursales/edit/:id',
    element: (
      <AuthenticationGuard component={SucursalAddOrUpdate} roles={[employeeRoles.ADMINISTRADOR]} />
    ),
  },
  // No se prevé una vista de detalle separada por ahora, se usa el formulario de edición.
]; 