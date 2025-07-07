/**
 * Componente para mostrar detalles de un insumo en el pedido
 */

import React from 'react';
import { InsumoEnDetalle } from '../../Interfaces/PedidoDetalle';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBoxes, faWeight } from '@fortawesome/free-solid-svg-icons';

interface Props {
  insumo: InsumoEnDetalle;
  cantidad: number;
  subtotal: number;
  className?: string;
}

export const InsumoDetalle: React.FC<Props> = ({ 
  insumo, 
  cantidad, 
  subtotal, 
  className = '' 
}) => {
  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 ${className}`}>
      <div className="flex items-start space-x-4">
        {/* Icono del insumo */}
        <div className="flex-shrink-0">
          <div className="w-16 h-16 bg-orange-50 rounded-lg flex items-center justify-center">
            <FontAwesomeIcon icon={faBoxes} className="text-orange-500 text-2xl" />
          </div>
        </div>

        {/* Información del insumo */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-2">
            <FontAwesomeIcon icon={faWeight} className="text-orange-500 text-sm" />
            <span className="text-xs font-medium text-orange-600 bg-orange-50 px-2 py-1 rounded-full">
              Insumo
            </span>
          </div>
          
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            {insumo.denominacion}
          </h3>
          
          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
            <div>
              <span className="font-medium">Precio unitario:</span>
              <span className="ml-1">${insumo.precioCompra.toFixed(2)}</span>
            </div>
            <div>
              <span className="font-medium">Cantidad:</span>
              <span className="ml-1">
                {cantidad} {insumo.unidadMedida && `(${insumo.unidadMedida})`}
              </span>
            </div>
          </div>
          
          {insumo.unidadMedida && (
            <div className="mt-2 text-sm text-gray-500">
              <FontAwesomeIcon icon={faWeight} className="mr-1" />
              Unidad de medida: {insumo.unidadMedida}
            </div>
          )}
          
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
