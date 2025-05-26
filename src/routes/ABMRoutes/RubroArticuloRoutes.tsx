import { ABMRubroArticulos } from "../../components/ABM/Tables/ABMRubros";
import { RubroArticuloAddOrUpdate } from "../../components/ABM/AddOrUpdate/RubroArticuloAddOrUpdate";
import { RubroArticuloDetail } from "../../components/ABM/Details/RubroArticuloDetail";

export const RubroArticuloRoutes=[
    {
      path: 'employee/ABM/RubroArticulos',
      element: <ABMRubroArticulos />,
    },
    {
      path: 'employee/ABM/RubroArticulos/:id',
      element: <RubroArticuloDetail />,
    },
    {
      path: 'employee/ABM/RubroArticulos/newRegister',
      element: <RubroArticuloAddOrUpdate />,
    },
    {
      path: 'employee/ABM/RubroArticulos/edit/:id',
      element: <RubroArticuloAddOrUpdate />,
    },
  ]