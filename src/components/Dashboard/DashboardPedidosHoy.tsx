import React from 'react';
import DashboardKPICard from './DashboardKPICard';

// Aquí luego se puede hacer fetch a /pedidos/estado/:estado o similar
export const DashboardPedidosHoy: React.FC = () => {
  // Placeholder: luego reemplazar por datos reales
  const pedidosHoy = 0;
  const pedidosEnProceso = 0;
  const pedidosCompletados = 0;
  const pedidosCancelados = 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
      <DashboardKPICard label="Pedidos hoy" value={pedidosHoy} color="bg-emerald-500" />
      <DashboardKPICard label="En proceso" value={pedidosEnProceso} color="bg-blue-500" />
      <DashboardKPICard label="Completados" value={pedidosCompletados} color="bg-amber-500" />
      <DashboardKPICard label="Cancelados" value={pedidosCancelados} color="bg-rose-500" />
    </div>
  );
};

export default DashboardPedidosHoy;
