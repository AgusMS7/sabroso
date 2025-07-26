import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTag,
  faClock,
  faUtensils,
  faShoppingCart,
  faExclamationTriangle,
  faPercent,
  faFire,
  faGift,
  faStar,
  faArrowDown
} from '@fortawesome/free-solid-svg-icons';
import { PromocionProductoDto } from '../../Interfaces/ABM/Promocion';
import { formatearPrecioSimple } from '../../Utils/CalculosUtils';
import { 
  calcularTiempoRestante, 
  getColorTiempoRestante, 
  getBgColorTiempoRestante,
  esPromocionVigente
} from '../../Utils/PromocionUtils';

interface TarjetaPromocionClienteProps {
  promocion: PromocionProductoDto;
  onAgregarCarrito: (promocion: PromocionProductoDto) => void;
  className?: string;
}

export const TarjetaPromocionCliente: React.FC<TarjetaPromocionClienteProps> = ({
  promocion,
  onAgregarCarrito,
  className = '',
}) => {
  // Validaciones de seguridad
  if (!promocion) {
    return null;
  }

  // Calcular tiempo restante
  const tiempoRestante = calcularTiempoRestante(
    promocion.vigencia?.fechaHasta || '', 
    promocion.vigencia?.horaHasta
  );

  // Verificar si la promoción está vigente
  const esVigente = esPromocionVigente(
    promocion.vigencia?.fechaDesde || '',
    promocion.vigencia?.fechaHasta || '',
    promocion.vigencia?.horaDesde,
    promocion.vigencia?.horaHasta
  );

  const handleAgregarClick = () => {
    if (promocion.stock?.disponible && esVigente && !tiempoRestante.haExpirado) {
      onAgregarCarrito(promocion);
    }
  };

  const estaDisponible = promocion.stock?.disponible && esVigente && !tiempoRestante.haExpirado;

  // Calcular descuento si hay precio original
  const porcentajeDescuento = promocion.precioOriginal > promocion.precio
    ? Math.round(((promocion.precioOriginal - promocion.precio) / promocion.precioOriginal) * 100)
    : 0;

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br from-dark-surface to-dark-hover shadow-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl ${className}`}
    >
      {/* Imagen y badges superiores */}
      <div className="relative h-56 overflow-hidden">
        <img
          src={promocion.urlImagen || '/placeholder-promocion.svg'}
          alt={promocion.denominacion}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.onerror = null;
            target.src = '/placeholder-promocion.svg';
          }}
        />

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30" />

        {/* Badge de promoción principal */}
        <div className="absolute left-4 top-4">
          <span className="flex items-center rounded-full bg-gradient-to-r from-accent-cyan to-purple-500 px-3 py-1.5 text-sm font-bold text-white shadow-lg">
            <FontAwesomeIcon icon={faGift} className="mr-1.5" />
            PROMOCIÓN
          </span>
        </div>

        {/* Badge de descuento */}
        {porcentajeDescuento > 0 && (
          <div className="absolute right-4 top-4">
            <div className="flex items-center rounded-full bg-red-500 px-3 py-1.5 text-sm font-bold text-white shadow-lg">
              <FontAwesomeIcon icon={faPercent} className="mr-1" />
              {porcentajeDescuento}% OFF
            </div>
          </div>
        )}

        {/* Badge de tiempo restante */}
        <div className="absolute bottom-4 left-4">
          <div className={`flex items-center rounded-full border px-3 py-1.5 text-sm font-medium backdrop-blur-sm ${getBgColorTiempoRestante(tiempoRestante)} ${getColorTiempoRestante(tiempoRestante)}`}>
            <FontAwesomeIcon 
              icon={tiempoRestante.esUrgente ? faFire : faClock} 
              className={`mr-1.5 ${tiempoRestante.esUrgente ? 'animate-pulse' : ''}`} 
            />
            {tiempoRestante.haExpirado ? 'Expirada' : `Quedan ${tiempoRestante.textoCompleto}`}
          </div>
        </div>
      </div>

      {/* Contenido principal */}
      <div className="p-6">
        {/* Título */}
        <h3 className="mb-3 text-xl font-bold text-text-dark-primary line-clamp-2 group-hover:text-accent-cyan transition-colors">
          {promocion.denominacion}
        </h3>

        {/* Descripción */}
        {promocion.descripcion && (
          <p className="mb-4 text-sm text-text-dark-secondary line-clamp-2">
            {promocion.descripcion}
          </p>
        )}

        {/* Precio destacado */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            {/* Precio principal */}
            <div className="flex items-baseline">
              <span className="text-3xl font-black text-accent-cyan">
                ${formatearPrecioSimple(promocion.precio)}
              </span>
              {porcentajeDescuento > 0 && (
                <div className="ml-3 flex flex-col">
                  <span className="text-sm text-text-dark-secondary line-through">
                    ${formatearPrecioSimple(promocion.precioOriginal)}
                  </span>
                  <span className="text-sm font-semibold text-green-400">
                    Ahorras ${formatearPrecioSimple(promocion.precioOriginal - promocion.precio)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Lo que incluye */}
        <div className="mb-6 rounded-lg bg-dark-primary/50 p-4">
          <h4 className="mb-3 flex items-center text-sm font-semibold text-accent-cyan">
            <FontAwesomeIcon icon={faUtensils} className="mr-2" />
            Incluye ({promocion.detalles?.length || 0} productos)
          </h4>
          <div className="space-y-2">
            {promocion.detalles?.slice(0, 3).map((detalle, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <span className="flex items-center text-text-dark-primary">
                  <FontAwesomeIcon icon={faStar} className="mr-2 text-yellow-400 text-xs" />
                  {detalle.cantidad}x {detalle.articulo}
                </span>
              </div>
            ))}
            {(promocion.detalles?.length || 0) > 3 && (
              <div className="text-sm font-medium text-accent-cyan">
                <FontAwesomeIcon icon={faArrowDown} className="mr-1" />
                +{(promocion.detalles?.length || 0) - 3} productos más
              </div>
            )}
          </div>
        </div>

        {/* Botón de acción */}
        <div className="space-y-3">
          {!estaDisponible ? (
            <div className="text-center">
              <div className="mb-2 flex items-center justify-center rounded-lg bg-red-500/20 py-3 text-red-400 font-medium">
                <FontAwesomeIcon icon={faExclamationTriangle} className="mr-2" />
                {tiempoRestante.haExpirado 
                  ? 'Promoción expirada' 
                  : !esVigente 
                    ? 'Promoción no vigente'
                    : 'Sin stock disponible'
                }
              </div>
              {promocion.stock?.articulosSinStock?.length > 0 && (
                <div className="text-xs text-text-dark-secondary">
                  Sin stock: {promocion.stock.articulosSinStock.slice(0, 2).join(', ')}
                  {promocion.stock.articulosSinStock.length > 2 && ` y ${promocion.stock.articulosSinStock.length - 2} más`}
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={handleAgregarClick}
              className="group/btn flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-accent-cyan to-purple-500 py-4 font-bold text-white transition-all duration-300 hover:from-accent-cyan-hover hover:to-purple-600 hover:shadow-lg transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <FontAwesomeIcon 
                icon={faShoppingCart} 
                className="transition-transform group-hover/btn:rotate-12"
              />
              <span>¡Agregar al carrito!</span>
            </button>
          )}
        </div>

        {/* Tiempo restante destacado si es urgente */}
        {tiempoRestante.esUrgente && !tiempoRestante.haExpirado && (
          <div className="mt-3 text-center">
            <div className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${tiempoRestante.esMuyUrgente ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-yellow-500/20 text-yellow-400'}`}>
              <FontAwesomeIcon icon={faFire} className="mr-1" />
              ¡Últimas {tiempoRestante.textoCompleto}!
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
