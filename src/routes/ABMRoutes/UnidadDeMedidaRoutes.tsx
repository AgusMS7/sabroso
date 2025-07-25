import { ABMUnidadDeMedida } from "../../components/ABM/Tables/ABMUnidadDeMedida";
import { UnidadDeMedidaAddOrUpdate } from "../../components/ABM/AddOrUpdate/UnidadDeMedidaAddOrUpdate";
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';

export const UnidadDeMedidaRoutes = [
  {
    name: 'ABM Unidad De Medida',
    path: '/employee/ABM/UnidadDeMedida',
    element: <AuthenticationGuard component={ABMUnidadDeMedida} />,
  },
  {
    name: 'Nueva Unidad De Medida',
    path: '/employee/ABM/UnidadDeMedida/newRegister',
    element: <AuthenticationGuard component={UnidadDeMedidaAddOrUpdate} />,
  },
  {
    name: 'Editar Unidad De Medida',
    path: '/employee/ABM/UnidadDeMedida/edit/:id',
    element: <AuthenticationGuard component={UnidadDeMedidaAddOrUpdate} />,
  },
];
