import React from 'react';
import ABMSucursales from '../../components/ABM/Tables/ABMSucursales';
import SucursalAddOrUpdate from '../../components/ABM/AddOrUpdate/SucursalAddOrUpdate';
import SucursalDetail from '../../components/ABM/Details/SucursalDetail';
import { AuthenticationGuard } from '../../components/Auth0/AuthenticationGuard';

export const SucursalABMRoutes = [
  {
    name: 'ABM Sucursales',
    path: '/employee/ABM/Sucursales',
    element: <AuthenticationGuard component={ABMSucursales} />,
  },
  {
    name: 'Nueva Sucursal',
    path: '/employee/ABM/Sucursales/newRegister',
    element: <AuthenticationGuard component={SucursalAddOrUpdate} />,
  },
  {
    name: 'Editar Sucursal',
    path: '/employee/ABM/Sucursales/edit/:id',
    element: <AuthenticationGuard component={SucursalAddOrUpdate} />,
  },
  {
    name: 'Detalle Sucursal',
    path: '/employee/ABM/Sucursales/detail/:id',
    element: <AuthenticationGuard component={SucursalDetail} />,
  },
];

export default SucursalABMRoutes;
