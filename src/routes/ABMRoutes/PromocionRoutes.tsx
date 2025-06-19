import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { ABMPromociones } from '../../components/ABM/Tables/ABMPromociones';
import { PromocionAddOrUpdate } from '../../components/ABM/AddOrUpdate/PromocionAddOrUpdate';
import { PromocionDetail } from '../../components/ABM/Details/PromocionDetail';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const PromocionABMRoutes = [
  {
    path: '/employee/ABM/Promociones',
    element: (
      <AuthenticationGuard component={ABMPromociones} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />
    ),
  },
  {
    path: '/employee/ABM/Promociones/newRegister',
    element: (
      <AuthenticationGuard component={PromocionAddOrUpdate} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />
    ),
  },
  {
    path: '/employee/ABM/Promociones/edit/:id',
    element: (
      <AuthenticationGuard component={PromocionAddOrUpdate} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />
    ),
  },
  {
    path: '/employee/ABM/Promociones/detail/:id',
    element: (
      <AuthenticationGuard component={PromocionDetail} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />
    ),
  },
  // No se prevé una vista de detalle separada, se usa el formulario de edición o la tabla.
]; 