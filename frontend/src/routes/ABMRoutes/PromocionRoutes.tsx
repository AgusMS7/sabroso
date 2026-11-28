import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { PromocionManagementImproved } from '../../components/Promociones/PromocionManagementImproved';
import { PromocionAddOrUpdateImproved } from '../../components/Promociones/PromocionAddOrUpdateImproved';
import { PromocionDetailImproved } from '../../components/Promociones/PromocionDetailImproved';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const PromocionABMRoutes = [
  {
    path: '/employee/ABM/Promociones',
    element: (
      <AuthenticationGuard
        component={PromocionManagementImproved}
        roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]}
      />
    ),
  },
  {
    path: '/employee/ABM/Promociones/AddOrUpdate',
    element: (
      <AuthenticationGuard
        component={PromocionAddOrUpdateImproved}
        roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]}
      />
    ),
  },
  {
    path: '/employee/ABM/Promociones/AddOrUpdate/:id',
    element: (
      <AuthenticationGuard
        component={PromocionAddOrUpdateImproved}
        roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]}
      />
    ),
  },
  {
    path: '/employee/ABM/Promociones/newRegister',
    element: (
      <AuthenticationGuard
        component={PromocionAddOrUpdateImproved}
        roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]}
      />
    ),
  },
  {
    path: '/employee/ABM/Promociones/edit/:id',
    element: (
      <AuthenticationGuard
        component={PromocionAddOrUpdateImproved}
        roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]}
      />
    ),
  },
  {
    path: '/employee/ABM/Promociones/detail/:id',
    element: (
      <AuthenticationGuard
        component={PromocionDetailImproved}
        roles={[employeeRoles.ADMINISTRADOR, employeeRoles.COCINERO]}
      />
    ),
  },
];
