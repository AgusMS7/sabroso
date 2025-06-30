import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTag,
  faClock,
  faCalendarAlt,
  faDollarSign,
  faUtensils,
  faImage,
  faStar,
  faShoppingCart,
  faExclamationTriangle,
  faPercent,
} from '@fortawesome/free-solid-svg-icons';
import { PromocionProductoDto } from '../../Interfaces/ABM/Promocion';
import { formatearSoloFecha, formatearHoraSimple } from '../../Utils/DateUtils';
import { formatearPrecio } from '../../Utils/CalculosUtils';

interface TarjetaPromocionProps {
  promocion: PromocionProductoDto;
  onAgregarCarrito: (promocion: PromocionProductoDto) => void;
  className?: string;
}

export const TarjetaPromocion: React.FC<TarjetaPromocionProps> = ({
  promocion,
  onAgregarCarrito,
  className = '',
}) => {
  // Validaciones de seguridad para evitar errores
  if (!promocion) {
    return null;
  }

  const handleAgregarClick = () => {
    if (promocion.stock?.disponible) {
      onAgregarCarrito(promocion);
    }
  };

  return (
    <div
      className={`overflow-hidden rounded-xl bg-dark-surface shadow-card-dark transition-all hover:shadow-lg ${className}`}
    >
      {/* Imagen y badges */}
      <div className="relative h-48 bg-gradient-to-br from-accent-cyan/20 to-purple-500/20">
        {promocion.urlImagen ? (
          <img
            src={promocion.urlImagen}
            alt={promocion.denominacion}
            className="h-full w-full object-cover"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <FontAwesomeIcon icon={faImage} className="h-16 w-16 text-text-dark-secondary/30" />
          </div>
        )}

        {/* Badge de promoción */}
        <div className="absolute right-3 top-3">
          <span className="flex items-center rounded-full bg-gradient-to-r from-accent-cyan to-purple-500 px-3 py-1 text-sm font-semibold text-white">
            <FontAwesomeIcon icon={faTag} className="mr-1" />
            PROMOCIÓN
          </span>
        </div>

        {/* Badge de ahorro */}
        {promocion.descuento?.porcentaje > 0 && (
          <div className="absolute left-3 top-3">
            <span className="flex items-center rounded-full bg-green-500 px-3 py-1 text-sm font-semibold text-white">
              <FontAwesomeIcon icon={faPercent} className="mr-1" />
              {Math.round(promocion.descuento.porcentaje)}% OFF
            </span>
          </div>
        )}
      </div>

      {/* Contenido */}
      <div className="p-6">
        <h3 className="mb-2 text-xl font-bold text-text-dark-primary">{promocion.denominacion}</h3>

        {promocion.descripcion && (
          <p className="mb-4 line-clamp-2 text-text-dark-secondary">{promocion.descripcion}</p>
        )}

        {/* Precio y descuento */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="flex items-center text-2xl font-bold text-accent-cyan">
              <FontAwesomeIcon icon={faDollarSign} className="mr-1" />
              {formatearPrecio(promocion.precio)}
            </div>
            {promocion.precioOriginal > promocion.precio && (
              <div className="text-sm text-text-dark-secondary line-through">
                Antes: ${formatearPrecio(promocion.precioOriginal)}
              </div>
            )}
          </div>
          {promocion.descuento?.ahorro > 0 && (
            <div className="text-right">
              <span className="text-sm font-medium text-green-400">
                {promocion.descuento.mensaje}
              </span>
              <div className="text-lg font-semibold text-green-400">
                ${formatearPrecio(promocion.descuento.ahorro)}
              </div>
            </div>
          )}
        </div>

        {/* Detalles de lo que incluye */}
        <div className="mb-4">
          <h4 className="mb-2 flex items-center text-sm font-semibold text-text-dark-secondary">
            <FontAwesomeIcon icon={faUtensils} className="mr-2" />
            Incluye ({promocion.detalles?.length || 0} productos)
          </h4>
          <div className="space-y-1">
            {promocion.detalles?.slice(0, 3).map((detalle, index) => (
              <div key={index} className="flex justify-between text-sm">
                <span className="text-text-dark-primary">
                  {detalle.cantidad}x {detalle.articulo}
                </span>
              </div>
            ))}
            {(promocion.detalles?.length || 0) > 3 && (
              <div className="text-sm text-accent-cyan">
                +{(promocion.detalles?.length || 0) - 3} productos más
              </div>
            )}
          </div>
        </div>

        {/* Vigencia */}
        <div className="mb-4 space-y-1">
          <div className="flex items-center text-xs text-text-dark-secondary">
            <FontAwesomeIcon icon={faCalendarAlt} className="mr-1" />
            <span>
              {promocion.vigencia?.fechaDesde && promocion.vigencia?.fechaHasta ? (
                <>
                  {formatearSoloFecha(promocion.vigencia.fechaDesde)} -{' '}
                  {formatearSoloFecha(promocion.vigencia.fechaHasta)}
                </>
              ) : (
                'Sin fecha definida'
              )}
            </span>
          </div>
          <div className="flex items-center text-xs text-text-dark-secondary">
            <FontAwesomeIcon icon={faClock} className="mr-1" />
            <span>
              {promocion.vigencia?.horaDesde && promocion.vigencia?.horaHasta ? (
                <>
                  {formatearHoraSimple(promocion.vigencia.horaDesde)} -{' '}
                  {formatearHoraSimple(promocion.vigencia.horaHasta)}
                </>
              ) : (
                'Sin hora definida'
              )}
            </span>
          </div>
        </div>

        {/* Stock y botón de agregar */}
        <div className="border-t border-border-dark-subtle pt-4">
          {!promocion.stock?.disponible ? (
            <div className="text-center">
              <div className="mb-2 text-sm font-medium text-orange-400">
                <FontAwesomeIcon icon={faExclamationTriangle} className="mr-1" />
                Promoción no disponible
              </div>
              {promocion.stock?.articulosSinStock?.length > 0 && (
                <div className="text-xs text-text-dark-secondary">
                  Sin stock: {promocion.stock.articulosSinStock.join(', ')}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="text-center text-sm text-text-dark-secondary">
                Stock disponible: {promocion.stock?.cantidad || 0} promociones
              </div>
              <button
                onClick={handleAgregarClick}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 py-3 font-semibold text-dark-primary transition-all hover:bg-accent-cyan-hover"
              >
                <FontAwesomeIcon icon={faShoppingCart} />
                <span>Agregar al carrito</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
