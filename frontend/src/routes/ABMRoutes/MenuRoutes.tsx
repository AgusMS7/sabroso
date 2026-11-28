import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { ABMMenus } from '../../components/ABM/Tables/ABMMenus';
import { MenuAddOrUpdate } from '../../components/ABM/AddOrUpdate/MenuAddOrUpdate';
import { MenuDetail } from '../../components/ABM/Details/MenuDetail';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const MenuABMRoutes = [
  {
    path: '/employee/ABM/Menus',
    element: (
      <AuthenticationGuard component={ABMMenus} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />
    ),
  },
  {
    path: '/employee/ABM/Menus/newRegister',
    element: (
      <AuthenticationGuard component={MenuAddOrUpdate} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />
    ),
  },
  {
    path: '/employee/ABM/Menus/edit/:id',
    element: (
      <AuthenticationGuard component={MenuAddOrUpdate} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />
    ),
  },
  {
    path: '/employee/ABM/Menus/detail/:id',
    element: (
      <AuthenticationGuard component={MenuDetail} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]} />
    ),
  },
]; 