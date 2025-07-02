import { EmployeeMain } from '../views/EmployeeViews/EmployeeMain';
import ClientDinamicRoutes, { ClientStaticRoutes } from './ClientRoutesConfigs';
import { AuthenticationGuard } from '../components/Auth0/AuthenticationGuard';
import { IngredienteABMRoutes } from './ABMRoutes/IngredienteRoutes';
import { ProductoRoutes, RankingRoutes, ProductionRoutes } from './ABMRoutes/ProductoRoutes';
import { RubroArticuloRoutes } from './ABMRoutes/RubroArticuloRoutes';
import { CategoriaRoutes } from './ABMRoutes/CategoriaRoutes';
import { UnidadDeMedidaRoutes } from './ABMRoutes/UnidadDeMedidaRoutes';
// import { PedidoFacturaRoutes } from './ABMRoutes/PedidoAndFacturaRoutes'; // Comentado porque PedidoRoutes se manejará por separado
import { MenuABMRoutes } from './ABMRoutes/MenuRoutes';
import { PedidoABMRoutes } from './ABMRoutes/PedidoRoutes'; // Importar las nuevas rutas de Pedido
import { FacturaABMRoutes } from './ABMRoutes/FacturaRoutes'; // Importar las nuevas rutas de Factura
import { UsuarioABMRoutes } from './ABMRoutes/UsuarioRoutes'; // Importar las nuevas rutas de Usuario
import { SucursalABMRoutes } from './ABMRoutes/SucursalRoutes'; // Importar las nuevas rutas de Sucursal
import { PromocionABMRoutes } from './ABMRoutes/PromocionRoutes'; // Importar las nuevas rutas de Promocion
import { EmpresaABMRoutes } from './ABMRoutes/EmpresaRoutes'; // Importar las nuevas rutas de Empresa
import { CajeroRoutes } from './ABMRoutes/CajeroRoutes'; // Importar las rutas de Cajero
import { CocineroRoutes } from './ABMRoutes/CocineroRoutes'; // Importar las rutas de Cocinero
import { DeliveryRoutes } from './ABMRoutes/DeliveryRoutes'; // Importar las rutas de Delivery
import { employeeRoles } from '../Utils/Constants/UserRoles';

// Combinamos todas las rutas disponibles para cualquier tipo de empleado
const AllEmployeeDinamicRoutes = [
  ...ClientDinamicRoutes,
  ...IngredienteABMRoutes,
  ...ProductoRoutes,
  ...RubroArticuloRoutes,
  ...CategoriaRoutes,
  ...UnidadDeMedidaRoutes,
  // ...PedidoFacturaRoutes, // Mantener comentado o eliminar si FacturaRoutes será separado también
  ...MenuABMRoutes,
  ...PedidoABMRoutes, // Añadir las rutas de Pedido aquí
  ...FacturaABMRoutes, // Añadir las rutas de Factura aquí
  ...UsuarioABMRoutes, // Añadir las rutas de Usuario aquí
  ...SucursalABMRoutes, // Añadir las rutas de Sucursal aquí
  ...PromocionABMRoutes, // Añadir las rutas de Promocion aquí
  ...EmpresaABMRoutes, // Añadir las rutas de Empresa aquí
  ...CajeroRoutes, // Añadir las rutas de Cajero aquí
  ...CocineroRoutes, // Añadir las rutas de Cocinero aquí
  ...DeliveryRoutes, // Añadir las rutas de Delivery aquí
  ...RankingRoutes,
  ...ProductionRoutes, // Nuevas rutas de calculadora de producción
];

export const EmployeeStaticRoutes = [
  ...ClientStaticRoutes,
  {
    name: 'Empleado',
    path: '/employee',
    element: <EmployeeMain />,
  },
];

// Siempre devolvemos todas las rutas, independientemente del rol
export const getEmployeeRoutes = (role: string) => {
  return [...AllEmployeeDinamicRoutes, ...EmployeeStaticRoutes];
};

export default AllEmployeeDinamicRoutes;
