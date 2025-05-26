import { FacturasView } from '../../views/EmployeeViews/FacturasView';
import { PedidosView } from '../../views/EmployeeViews/PedidosView';
import { DetallePedidoView } from '../../views/EmployeeViews/DetallePedido';

export const PedidoFacturaRoutes = [
  {
    path: 'employee/Planilla/Pedidos',
    element: <PedidosView />,
  },
  {
    path: 'employee/Planilla/Facturas',
    element: <FacturasView />,
  },
  {
    path: 'employee/Planilla/Pedidos/:id',
    element: <DetallePedidoView />,
  },
];
