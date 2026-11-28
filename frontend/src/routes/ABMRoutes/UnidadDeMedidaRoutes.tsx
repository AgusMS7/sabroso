import { ABMUnidadDeMedida } from "../../components/ABM/Tables/ABMUnidadDeMedida";
import { ABMUnidadDeMedidaEliminadas } from "../../components/ABM/Tables/ABMUnidadDeMedidaEliminadas";
import { UnidadDeMedidaAddOrUpdate } from "../../components/ABM/AddOrUpdate/UnidadDeMedidaAddOrUpdate";
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';

export const UnidadDeMedidaRoutes = [
  {
    name: 'ABM Unidad De Medida',
    path: '/employee/ABM/UnidadDeMedida',
    element: <AuthenticationGuard component={ABMUnidadDeMedida} />,
  },
  {
    name: 'Unidades De Medida Eliminadas',
    path: '/employee/ABM/UnidadDeMedida/eliminadas',
    element: <AuthenticationGuard component={ABMUnidadDeMedidaEliminadas} />,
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
