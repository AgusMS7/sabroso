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

export const Dashboard: React.FC = () => {
  return (
    <section className="w-full max-w-7xl mx-auto py-12 px-4 md:px-8 font-body">
      <header className="mb-10 text-center">
        <span className="inline-block rounded-full bg-accent-cyan/20 px-4 py-1.5 text-sm font-medium text-accent-cyan mb-2">
          Panel CyberChic
        </span>
        <h1 className="text-4xl md:text-5xl font-bold font-display text-text-dark-primary mb-4">
          Centro de Control Sabroso
        </h1>
        <p className="text-lg text-text-dark-secondary max-w-2xl mx-auto">
          Visualiza y gestiona la operativa futurista de tu restaurante desde esta consola central.
        </p>      </header>

      {/* Sección de accesos rápidos a ABM - Movida al principio */}
      <DashboardABMSection />

      {/* KPIs de pedidos y ventas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
        <DashboardPedidosHoyAdmin />
        <DashboardVentasHoy />
      </div>

      {/* Paneles principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 mb-12">
        <DashboardRankingProductos />
        <DashboardStockCritico />
        <DashboardFacturasRecientes />
        <DashboardPromocionesActivas />
        <DashboardPedidosPendientes />
        <DashboardClientesNuevos />
        <DashboardSucursalesActivas />
        <DashboardAlertas />
      </div>
    </section>
  );
};

export default Dashboard;
