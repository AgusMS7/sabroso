import { ABMIngredientes } from '../../components/ABM/Tables/ABMIngredientes';
import { IngredienteAddOrUpdate } from '../../components/ABM/AddOrUpdate/IngredienteAddOrUpdate';
import { IngredientesDetail } from '../../components/ABM/Details/IngredientesDetail';
import { AgregarStockView } from '../../views/EmployeeViews/AgregarStockView';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import { ABMIngredientesEliminados } from '../../components/ABM/Tables/ABMIngredientesEliminados';

export const IngredienteABMRoutes = [
  {
    name: 'ABM Ingredientes',
    path: '/employee/ABM/Ingredientes',
    element: <AuthenticationGuard component={ABMIngredientes} />,
  },
  {
    name: 'Insumos Eliminados',
    path: '/employee/ABM/Ingredientes/eliminados',
    element: <AuthenticationGuard component={ABMIngredientesEliminados} />,
  },
  {
    name: 'Detalle Ingrediente',
    path: '/employee/ABM/Ingredientes/:id',
    element: <AuthenticationGuard component={IngredientesDetail} />,
  },
  {
    name: 'Nuevo Ingrediente',
    path: '/employee/ABM/Ingredientes/newRegister',
    element: <AuthenticationGuard component={IngredienteAddOrUpdate} />,
  },
  {
    name: 'Editar Ingrediente',
    path: '/employee/ABM/Ingredientes/edit/:id',
    element: <AuthenticationGuard component={IngredienteAddOrUpdate} />,
  },
  {
    name: 'Agregar Stock',
    path: '/employee/ABM/Ingredientes/:id/agregarStock/',
    element: <AuthenticationGuard component={AgregarStockView} />,
  },
];
