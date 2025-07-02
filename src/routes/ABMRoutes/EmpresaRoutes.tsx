import React from 'react';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';
import ABMEmpresas from '../../components/ABM/Tables/ABMEmpresas';
import EmpresaAddOrUpdate from '../../components/ABM/AddOrUpdate/EmpresaAddOrUpdate';
import EmpresaDetail from '../../components/ABM/Details/EmpresaDetail';

export const EmpresaABMRoutes = [
  {
    name: 'ABM Empresas',
    path: '/employee/ABM/Empresas',
    element: <AuthenticationGuard component={ABMEmpresas} />,
  },
  {
    name: 'Nueva Empresa',
    path: '/employee/ABM/Empresas/newRegister',
    element: <AuthenticationGuard component={EmpresaAddOrUpdate} />,
  },
  {
    name: 'Editar Empresa',
    path: '/employee/ABM/Empresas/edit/:id',
    element: <AuthenticationGuard component={EmpresaAddOrUpdate} />,
  },
  {
    name: 'Detalle Empresa',
    path: '/employee/ABM/Empresas/detail/:id',
    element: <AuthenticationGuard component={EmpresaDetail} />,
  },
];
