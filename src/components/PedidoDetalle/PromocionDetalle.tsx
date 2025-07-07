/**
 * Componente para mostrar detalles de una promoción en el pedido
 */

import React from 'react';
import { PromocionEnDetalle } from '../../Interfaces/PedidoDetalle';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTag, faPercent, faGift } from '@fortawesome/free-solid-svg-icons';

interface Props {
  promocion: PromocionEnDetalle;
  cantidad: number;
  subtotal: number;
  className?: string;
}

export const PromocionDetalle: React.FC<Props> = ({ 
  promocion, 
  cantidad, 
  subtotal, 
  className = '' 
}) => {
  return (
    <div className={`bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg shadow-sm border border-purple-200 p-4 ${className}`}>
      <div className="flex items-start space-x-4">
        {/* Imagen de la promoción */}
        <div className="flex-shrink-0">
          {promocion.urlImagen ? (
            <div className="relative">
              <img
                src={promocion.urlImagen}
                alt={promocion.denominacion}
                className="w-16 h-16 object-cover rounded-lg"
                onError={(e) => {
                  e.currentTarget.src = '/placeholder-promotion.jpg';
                }}
              />
              <div className="absolute -top-2 -right-2 bg-purple-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">
                <FontAwesomeIcon icon={faPercent} />
              </div>
            </div>
          ) : (
            <div className="w-16 h-16 bg-purple-100 rounded-lg flex items-center justify-center relative">
              <FontAwesomeIcon icon={faGift} className="text-purple-500 text-2xl" />
              <div className="absolute -top-2 -right-2 bg-purple-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">
                <FontAwesomeIcon icon={faPercent} />
              </div>
            </div>
          )}
        </div>

        {/* Información de la promoción */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-2">
            <FontAwesomeIcon icon={faTag} className="text-purple-500 text-sm" />
            <span className="text-xs font-medium text-purple-600 bg-purple-100 px-2 py-1 rounded-full">
              Promoción Especial
            </span>
          </div>
          
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            {promocion.denominacion}
          </h3>
          
          {promocion.descripcion && (
            <p className="text-sm text-gray-600 mb-2 italic">
              {promocion.descripcion}
            </p>
          )}
          
          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
            <div>
              <span className="font-medium">Precio promocional:</span>
              <span className="ml-1 text-purple-600 font-bold">
                ${promocion.precioPromocional.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="font-medium">Cantidad:</span>
              <span className="ml-1">{cantidad}</span>
            </div>
          </div>
          
          <div className="mt-3 pt-3 border-t border-purple-100">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Subtotal promocional:</span>
              <span className="text-lg font-bold text-purple-600">
                ${subtotal.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Badge de ahorro si es aplicable */}
          <div className="mt-2">
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
              <FontAwesomeIcon icon={faTag} className="mr-1" />
              ¡Oferta especial aplicada!
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
