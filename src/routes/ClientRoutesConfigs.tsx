import { AuthenticationGuard } from '../components/Auth0/AuthenticationGuard';
import CargaDomicilioView from '../views/generalViews/CargaDomicilioView';
import { CarritoView } from '../views/generalViews/CarritoView';
import { ClientMain } from '../views/generalViews/ClientMain';
import { PreguntasView } from '../views/staticViews/PreguntasView';
import { ProductDetailView } from '../views/generalViews/ProductDetail';
import { ProductsView } from '../views/generalViews/ProductsView';
import { TeamView } from '../views/staticViews/TeamView';
import { MP_PostPagoView } from '../views/generalViews/MP_PostPagoView';
import { PostPagoView } from '../views/generalViews/PostPagoView';
import { PerfilView } from '../views/generalViews/PerfilView';
import { PedidoClienteView } from '../views/generalViews/PedidoClienteView';
import DomicilioStandaloneView from '../views/generalViews/DomicilioStandaloneView';
import RegistroView from '../views/generalViews/RegistroView';

const ClientDinamicRoutes = [
  { path: 'Productos/:categoria', element: '' },
  { path: '/Productos/Detalle/:id', element: <ProductDetailView /> },
  { path: '/Carrito', element: <CarritoView /> },
  { path: '/Domicilio', element: <CargaDomicilioView /> },
  { path: '/NuevoDomicilio', element: <DomicilioStandaloneView /> },
  { path: '/MP_PostPayment', element: <MP_PostPagoView /> },
  { path: '/PostPayment', element: <PostPagoView /> },
  { name: '/Perfil', path: '/perfil', element: <PerfilView /> },
  { name: 'Registro', path: '/registro', element: <RegistroView /> },
];

export const ClientStaticRoutes = [
  { name: 'Inicio', path: '/', element: <ClientMain /> },
  { name: 'Productos', path: '/Productos', element: <ProductsView /> },
  { name: 'Nuestro Equipo', path: '/NuestroEquipo', element: <TeamView /> },
  { name: 'Preguntas', path: '/Preguntas', element: <PreguntasView /> },
  {
    name: 'Tu pedido',
    path: '/TuPedido',
    element: <PedidoClienteView />,
  },
];

export const AllClientRoutes = [...ClientDinamicRoutes, ...ClientStaticRoutes];
export default ClientDinamicRoutes;
