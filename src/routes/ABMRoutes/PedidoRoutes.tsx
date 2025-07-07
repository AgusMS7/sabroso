import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { ABMPedidos } from '../../components/ABM/Tables/ABMPedidos';
import { DetallePedidoView } from '../../views/generalViews/DetallePedidoView';
import { employeeRoles } from '../../Utils/Constants/UserRoles';

export const PedidoABMRoutes = [
  {
    path: '/employee/ABM/Pedidos',
    element: (
      // Todos los roles de empleado pueden ver la lista de pedidos
      <AuthenticationGuard component={ABMPedidos} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.CAJERO, employeeRoles.COCINERO, employeeRoles.DELIVERY]} />
    ),
  },
  {
    path: '/employee/ABM/Pedidos/detail/:id',
    element: (
      // Todos los roles de empleado pueden ver el detalle de un pedido con la nueva vista completa
      <AuthenticationGuard component={DetallePedidoView} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.CAJERO, employeeRoles.COCINERO, employeeRoles.DELIVERY]} />
    ),
  },
  {
    path: '/employee/ABM/Pedidos/:id',
    element: (
      // Ruta alternativa para compatibilidad - redirige al detalle del pedido
      <AuthenticationGuard component={DetallePedidoView} roles={[employeeRoles.ADMINISTRADOR, employeeRoles.CAJERO, employeeRoles.COCINERO, employeeRoles.DELIVERY]} />
    ),
  },
  // Podríamos añadir una ruta para /employee/ABM/Pedidos/newRegister si los empleados crean pedidos manualmente.
  // Por ahora, asumimos que los pedidos se crean principalmente desde el lado del cliente o por un admin/cajero específico.
]; 