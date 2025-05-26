import { ABMUnidadDeMedida } from "../../components/ABM/Tables/ABMUnidadDeMedida";
import { UnidadDeMedidaAddOrUpdate } from "../../components/ABM/AddOrUpdate/UnidadDeMedidaAddOrUpdate";
import { UnidadDeMedidaDetail } from "../../components/ABM/Details/UnidadDeMedidaDetail";

export const UnidadDeMedidaRoutes=[
    {
      path: 'employee/ABM/UnidadDeMedida',
      element: <ABMUnidadDeMedida />,
    },
    {
      path: 'employee/ABM/UnidadDeMedida/:id',
      element: <UnidadDeMedidaDetail />,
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