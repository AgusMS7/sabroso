import React from 'react';
import DashboardSectionTitle from './DashboardSectionTitle';

// Aquí luego se puede hacer fetch a /pedidos/estado/:estado
export const DashboardPedidosPendientes: React.FC = () => {
  // Placeholder: luego reemplazar por datos reales
  const pedidos = [
    { id: 'P001', estado: 'Pendiente de entrega' },
    { id: 'P002', estado: 'Pendiente de pago' },
  ];

  return (
    <div className="rounded-xl bg-dark-surface shadow-card-dark p-6 min-h-[180px]">
      <DashboardSectionTitle>Gestor de Pedidos Pendientes</DashboardSectionTitle>
      {pedidos.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {pedidos.map((item) => (
            <li key={item.id} className="flex justify-between items-center text-lg font-medium text-text-dark-secondary p-2.5 rounded-md hover:bg-dark-primary/50 transition-colors">
              <span className="font-semibold text-text-dark-primary">{item.id}</span>
              <span 
                className={`font-bold px-2 py-0.5 rounded-full text-xs ${item.estado === 'Pendiente de entrega' ? 'bg-accent-cyan/20 text-accent-cyan' : item.estado === 'Pendiente de pago' ? 'bg-accent-magenta/20 text-accent-magenta' : 'bg-gray-500/20 text-gray-300'}`}>
                {item.estado}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-text-dark-secondary py-8">No hay pedidos pendientes.</p>
      )}
    </div>
  );
};

export default DashboardPedidosPendientes;
