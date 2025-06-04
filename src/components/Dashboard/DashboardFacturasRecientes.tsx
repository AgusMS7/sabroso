import React from 'react';
import DashboardSectionTitle from './DashboardSectionTitle';

// Aquí luego se puede hacer fetch a /factura/estado o /factura/pedido/:pedidoId
export const DashboardFacturasRecientes: React.FC = () => {
  // Placeholder: luego reemplazar por datos reales
  const facturas = [
    { id: 'F001', estado: 'Pagada', monto: 0 },
    { id: 'F002', estado: 'Pendiente', monto: 0 },
  ];

  return (
    <div className="rounded-xl bg-dark-surface shadow-card-dark p-6 min-h-[220px]">
      <DashboardSectionTitle>Registro de Facturación Reciente</DashboardSectionTitle>
      {facturas.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {facturas.map((item) => (
            <li key={item.id} className="flex justify-between items-center text-lg font-medium text-text-dark-secondary p-2.5 rounded-md hover:bg-dark-primary/50 transition-colors">
              <span className="font-semibold text-text-dark-primary">{item.id}</span>
              <span 
                className={`font-bold px-2 py-0.5 rounded-full text-xs ${item.estado === 'Pagada' ? 'bg-accent-cyan/20 text-accent-cyan' : 'bg-accent-magenta/20 text-accent-magenta'}`}>
                {item.estado}
              </span>
              <span className="text-text-dark-primary font-semibold">${item.monto}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-text-dark-secondary py-8">No hay facturas recientes para mostrar.</p>
      )}
    </div>
  );
};

export default DashboardFacturasRecientes;
