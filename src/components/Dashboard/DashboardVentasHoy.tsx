import React from 'react';
import DashboardKPICard from './DashboardKPICard';

// Aquí luego se puede hacer fetch a /factura/estado o similar
export const DashboardVentasHoy: React.FC = () => {
  // Placeholder: luego reemplazar por datos reales
  const ventasHoy = 0;
  const ventasSemana = 0;
  const tendencia = 0; // %

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
      <DashboardKPICard label="Ventas Hoy" value={`$${ventasHoy}`} accentColorClass="text-accent-cyan" />
      <DashboardKPICard label="Ventas Semana" value={`$${ventasSemana}`} accentColorClass="text-accent-magenta" />
      <DashboardKPICard label="Tendencia Semanal" value={`${tendencia}%`} accentColorClass="text-text-dark-primary" />
    </div>
  );
};

export default DashboardVentasHoy;
