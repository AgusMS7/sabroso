import { FacturasView } from '../../views/EmployeeViews/FacturasView';
import { PedidosView } from '../../views/EmployeeViews/PedidosView';
import { DetallePedidoView } from '../../views/EmployeeViews/DetallePedido';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';

export const PedidoFacturaRoutes = [
  {
    name: 'Planilla Pedidos',
    path: '/employee/Planilla/Pedidos',
    element: <AuthenticationGuard component={PedidosView} />,
  },
  {
    name: 'Planilla Facturas',
    path: '/employee/Planilla/Facturas',
    element: <AuthenticationGuard component={FacturasView} />,
  },
  {
    name: 'Detalle Pedido Planilla',
    path: '/employee/Planilla/Pedidos/:id',
    element: <AuthenticationGuard component={DetallePedidoView} />,
  },
];
