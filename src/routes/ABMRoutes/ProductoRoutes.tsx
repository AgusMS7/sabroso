import { ABMProductos } from '../../components/ABM/Tables/ABMProductos';
import { ProductoAddOrUpdate } from '../../components/ABM/AddOrUpdate/ProductoAddOrUpdate';
import { ProductoDetail } from '../../components/ABM/Details/ProductoDetail';
import { RankingView } from '../../views/EmployeeViews/RankingView';
import { ProductionCalculatorView } from '../../views/adminViews/ProductionCalculatorView';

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

export const ProductionRoutes = [
  {
    path: 'employee/Production/Calculator',
    element: <ProductionCalculatorView />,
  },
  {
    path: 'admin/Production/Calculator',
    element: <ProductionCalculatorView />,
  },
  {
    path: 'ProductionCalculator',
    element: <ProductionCalculatorView />,
  },
];
