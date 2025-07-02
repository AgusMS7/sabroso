import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faGift,
  faTag,
  faPlus,
  faMinus,
  faTrash,
  faPercent,
  faInfoCircle,
  faCalendarDays,
} from '@fortawesome/free-solid-svg-icons';
import { useCart } from '../../context/CarritoProvider';
import { PromocionDto } from '../../Interfaces/ABM/Promocion';
import { formatearSoloFecha } from '../../Utils/DateUtils';

interface CarritoPromocionItemProps {
  item: {
    tipo: 'PROMOCION';
    idPromocion: string;
    cantidad: number;
    esPromocion: boolean;
    promocion: PromocionDto;
    precioUnitario: number;
    idArticuloManufacturado?: string; // Para compatibilidad
  };
  isEditing?: boolean;
  onToggleEdit?: () => void;
}

export const CarritoPromocionItem: React.FC<CarritoPromocionItemProps> = ({
  item,
  isEditing = false,
  onToggleEdit,
}) => {
  const { updateQuantity, removeFromCart } = useCart();

  const handleIncrement = () => {
    updateQuantity(item.idArticuloManufacturado || `promo-${item.idPromocion}`, item.cantidad + 1);
  };

  const handleDecrement = () => {
    if (item.cantidad > 1) {
      updateQuantity(
        item.idArticuloManufacturado || `promo-${item.idPromocion}`,
        item.cantidad - 1
      );
    }
  };

  const handleRemove = () => {
    removeFromCart(item.idArticuloManufacturado || `promo-${item.idPromocion}`);
  };

  const formatearPrecio = (precio: number) => {
    return precio.toLocaleString('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  };

  const subtotal = item.cantidad * item.precioUnitario;

  return (
    <div className="group relative flex flex-col items-start gap-4 rounded-2xl border border-red-200/50 bg-gradient-to-r from-red-50/80 to-pink-50/80 p-4 transition-all duration-300 hover:shadow-lg hover:shadow-red-100/50 sm:flex-row">
      {/* Badge de promoción */}
      <div className="absolute -left-2 -top-2 rounded-full bg-gradient-to-r from-red-500 to-pink-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
        <FontAwesomeIcon icon={faGift} className="mr-1" />
        PROMOCIÓN
      </div>

      {/* Imagen de la promoción */}
      <div className="relative flex-shrink-0">
        <div className="h-20 w-20 overflow-hidden rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 shadow-sm sm:h-24 sm:w-24">
          <img
            src={item.promocion.urlImagen || '/promocion-placeholder.jpg'}
            alt={item.promocion.denominacion}
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/promocion-placeholder.jpg';
            }}
          />
        </div>
      </div>

      {/* Información de la promoción */}
      <div className="min-w-0 flex-grow">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-grow">
            <h3 className="mb-1 flex items-center gap-2 text-base font-semibold leading-tight text-gray-900 sm:text-lg">
              <FontAwesomeIcon icon={faTag} className="text-sm text-red-500" />
              {item.promocion.denominacion}
            </h3>

            {item.promocion.descripcion && (
              <p className="mb-2 line-clamp-2 text-sm text-gray-600">
                {item.promocion.descripcion}
              </p>
            )}

            {/* Información adicional de la promoción */}
            <div className="space-y-1">
              {item.promocion.tipoPromocion === 'DESCUENTO' && (
                <div className="flex items-center gap-1 text-xs text-green-600">
                  <FontAwesomeIcon icon={faPercent} />
                  <span className="font-medium">Descuento especial aplicado</span>
                </div>
              )}

              <div className="flex items-center gap-1 text-xs text-gray-500">
                <FontAwesomeIcon icon={faCalendarDays} />
                <span>Válida hasta: {formatearSoloFecha(item.promocion.fechaHasta)}</span>
              </div>

              {/* Productos incluidos en la promoción */}
              {item.promocion.promocionDetalles && item.promocion.promocionDetalles.length > 0 && (
                <div className="mt-2">
                  <div className="mb-1 flex items-center gap-1 text-xs text-gray-700">
                    <FontAwesomeIcon icon={faInfoCircle} />
                    <span className="font-medium">Incluye:</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {item.promocion.promocionDetalles.slice(0, 3).map((detalle, index) => (
                      <span
                        key={index}
                        className="rounded-md bg-red-100 px-2 py-1 text-xs text-red-700"
                      >
                        {detalle.cantidad}x{' '}
                        {detalle.articuloManufacturado?.denominacion ||
                          detalle.articulo?.denominacion ||
                          'Producto'}
                      </span>
                    ))}
                    {item.promocion.promocionDetalles.length > 3 && (
                      <span className="text-xs text-gray-500">
                        +{item.promocion.promocionDetalles.length - 3} más...
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Precio y controles */}
          <div className="flex flex-col items-end gap-3">
            <div className="text-right">
              <div className="mb-1 text-lg font-bold text-red-600">
                {formatearPrecio(item.precioUnitario)}
              </div>
              <div className="text-sm text-gray-500">por promoción</div>
            </div>

            {/* Controles de cantidad */}
            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <button
                    onClick={handleDecrement}
                    disabled={item.cantidad <= 1}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-600 transition-colors hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FontAwesomeIcon icon={faMinus} className="text-xs" />
                  </button>

                  <span className="min-w-[2rem] text-center text-lg font-semibold text-gray-900">
                    {item.cantidad}
                  </span>

                  <button
                    onClick={handleIncrement}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-600 transition-colors hover:bg-red-200"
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
                      className="text-sm font-medium text-red-600 transition-colors hover:text-red-700"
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
              <div className="text-xl font-bold text-red-600">{formatearPrecio(subtotal)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
