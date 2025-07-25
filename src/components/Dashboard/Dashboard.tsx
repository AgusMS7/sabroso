import React from 'react';
import DashboardABMSection from './DashboardABMSection';
import DashboardKPICard from './DashboardKPICard';
import DashboardPedidosHoyAdmin from './DashboardPedidosHoyAdmin';
import DashboardVentasHoy from './DashboardVentasHoy';
import DashboardRankingProductos from './DashboardRankingProductos';
import DashboardStockCritico from './DashboardStockCritico';
import DashboardFacturasRecientes from './DashboardFacturasRecientes';
import DashboardPromocionesActivas from './DashboardPromocionesActivas';
import DashboardPedidosPendientes from './DashboardPedidosPendientes';
import DashboardClientesNuevos from './DashboardClientesNuevos';
import DashboardSucursalesActivas from './DashboardSucursalesActivas';
import DashboardAlertas from './DashboardAlertas';
import DashboardEmpresaInfo from './DashboardEmpresaInfo';
import { useUser } from '../../context/UserProvider';

export const Dashboard: React.FC = () => {
  const { userRole } = useUser();

  // Delivery solo ve empresa info y sección ABM, no estadísticas
  const isDelivery = userRole === 'delivery';

  return (
    <section className="font-body mx-auto w-full max-w-7xl px-4 py-12 md:px-8">
      <header className="mb-10 text-center">
        <span className="mb-2 inline-block rounded-full bg-accent-cyan/20 px-4 py-1.5 text-sm font-medium text-accent-cyan">
          Panel CyberChic
        </span>
        <h1 className="mb-4 font-display text-4xl font-bold text-text-dark-primary md:text-5xl">
          Centro de Control Sabroso
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-text-dark-secondary">
          Visualiza y gestiona la operativa futurista de tu restaurante desde esta consola central.
        </p>
      </header>

      {/* Panel de empresa - destacado */}
      <div className="mb-12">
        <DashboardEmpresaInfo />
      </div>

      {/* Sección de accesos rápidos a ABM */}
      <DashboardABMSection />

      {/* KPIs y estadísticas - NO para delivery */}
      {!isDelivery && (
        <>
          {/* KPIs de pedidos y ventas */}
          <div className="mb-12 grid grid-cols-1 gap-8 md:grid-cols-2">
            <DashboardPedidosHoyAdmin />
            <DashboardVentasHoy />
          </div>

          {/* Paneles principales */}
          <div className="mb-12 grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
            <DashboardRankingProductos />
            <DashboardStockCritico />
            <DashboardFacturasRecientes />
            <DashboardPromocionesActivas />
            <DashboardPedidosPendientes />
            <DashboardClientesNuevos />
            <DashboardSucursalesActivas />
            <DashboardAlertas />
          </div>
        </>
      )}
    </section>
  );
};

export default Dashboard;
