import React from 'react';
import DashboardSectionTitle from './DashboardSectionTitle';

// Aquí luego se puede mostrar alertas de stock, pedidos demorados, etc.
export const DashboardAlertas: React.FC = () => {
  // Placeholder: luego reemplazar por datos reales
  const alertas = [
    { mensaje: 'Stock bajo en Insumo 1', tipo: 'stock' },
    { mensaje: 'Pedido P003 demorado', tipo: 'pedido' },
  ];

  return (
    <div className="rounded-xl bg-dark-surface shadow-card-dark p-6 min-h-[180px]">
      <DashboardSectionTitle>Alertas del Sistema CyberChic</DashboardSectionTitle>
      {alertas.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {alertas.map((item, idx) => (
            <li 
              key={idx} 
              className={`flex items-center p-2.5 rounded-md text-lg font-medium hover:bg-dark-primary/50 transition-colors ${
                item.tipo === 'stock'
                  ? 'text-accent-magenta'
                  : 'text-accent-cyan' // Asumiendo que otros tipos de alerta pueden usar cyan o definir más colores
              }`}
            >
              <span className={`w-3 h-3 rounded-full mr-3 ${item.tipo === 'stock' ? 'bg-accent-magenta' : 'bg-accent-cyan'}`}></span>
              {item.mensaje}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-text-dark-secondary py-8">El sistema está operando sin alertas.</p>
      )}
    </div>
  );
};

export default DashboardAlertas;
