import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrophy } from '@fortawesome/free-solid-svg-icons';
import { RankedManufacturados } from '../../Interfaces/Ranking/RankedManufacturados';

interface RankingTableProps {
  rankedArticles: RankedManufacturados[];
  showSummary?: boolean;
}

export const RankingTable: React.FC<RankingTableProps> = ({ 
  rankedArticles, 
  showSummary = true 
}) => {
  const sortedArticles = rankedArticles.sort((a, b) => b.ventaTotal - a.ventaTotal);

  return (
    <div className="bg-dark-surface shadow-card-dark rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-display text-accent-cyan flex items-center">
          <FontAwesomeIcon icon={faTrophy} className="mr-3" />
          Ranking de Artículos Manufacturados
        </h2>
        <span className="text-sm text-text-dark-secondary bg-dark-hover px-3 py-1 rounded-full">
          {rankedArticles.length} productos
        </span>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase bg-dark-hover text-text-dark-secondary">
            <tr>
              <th scope="col" className="px-6 py-3 rounded-tl-lg">
                <div className="flex items-center">
                  <FontAwesomeIcon icon={faTrophy} className="mr-2" />
                  Posición
                </div>
              </th>
              <th scope="col" className="px-6 py-3">Producto</th>
              <th scope="col" className="px-6 py-3 text-center">Cantidad Vendida</th>
              <th scope="col" className="px-6 py-3 text-center">Precio Unitario</th>
              <th scope="col" className="px-6 py-3 text-center">Total Ventas</th>
              <th scope="col" className="px-6 py-3 text-center">Costo Total</th>
              <th scope="col" className="px-6 py-3 text-center rounded-tr-lg">Utilidad Total</th>
            </tr>
          </thead>
          <tbody>
            {sortedArticles.map((article, index) => (
              <tr 
                key={article.id || index} 
                className={`border-b border-border-dark-text-input hover:bg-dark-hover transition-colors ${
                  index < 3 ? 'bg-gradient-to-r from-dark-hover/50 to-transparent' : 'bg-dark-surface'
                }`}
              >
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    {index === 0 && <span className="text-yellow-400 text-lg mr-2">🥇</span>}
                    {index === 1 && <span className="text-gray-300 text-lg mr-2">🥈</span>}
                    {index === 2 && <span className="text-orange-400 text-lg mr-2">🥉</span>}
                    <span className="font-bold text-accent-cyan">#{index + 1}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="font-medium text-text-dark-primary">
                    {article.denominacion}
                  </div>
                </td>
                <td className="px-6 py-4 text-center">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900/50 text-blue-300">
                    {article.cantidadVendida.toLocaleString()} unidades
                  </span>
                </td>
                <td className="px-6 py-4 text-center font-mono text-text-dark-primary">
                  ${article.precioVenta.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </td>
                <td className="px-6 py-4 text-center">
                  <span className="font-bold text-emerald-400">
                    ${article.ventaTotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </span>
                </td>
                <td className="px-6 py-4 text-center font-mono text-text-dark-secondary">
                  ${article.costoTotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </td>
                <td className="px-6 py-4 text-center">
                  <span className={`font-bold ${article.utilidadTotal > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    ${article.utilidadTotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Resumen estadístico */}
      {showSummary && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4 pt-6 border-t border-border-dark-text-input">
          <div className="text-center">
            <div className="text-2xl font-bold text-accent-cyan">
              {rankedArticles.reduce((sum, item) => sum + item.cantidadVendida, 0).toLocaleString()}
            </div>
            <div className="text-sm text-text-dark-secondary">Unidades Vendidas</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-emerald-400">
              ${rankedArticles.reduce((sum, item) => sum + item.ventaTotal, 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-sm text-text-dark-secondary">Total Ventas</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-text-dark-secondary">
              ${rankedArticles.reduce((sum, item) => sum + item.costoTotal, 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-sm text-text-dark-secondary">Total Costos</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-emerald-400">
              ${rankedArticles.reduce((sum, item) => sum + item.utilidadTotal, 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-sm text-text-dark-secondary">Utilidad Total</div>
          </div>
        </div>
      )}
    </div>
  );
};
