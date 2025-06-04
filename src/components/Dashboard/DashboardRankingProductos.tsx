import React from 'react';
import DashboardSectionTitle from './DashboardSectionTitle';

// Aquí luego se puede hacer fetch a /articulos-manufacturados/ranking
export const DashboardRankingProductos: React.FC = () => {
  // Placeholder: luego reemplazar por datos reales
  const ranking = [
    { nombre: 'Producto A', cantidad: 0 },
    { nombre: 'Producto B', cantidad: 0 },
    { nombre: 'Producto C', cantidad: 0 },
  ];

  return (
    <div className="rounded-xl bg-dark-surface shadow-card-dark p-6 min-h-[220px]">
      <DashboardSectionTitle>Productos Estrella CyberChic</DashboardSectionTitle>
      {ranking.length > 0 ? (
        <ol className="mt-4 space-y-3">
          {ranking.map((item, idx) => (
            <li key={item.nombre} className="flex justify-between items-center text-lg font-medium text-text-dark-secondary p-2.5 rounded-md hover:bg-dark-primary/50 transition-colors">
              <span className={`font-bold font-display ${idx === 0 ? 'text-accent-cyan' : idx === 1 ? 'text-accent-magenta' : 'text-text-dark-primary/80'}`}>#{idx + 1}</span>
              <span className="flex-1 ml-4 truncate" title={item.nombre}>{item.nombre}</span>
              <span className={`font-semibold ${idx < 2 ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>{item.cantidad} <span className="text-xs">vendidos</span></span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-center text-text-dark-secondary py-8">No hay datos de ranking disponibles.</p>
      )}
    </div>
  );
};

export default DashboardRankingProductos;
