import { Route } from './NavigationInterface';

export const ABMRoutes: Route[] = [
  {
    name: 'Gestión de Empresas | Empresas',
    imagen: '/building.png',
    route: 'Empresas',
    dropdown: 'Gestión de Empresas',
    type: 'ABM',
    allowedRoles: ['administrador'], // Solo admin
  },
  {
    name: 'Rubro de los Artículos | Categorías',
    imagen: '/category.png',
    route: 'RubroArticulos',
    dropdown: 'Rubro de los Artículos',
    type: 'ABM',
    allowedRoles: ['administrador'], // Solo admin
  },
  {
    name: 'Gestión de Categorías | Categorías',
    imagen: '/category.png',
    route: 'Categorias',
    dropdown: 'Gestión de Categorías',
    type: 'ABM',
    allowedRoles: ['administrador'], // Solo admin
  },
  {
    name: 'Artículos Insumos | Ingredientes',
    imagen: '/ingredient.png',
    route: 'Ingredientes',
    dropdown: 'Artículos Insumos',
    type: 'ABM',
    allowedRoles: ['administrador', 'cajero', 'cocinero'], // Admin, cajero y cocinero
  },
  {
    name: 'Artículos Manufacturados | Productos',
    imagen: '/burgasMain.jpg',
    route: 'Productos',
    dropdown: 'Artículos Manufacturados',
    type: 'ABM',
    allowedRoles: ['administrador', 'cajero', 'cocinero'], // Admin, cajero y cocinero
  },
  {
    name: 'Unidad De Medida',
    imagen: '/measure.png',
    route: 'UnidadDeMedida',
    dropdown: 'Unidades de Medida',
    type: 'ABM',
    allowedRoles: ['administrador', 'cajero', 'cocinero'], // Admin, cajero y cocinero
  },
  {
    name: 'Gestión de Usuarios | Usuarios',
    imagen: '/user-management.png',
    route: 'Usuarios',
    dropdown: 'Gestión de Usuarios',
    type: 'ABM',
    allowedRoles: ['administrador'], // Solo admin
  },
  {
    name: 'Gestión de Sucursales | Sucursales',
    imagen: '/building.png',
    route: 'Sucursales',
    dropdown: 'Gestión de Sucursales',
    type: 'ABM',
    allowedRoles: ['administrador'], // Solo admin
  },
  {
    name: 'Gestión de Promociones | Promociones',
    imagen: '/burga.jpg',
    route: 'Promociones',
    dropdown: 'Gestión de Promociones',
    type: 'ABM',
    allowedRoles: ['administrador', 'cajero', 'cocinero'], // Admin, cajero y cocinero
  },
];

export const PlanillaRoutes: Route[] = [
  {
    name: 'Pedidos',
    imagen: '/pedido.jpg',
    route: 'ABM/Pedidos',
    dropdown: 'Pedidos',
    type: 'Planilla',
    allowedRoles: ['administrador', 'cajero', 'cocinero', 'delivery'], // Admin, cajero, cocinero y delivery
  },
  {
    name: 'Facturas',
    imagen: '/facturas.jpg',
    route: 'ABM/Facturas',
    dropdown: 'Facturas',
    type: 'Planilla',
    allowedRoles: ['administrador', 'cajero', 'cocinero', 'delivery'], // Admin, cajero, cocinero y delivery
  },
  {
    name: 'Ranking Productos',
    imagen: '/burga.jpg',
    route: 'Ranking/Productos',
    dropdown: 'Ranking Productos',
    type: 'Ranking',
    allowedRoles: ['administrador', 'cajero', 'cocinero'], // Admin, cajero y cocinero
  },
];

export default ABMRoutes;
