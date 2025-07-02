import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUtensils, faPlus, faMinus, faTrash, faClock } from '@fortawesome/free-solid-svg-icons';
import { useCart } from '../../context/CarritoProvider';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';

interface CarritoProductoItemProps {
  item: {
    idArticuloManufacturado: string;
    cantidad: number;
    producto: ArticuloManufacturado;
  };
  isEditing?: boolean;
  onToggleEdit?: () => void;
}

export const CarritoProductoItem: React.FC<CarritoProductoItemProps> = ({
  item,
  isEditing = false,
  onToggleEdit,
}) => {
  const { updateQuantity, removeFromCart } = useCart();

  const handleIncrement = () => {
    updateQuantity(item.idArticuloManufacturado, item.cantidad + 1);
  };

  const handleDecrement = () => {
    if (item.cantidad > 1) {
      updateQuantity(item.idArticuloManufacturado, item.cantidad - 1);
    }
  };

  const handleRemove = () => {
    removeFromCart(item.idArticuloManufacturado);
  };

  const formatearPrecio = (precio: number) => {
    return precio.toLocaleString('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  };

  const subtotal = item.cantidad * (item.producto.precioVenta || 0);

  return (
    <div className="group relative flex flex-col items-start gap-4 rounded-2xl border border-gray-200/50 bg-white/80 p-4 transition-all duration-300 hover:shadow-lg hover:shadow-gray-100/50 sm:flex-row">
      {/* Imagen del producto */}
      <div className="relative flex-shrink-0">
        <div className="h-20 w-20 overflow-hidden rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 shadow-sm sm:h-24 sm:w-24">
          <img
            src={item.producto.urlImagen || '/burga.jpg'}
            alt={item.producto.denominacion}
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/burga.jpg';
            }}
          />
        </div>
      </div>

      {/* Información del producto */}
      <div className="min-w-0 flex-grow">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-grow">
            <h3 className="mb-1 flex items-center gap-2 text-base font-semibold leading-tight text-gray-900 sm:text-lg">
              <FontAwesomeIcon icon={faUtensils} className="text-sm text-amber-500" />
              {item.producto.denominacion}
            </h3>

            {item.producto.descripcion && (
              <p className="mb-2 line-clamp-2 text-sm text-gray-600">{item.producto.descripcion}</p>
            )}

            {/* Información adicional del producto */}
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <FontAwesomeIcon icon={faClock} />
                <span>Tiempo de preparación: {item.producto.tiempoEstimadoCocina || 15} min</span>
              </div>
            </div>
          </div>

          {/* Precio y controles */}
          <div className="flex flex-col items-end gap-3">
            <div className="text-right">
              <div className="mb-1 text-lg font-bold text-gray-900">
                {formatearPrecio(item.producto.precioVenta || 0)}
              </div>
              <div className="text-sm text-gray-500">por unidad</div>
            </div>

            {/* Controles de cantidad */}
            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <button
                    onClick={handleDecrement}
                    disabled={item.cantidad <= 1}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-600 transition-colors hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FontAwesomeIcon icon={faMinus} className="text-xs" />
                  </button>

                  <span className="min-w-[2rem] text-center text-lg font-semibold text-gray-900">
                    {item.cantidad}
                  </span>

                  <button
                    onClick={handleIncrement}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-600 transition-colors hover:bg-amber-200"
                  >
                    <FontAwesomeIcon icon={faPlus} className="text-xs" />
                  </button>

                  <button
                    onClick={handleRemove}
                    className="ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-red-100 hover:text-red-600"
                  >
                    <FontAwesomeIcon icon={faTrash} className="text-xs" />
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-white px-3 py-1 text-lg font-semibold text-gray-900 shadow-sm">
                    {item.cantidad}
                  </span>
                  {onToggleEdit && (
                    <button
                      onClick={onToggleEdit}
                      className="text-sm font-medium text-amber-600 transition-colors hover:text-amber-700"
                    >
                      Editar
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Subtotal */}
            <div className="text-right">
              <div className="mb-1 text-sm text-gray-500">Subtotal</div>
              <div className="text-xl font-bold text-gray-900">{formatearPrecio(subtotal)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
