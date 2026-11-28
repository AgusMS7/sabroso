import { ABMRubroArticulos } from "../../components/ABM/Tables/ABMRubros";
import { RubroArticuloAddOrUpdate } from "../../components/ABM/AddOrUpdate/RubroArticuloAddOrUpdate";
import { RubroArticuloDetail } from "../../components/ABM/Details/RubroArticuloDetail";
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';

export const RubroArticuloRoutes = [
  {
    name: 'ABM Rubro Articulos',
    path: '/employee/ABM/RubroArticulos',
    element: <AuthenticationGuard component={ABMRubroArticulos} />,
  },
  {
    name: 'Detalle Rubro Articulo',
    path: '/employee/ABM/RubroArticulos/:id',
    element: <AuthenticationGuard component={RubroArticuloDetail} />,
  },
  {
    name: 'Nuevo Rubro Articulo',
    path: '/employee/ABM/RubroArticulos/newRegister',
    element: <AuthenticationGuard component={RubroArticuloAddOrUpdate} />,
  },
  {
    name: 'Editar Rubro Articulo',
    path: '/employee/ABM/RubroArticulos/edit/:id',
    element: <AuthenticationGuard component={RubroArticuloAddOrUpdate} />,
  },
];
