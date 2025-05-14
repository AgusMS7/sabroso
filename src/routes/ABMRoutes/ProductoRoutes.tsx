import { ABMProductos } from '../../components/ABM/Tables/ABMProductos';
import { ProductoAddOrUpdate } from '../../components/ABM/AddOrUpdate/ProductoAddOrUpdate';
import { ProductoDetail } from '../../components/ABM/Details/ProductoDetail';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { RankingView } from '../../views/EmployeeViews/RankingView';

export const ProductoRoutes = [
  {
    path: 'employee/ABM/Productos',
    element: <ABMProductos />,
  },
  {
    path: 'employee/ABM/Productos/:id',
    element: <ProductoDetail />,
  },
  {
    path: 'employee/ABM/Productos/newRegister',
    element: <ProductoAddOrUpdate />,
  },
  {
    path: 'employee/ABM/Productos/edit/:id',
    element: <ProductoAddOrUpdate />,
  },
];

export const RankingRoutes = [
  {
    path: 'employee/Ranking/Productos',
    element: <RankingView />,
  },
];
