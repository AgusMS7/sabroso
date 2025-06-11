import { Route } from './NavigationInterface';

export const ABMRoutes: Route[] = [
  {
    name: 'Rubro de los Artículos | Categorías',
    imagen: '/category.png',
    route: 'RubroArticulos',
    dropdown: 'Rubro de los Artículos',
    type: 'ABM',
  },
  {
    name: 'Gestión de Categorías | Categorías',
    imagen: '/category.png',
    route: 'Categorias',
    dropdown: 'Gestión de Categorías',
    type: 'ABM',
  },
  {
    name: 'Artículos Insumos | Ingredientes',
    imagen: '/ingredient.png',
    route: 'Ingredientes',
    dropdown: 'Artículos Insumos',
    type: 'ABM',
  },
  {
    name: 'Artículos Manufacturados | Productos',
    imagen: '/burgasMain.jpg',
    route: 'Productos',
    dropdown: 'Artículos Manufacturados',
    type: 'ABM',
  },
  {
    name: 'Unidad De Medida',
    imagen: '/measure.png',
    route: 'UnidadDeMedida',
    dropdown: 'Unidades de Medida',
    type: 'ABM',
  },
  {
    name: 'Gestión de Menús | Menús',
    imagen: '/menu-icon.png', // Placeholder, buscar o crear un icono adecuado
    route: 'Menus', // La parte de la ruta después de /employee/ABM/
    dropdown: 'Gestión de Menús',
    type: 'ABM',
  },
  {
    name: 'Gestión de Usuarios | Usuarios',
    imagen: '/user-management.png', // Placeholder, buscar o crear un icono adecuado
    route: 'Usuarios', // La parte de la ruta después de /employee/ABM/
    dropdown: 'Gestión de Usuarios',
    type: 'ABM',
  },
  {
    name: 'Gestión de Sucursales | Sucursales',
    imagen: '/store-icon.png', // Placeholder, buscar o crear un icono adecuado
    route: 'Sucursales', // La parte de la ruta después de /employee/ABM/
    dropdown: 'Gestión de Sucursales',
    type: 'ABM',
  },
  {
    name: 'Gestión de Promociones | Promociones',
    imagen: '/promo-icon.png', // Placeholder, buscar o crear un icono adecuado
    route: 'Promociones', // La parte de la ruta después de /employee/ABM/
    dropdown: 'Gestión de Promociones',
    type: 'ABM',
  },
];

export const PlanillaRoutes: Route[] = [
  {
    name: 'Pedidos',
    imagen: '/pedido.jpg',
    // Ajustar la ruta para que coincida con la configuración de PedidoABMRoutes (employee/ABM/Pedidos)
    // Si routeMap ya lo maneja, esto es solo para consistencia o si se usa directo.
    route: 'ABM/Pedidos', 
    dropdown: 'Pedidos',
    type: 'Planilla',
  },
  {
    name: 'Facturas',
    imagen: '/facturas.jpg',
    // Ajustar la ruta para que coincida con la configuración de FacturaABMRoutes (employee/ABM/Facturas)
    route: 'ABM/Facturas', 
    dropdown: 'Facturas',
    type: 'Planilla',
  },
  {
    name: 'Ranking Productos',
    imagen: '/burga.jpg',
    route: 'Ranking/Productos',
    dropdown: 'Ranking Productos',
    type: 'Ranking',
  },
];

export default ABMRoutes;
