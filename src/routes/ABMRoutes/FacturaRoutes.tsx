import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { ABMFacturas } from '../../components/ABM/Tables/ABMFacturas';
import { FacturaDetail } from '../../components/ABM/Details/FacturaDetail';
import { employeeRoles } from '../../Utils/Constants/UserRoles'; // Asumiendo que tienes este archivo para roles

export const FacturaABMRoutes = [
  {
    path: '/employee/ABM/Facturas',
    element: (
      // Cajeros y Admins pueden ver la lista de facturas
      <AuthenticationGuard component={ABMFacturas} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.CAJERO]} />
    ),
  },
  {
    path: '/employee/ABM/Facturas/detail/:id',
    element: (
      // Cajeros y Admins pueden ver el detalle de una factura
      <AuthenticationGuard component={FacturaDetail} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.CAJERO]} />
    ),
  },
  // No se incluye ruta para crear/editar facturas manualmente desde el ABM por ahora,
  // ya que se asume que se generan a partir de pedidos.
]; 