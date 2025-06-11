import CajeroView from '../../views/cajeroViews/CajeroView';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';

export const CajeroRoutes = [
  {
    name: 'Vista Cajero',
    path: '/cajero',
    element: <AuthenticationGuard component={CajeroView} />,
  },
  {
    name: 'Cajero - Gestión de Pedidos',
    path: '/cajero/pedidos',
    element: <AuthenticationGuard component={CajeroView} />,
  },
]; 