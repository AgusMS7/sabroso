import React from 'react';
import DashboardSectionTitle from './DashboardSectionTitle';

// Aquí luego se puede hacer fetch a /clientes
export const DashboardClientesNuevos: React.FC = () => {
  // Placeholder: luego reemplazar por datos reales
  const clientes = [
    { nombre: 'Juan Pérez', fecha: '2025-05-18' },
    { nombre: 'Ana Gómez', fecha: '2025-05-19' },
  ];

  return (
    <div className="rounded-xl bg-dark-surface shadow-card-dark p-6 min-h-[180px]">
      <DashboardSectionTitle>Nuevos Comensales CyberChic</DashboardSectionTitle>
      {clientes.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {clientes.map((item) => (
            <li key={item.nombre} className="flex justify-between items-center text-lg font-medium text-text-dark-secondary p-2.5 rounded-md hover:bg-dark-primary/50 transition-colors">
              <span className="truncate text-text-dark-primary" title={item.nombre}>{item.nombre}</span>
              <span className="text-accent-cyan font-semibold text-sm whitespace-nowrap">Registro: {item.fecha}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-text-dark-secondary py-8">No hay registros de nuevos comensales.</p>
      )}
    </div>
  );
};

export default DashboardClientesNuevos;
