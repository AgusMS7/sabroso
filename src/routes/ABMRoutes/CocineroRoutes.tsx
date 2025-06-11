import CocineroView from '../../views/cocineroViews/CocineroView';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';

export const CocineroRoutes = [
  {
    name: 'Vista Cocinero',
    path: '/cocinero',
    element: <AuthenticationGuard component={CocineroView} />,
  },
  {
    name: 'Cocinero - Gestión de Pedidos',
    path: '/cocinero/pedidos',
    element: <AuthenticationGuard component={CocineroView} />,
  },
  {
    name: 'Cocina - Vista Principal',
    path: '/cocina',
    element: <AuthenticationGuard component={CocineroView} />,
  },
]; 