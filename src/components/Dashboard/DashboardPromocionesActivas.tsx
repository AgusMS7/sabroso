import React from 'react';
import DashboardSectionTitle from './DashboardSectionTitle';

// Aquí luego se puede hacer fetch a /promocion/activas
export const DashboardPromocionesActivas: React.FC = () => {
  // Placeholder: luego reemplazar por datos reales
  const promociones = [
    { nombre: 'Promo 1', vence: '2025-05-20' },
    { nombre: 'Promo 2', vence: '2025-05-22' },
  ];

  return (
    <div className="rounded-xl bg-dark-surface shadow-card-dark p-6 min-h-[180px]">
      <DashboardSectionTitle>Ofertas CyberChic Vigentes</DashboardSectionTitle>
      {promociones.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {promociones.map((item) => (
            <li key={item.nombre} className="flex justify-between items-center text-lg font-medium text-text-dark-secondary p-2.5 rounded-md hover:bg-dark-primary/50 transition-colors">
              <span className="truncate text-text-dark-primary" title={item.nombre}>{item.nombre}</span>
              <span className="text-accent-cyan font-semibold text-sm whitespace-nowrap">Expira: {item.vence}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-text-dark-secondary py-8">No hay ofertas CyberChic activas.</p>
      )}
    </div>
  );
};

export default DashboardPromocionesActivas;
