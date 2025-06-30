import React from 'react';
import ABMSucursales from '../../components/ABM/Tables/ABMSucursales';
import SucursalAddOrUpdate from '../../components/ABM/AddOrUpdate/SucursalAddOrUpdate';
import SucursalDetail from '../../components/ABM/Details/SucursalDetail';

export const SucursalABMRoutes = [
  {
    path: '/employee/ABM/Sucursales',
    element: <ABMSucursales />,
  },
  {
    path: '/employee/ABM/Sucursales/newRegister',
    element: <SucursalAddOrUpdate />,
  },
  {
    path: '/employee/ABM/Sucursales/edit/:id',
    element: <SucursalAddOrUpdate />,
  },
  {
    path: '/employee/ABM/Sucursales/detail/:id',
    element: <SucursalDetail />,
  },
];

export default SucursalABMRoutes;
