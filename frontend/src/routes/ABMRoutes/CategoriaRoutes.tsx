import { ABMCategorias } from "../../components/ABM/Tables/ABMCategorias";
import { CategoriaAddOrUpdate } from "../../components/ABM/AddOrUpdate/CategoriaAddOrUpdate";
import { CategoriaDetail } from "../../components/ABM/Details/CategoriaDetail";
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';

export const CategoriaRoutes = [
  {
    name: 'ABM Categorias',
    path: '/employee/ABM/Categorias',
    element: <AuthenticationGuard component={ABMCategorias} />,
  },
  {
    name: 'Detalle Categoria',
    path: '/employee/ABM/Categorias/:id',
    element: <AuthenticationGuard component={CategoriaDetail} />,
  },
  {
    name: 'Nueva Categoria',
    path: '/employee/ABM/Categorias/newRegister',
    element: <AuthenticationGuard component={CategoriaAddOrUpdate} />,
  },
  {
    name: 'Editar Categoria',
    path: '/employee/ABM/Categorias/edit/:id',
    element: <AuthenticationGuard component={CategoriaAddOrUpdate} />,
  },
];
