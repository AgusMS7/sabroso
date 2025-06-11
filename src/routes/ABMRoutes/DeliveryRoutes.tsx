import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import DeliveryView from '../../views/deliveryViews/DeliveryView';
import CajeroExtendidoView from '../../views/cajeroViews/CajeroExtendidoView';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const DeliveryRoutes = [
  {
    path: '/employee/delivery',
    element: (
      <AuthenticationGuard component={DeliveryView} roles={[employeeRoles.DELIVERY]} />
    ),
  },
  {
    path: '/employee/delivery/mis-pedidos',
    element: (
      <AuthenticationGuard component={DeliveryView} roles={[employeeRoles.DELIVERY]} />
    ),
  },
  {
    path: '/employee/cajero-extendido',
    element: (
      <AuthenticationGuard component={CajeroExtendidoView} roles={[employeeRoles.CAJERO, employeeRoles.ADMINISTRADOR]} />
    ),
  },
]; 