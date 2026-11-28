import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import DeliveryView from '../../views/deliveryViews/DeliveryView';
import CajeroExtendidoView from '../../views/cajeroViews/CajeroExtendidoView';
import ABMDeliveries from '../../components/ABM/Tables/ABMDeliveries';
import ABMAsignacionDeliveries from '../../components/ABM/Tables/ABMAsignacionDeliveries';
import { employeeRoles } from '../../Utils/Constants/UserRoles';
import { PERMISSIONS } from '../../Utils/Constants/RoleHierarchy';

export const DeliveryRoutes = [
  {
    path: '/employee/delivery',
    element: (
      <AuthenticationGuard component={DeliveryView} roles={[employeeRoles.DELIVERY, employeeRoles.ADMINISTRADOR]} />
    ),
  },
  {
    path: '/employee/deliveries/abm',
    element: (
      <AuthenticationGuard component={ABMDeliveries} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.CAJERO, employeeRoles.COCINERO]} />
    ),
  },
  {
    path: '/employee/deliveries/asignacion',
    element: (
      <AuthenticationGuard component={ABMAsignacionDeliveries} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.CAJERO, employeeRoles.COCINERO]} />
    ),
  },
  {
    path: '/employee/cajero-extendido',
    element: (
      <AuthenticationGuard component={CajeroExtendidoView} roles={[employeeRoles.CAJERO, employeeRoles.ADMINISTRADOR]} />
    ),
  },
];
