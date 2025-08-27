import React from 'react';
import DashboardSectionTitle from './DashboardSectionTitle';
import { useSucursal } from '../../context/SucursalProvider';

// Aquí luego se puede hacer fetch a /articulos-insumo con filtro por sucursal
export const DashboardStockCritico: React.FC = () => {
  const { sucursalActiva } = useSucursal();

  // Placeholder: luego reemplazar por datos reales filtrados por sucursal
  const insumosCriticos = sucursalActiva ? [
    { nombre: `${sucursalActiva.nombre} - Insumo 1`, stock: 0 },
    { nombre: `${sucursalActiva.nombre} - Insumo 2`, stock: 0 },
  ] : [];

  return (
    <div className="rounded-xl bg-dark-surface shadow-card-dark p-6 min-h-[220px]">
      <div className="mb-4">
        <DashboardSectionTitle>Niveles de Stock Crítico</DashboardSectionTitle>
        {sucursalActiva && (
          <div className="text-sm text-text-dark-secondary mt-1">
            📍 Sucursal: <span className="text-accent-cyan font-medium">{sucursalActiva.nombre}</span>
          </div>
        )}
      </div>
      {!sucursalActiva ? (
        <p className="text-center text-accent-magenta py-8">Selecciona una sucursal para ver el stock crítico</p>
      ) : insumosCriticos.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {insumosCriticos.map((item) => (
            <li key={item.nombre} className="flex justify-between items-center text-lg font-medium text-text-dark-secondary p-2.5 rounded-md hover:bg-dark-primary/50 transition-colors">
              <span className="truncate" title={item.nombre}>{item.nombre}</span>
              <span className="text-accent-magenta font-semibold whitespace-nowrap">{item.stock} <span className="text-xs">unidades</span></span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-text-dark-secondary py-8">
          ✅ No hay insumos en niveles críticos en {sucursalActiva.nombre}
        </p>
      )}
    </div>
  );
};

export default DashboardStockCritico;
