import { AuthenticationGuard } from '../components/Auth0/AuthenticationGuard';
import CargaDomicilioView from '../views/generalViews/CargaDomicilioView';
import { CarritoView } from '../views/generalViews/CarritoView';
import { ClientMain } from '../views/generalViews/ClientMain';
import { PreguntasView } from '../views/staticViews/PreguntasView';
import { ProductDetailView } from '../views/generalViews/ProductDetail';
import { PromocionDetailView } from '../views/generalViews/PromocionDetail';
import { ProductsView } from '../views/generalViews/ProductsView';
import { MP_PostPagoView } from '../views/generalViews/MP_PostPagoView';
import { PostPagoView } from '../views/generalViews/PostPagoView';
import { PerfilView } from '../views/generalViews/PerfilView';
import { PedidoClienteView } from '../views/generalViews/PedidoClienteView';
import DomicilioStandaloneView from '../views/generalViews/DomicilioStandaloneView';
import RegistroView from '../views/generalViews/RegistroView';
import ActualizarPerfilView from '../views/generalViews/ActualizarPerfilView';
import { DetallePedidoClienteView } from '../views/generalViews/DetallePedidoClienteView';
import SeleccionDomicilioView from '../views/generalViews/SeleccionDomicilioView';

const ClientDinamicRoutes = [
  { path: 'Productos/:categoria', element: '' },
  { path: '/Productos/Detalle/:id', element: <ProductDetailView /> },
  { path: '/Promociones/Detalle/:id', element: <PromocionDetailView /> },
  { path: '/Carrito', element: <CarritoView /> },
  { path: '/Domicilio', element: <CargaDomicilioView /> },
  { path: '/NuevoDomicilio', element: <DomicilioStandaloneView /> },
  // Redirigimos la ruta de selección de domicilio al carrito ya que ahora se gestiona ahí
  { path: '/seleccion-domicilio', element: <CarritoView /> },
  { path: '/MP_PostPayment', element: <MP_PostPagoView /> },
  { path: '/PostPayment', element: <PostPagoView /> },
  { name: '/Perfil', path: '/perfil', element: <PerfilView /> },
  { name: 'Registro', path: '/registro', element: <RegistroView /> },
  { name: 'Actualizar Perfil', path: '/perfil/actualizar', element: <ActualizarPerfilView /> },
  { path: '/detalle-pedido/:id', element: <DetallePedidoClienteView /> },
];

export const ClientStaticRoutes = [
  { name: 'Inicio', path: '/', element: <ClientMain /> },
  { name: 'Productos', path: '/Productos', element: <ProductsView /> },
  {
    name: 'Tu pedido',
    path: '/TuPedido',
    element: <PedidoClienteView />,
  },
];

export const AllClientRoutes = [...ClientDinamicRoutes, ...ClientStaticRoutes];
export default ClientDinamicRoutes;
