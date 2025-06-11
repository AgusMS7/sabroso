import { ABMCategorias } from "../../components/ABM/Tables/ABMCategorias";
import { CategoriaAddOrUpdate } from "../../components/ABM/AddOrUpdate/CategoriaAddOrUpdate";
import { CategoriaDetail } from "../../components/ABM/Details/CategoriaDetail";

export const CategoriaRoutes = [
  {
    path: 'employee/ABM/Categorias',
    element: <ABMCategorias />,
  },
  {
    path: 'employee/ABM/Categorias/:id',
    element: <CategoriaDetail />,
  },
  {
    path: 'employee/ABM/Categorias/newRegister',
    element: <CategoriaAddOrUpdate />,
  },
  {
    path: 'employee/ABM/Categorias/edit/:id',
    element: <CategoriaAddOrUpdate />,
  },
]; 