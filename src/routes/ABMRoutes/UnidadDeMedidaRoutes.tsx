import { ABMUnidadDeMedida } from "../../components/ABM/Tables/ABMUnidadDeMedida";
import { UnidadDeMedidaAddOrUpdate } from "../../components/ABM/AddOrUpdate/UnidadDeMedidaAddOrUpdate";

export const UnidadDeMedidaRoutes=[
    {
      path: 'employee/ABM/UnidadDeMedida',
      element: <ABMUnidadDeMedida />,
    },
    {
      path: 'employee/ABM/UnidadDeMedida/newRegister',
      element: <UnidadDeMedidaAddOrUpdate />,
    },
    {
      path: 'employee/ABM/UnidadDeMedida/edit/:id',
      element: <UnidadDeMedidaAddOrUpdate />,
    },
  ]