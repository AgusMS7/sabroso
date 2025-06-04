import React from 'react';
import DashboardSectionTitle from './DashboardSectionTitle';

// Aquí luego se puede hacer fetch a /sucursal
export const DashboardSucursalesActivas: React.FC = () => {
  // Placeholder: luego reemplazar por datos reales
  const sucursales = [
    { nombre: 'Sucursal Centro', estado: 'Abierta' },
    { nombre: 'Sucursal Norte', estado: 'Cerrada' },
  ];

  return (
    <div className="rounded-xl bg-dark-surface shadow-card-dark p-6 min-h-[180px]">
      <DashboardSectionTitle>Estado de Sucursales CyberChic</DashboardSectionTitle>
      {sucursales.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {sucursales.map((item) => (
            <li key={item.nombre} className="flex justify-between items-center text-lg font-medium text-text-dark-secondary p-2.5 rounded-md hover:bg-dark-primary/50 transition-colors">
              <span className="truncate text-text-dark-primary" title={item.nombre}>{item.nombre}</span>
              <span 
                className={`font-bold px-2 py-0.5 rounded-full text-xs ${item.estado === 'Abierta' ? 'bg-accent-cyan/20 text-accent-cyan' : 'bg-accent-magenta/20 text-accent-magenta'}`}>
                {item.estado}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-text-dark-secondary py-8">No hay información de sucursales.</p>
      )}
    </div>
  );
};

export default DashboardSucursalesActivas;
