/**
 * Componente para mostrar detalles de un artículo manufacturado en el pedido
 */

import React from 'react';
import { ArticuloEnDetalle } from '../../Interfaces/PedidoDetalle';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCog, faImage } from '@fortawesome/free-solid-svg-icons';

interface Props {
  articulo: ArticuloEnDetalle;
  cantidad: number;
  subtotal: number;
  className?: string;
}

export const ArticuloManufacturadoDetalle: React.FC<Props> = ({ 
  articulo, 
  cantidad, 
  subtotal, 
  className = '' 
}) => {
  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 ${className}`}>
      <div className="flex items-start space-x-4">
        {/* Imagen del producto */}
        <div className="flex-shrink-0">
          {articulo.urlImagen ? (
            <img
              src={articulo.urlImagen}
              alt={articulo.denominacion}
              className="w-16 h-16 object-cover rounded-lg"
              onError={(e) => {
                e.currentTarget.src = '/placeholder-food.jpg';
              }}
            />
          ) : (
            <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
              <FontAwesomeIcon icon={faImage} className="text-gray-400 text-xl" />
            </div>
          )}
        </div>

        {/* Información del producto */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-2">
            <FontAwesomeIcon icon={faCog} className="text-blue-500 text-sm" />
            <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
              Artículo Manufacturado
            </span>
          </div>
          
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            {articulo.denominacion}
          </h3>
          
          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
            <div>
              <span className="font-medium">Precio unitario:</span>
              <span className="ml-1">${articulo.precioVenta.toFixed(2)}</span>
            </div>
            <div>
              <span className="font-medium">Cantidad:</span>
              <span className="ml-1">{cantidad}</span>
            </div>
          </div>
          
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Subtotal:</span>
              <span className="text-lg font-bold text-gray-900">
                ${subtotal.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
