import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTag,
  faClock,
  faCalendarAlt,
  faDollarSign,
  faPercent,
  faUtensils,
  faMapMarkerAlt,
  faImage,
  faSpinner,
  faExclamationCircle,
  faInfoCircle,
  faStar,
} from '@fortawesome/free-solid-svg-icons';

import { PromocionDto, PromocionVigenteDto } from '../../Interfaces/ABM/Promocion';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { MoonLoader } from 'react-spinners';
import { formatearSoloFecha, formatearHoraSimple } from '../../Utils/DateUtils';
import { formatearPrecio } from '../../Utils/CalculosUtils';

interface PromocionesActivasProps {
  sucursalId?: string;
  limit?: number;
  showOnlyVigentes?: boolean;
  className?: string;
}

export const PromocionesActivas: React.FC<PromocionesActivasProps> = ({
  sucursalId,
  limit = 6,
  showOnlyVigentes = true,
  className = '',
}) => {
  const [promociones, setPromociones] = useState<PromocionDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPromociones = async () => {
      setIsLoading(true);
      setError(null);

      try {
        let data: PromocionDto[] = [];

        if (showOnlyVigentes) {
          // Obtener promociones vigentes (activas y dentro del rango de fecha/hora)
          const filters = sucursalId ? { sucursalId, limit } : { limit };
          data = await PromocionService.getPromocionesVigentes(filters);
        } else {
          // Obtener todas las promociones activas
          const filters = sucursalId ? { sucursalId, limit } : { limit };
          data = await PromocionService.getPromocionesActivas(filters);
        }

        setPromociones(data);
      } catch (err) {
        console.error('Error al cargar promociones:', err);
        setError('Error al cargar las promociones');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPromociones();
  }, [sucursalId, limit, showOnlyVigentes]);

  const isVigente = (promocion: PromocionDto): boolean => {
    const now = new Date();
    const fechaDesde = new Date(promocion.fechaDesde);
    const fechaHasta = new Date(promocion.fechaHasta);

    // Verificar rango de fechas
    const fechaActual = new Date();
    fechaActual.setHours(0, 0, 0, 0);
    fechaDesde.setHours(0, 0, 0, 0);
    fechaHasta.setHours(23, 59, 59, 999);

    const enRangoFecha = fechaActual >= fechaDesde && fechaActual <= fechaHasta;

    // Verificar rango de horas
    const horaActual = now.getHours() * 60 + now.getMinutes();
    const [horasDesde, minutosDesde] = promocion.horaDesde.split(':').map(Number);
    const [horasHasta, minutosHasta] = promocion.horaHasta.split(':').map(Number);
    const minutosDesdeTotal = horasDesde * 60 + minutosDesde;
    const minutosHastaTotal = horasHasta * 60 + minutosHasta;

    const enRangoHora = horaActual >= minutosDesdeTotal && horaActual <= minutosHastaTotal;

    return enRangoFecha && enRangoHora;
  };

  const calcularAhorro = (promocion: PromocionDto): number | null => {
    if (!promocion.precioPromocional || !promocion.articulos?.length) return null;

    const precioOriginal = promocion.articulos.reduce((sum, art) => sum + art.precioVenta, 0);

    if (promocion.tipoPromocion === 'PRECIO_FIJO') {
      // Para precio fijo, ahorro = precio original - precio promocional
      return precioOriginal - promocion.precioPromocional;
    } else if (promocion.tipoPromocion === 'DESCUENTO') {
      // Para descuento, calcular el ahorro del porcentaje
      const porcentajeDescuento = Math.min(100, Math.max(0, promocion.precioPromocional));
      return precioOriginal * (porcentajeDescuento / 100);
    }

    // Fallback para promociones sin tipo definido
    return precioOriginal - promocion.precioPromocional;
  };

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <MoonLoader color="#00d4ff" size={40} />
        <span className="ml-3 text-text-dark-secondary">Cargando promociones...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`rounded-lg border border-red-500/20 bg-red-500/10 p-6 text-center ${className}`}
      >
        <FontAwesomeIcon icon={faExclamationCircle} className="mb-2 text-2xl text-red-400" />
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  if (promociones.length === 0) {
    return (
      <div className={`rounded-lg bg-dark-surface p-8 text-center ${className}`}>
        <FontAwesomeIcon icon={faInfoCircle} className="mb-3 text-3xl text-text-dark-secondary" />
        <h3 className="mb-2 text-lg font-semibold text-text-dark-primary">
          No hay promociones disponibles
        </h3>
        <p className="text-text-dark-secondary">
          {showOnlyVigentes
            ? 'No hay promociones vigentes en este momento'
            : 'No hay promociones activas disponibles'}
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="mb-6">
        <h2 className="flex items-center text-2xl font-bold text-text-dark-primary">
          <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
          {showOnlyVigentes ? 'Promociones Vigentes' : 'Promociones Activas'}
        </h2>
        <p className="mt-1 text-text-dark-secondary">
          {showOnlyVigentes
            ? 'Aprovecha estas ofertas especiales disponibles ahora'
            : `${promociones.length} promociones disponibles`}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {promociones.map((promocion) => {
          const vigente = isVigente(promocion);
          const ahorro = calcularAhorro(promocion);

          return (
            <div
              key={promocion.id}
              className={`overflow-hidden rounded-xl bg-dark-surface shadow-card-dark transition-all duration-300 hover:scale-105 hover:transform hover:shadow-xl ${
                !vigente ? 'opacity-75' : ''
              }`}
            >
              {/* Imagen de la promoción */}
              <div className="relative h-48 bg-gradient-to-br from-accent-cyan/20 to-purple-500/20">
                {promocion.urlImagen ? (
                  <img
                    src={promocion.urlImagen}
                    alt={promocion.denominacion}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <FontAwesomeIcon icon={faImage} className="text-4xl text-text-dark-secondary" />
                  </div>
                )}

                {/* Badge de tipo de promoción */}
                <div className="absolute right-3 top-3">
                  <span className="rounded-full bg-accent-cyan px-3 py-1 text-sm font-semibold text-dark-primary">
                    {promocion.tipoPromocion === 'PRECIO_FIJO' ? 'Precio Fijo' : 'Descuento'}
                  </span>
                </div>

                {/* Badge de vigencia */}
                {vigente && (
                  <div className="absolute left-3 top-3">
                    <span className="flex items-center rounded-full bg-green-500 px-3 py-1 text-sm font-semibold text-white">
                      <FontAwesomeIcon icon={faStar} className="mr-1" />
                      Vigente
                    </span>
                  </div>
                )}
              </div>

              {/* Contenido de la promoción */}
              <div className="p-6">
                <h3 className="mb-2 text-xl font-bold text-text-dark-primary">
                  {promocion.denominacion}
                </h3>

                {promocion.descripcion && (
                  <p className="mb-4 line-clamp-2 text-text-dark-secondary">
                    {promocion.descripcion}
                  </p>
                )}

                {/* Precio promocional */}
                {promocion.precioPromocional && (
                  <div className="mb-4 rounded-lg bg-dark-primary p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm text-text-dark-secondary">
                          {promocion.tipoPromocion === 'DESCUENTO' ? 'Descuento' : 'Precio Promocional'}
                        </span>
                        <div className="flex items-center text-2xl font-bold text-accent-cyan">
                          {promocion.tipoPromocion === 'DESCUENTO' ? (
                            <>
                              <FontAwesomeIcon icon={faPercent} className="mr-1" />
                              {promocion.precioPromocional}%
                            </>
                          ) : (
                            <>
                              <FontAwesomeIcon icon={faDollarSign} className="mr-1" />
                              {formatearPrecio(promocion.precioPromocional)}
                            </>
                          )}
                        </div>
                      </div>
                      {ahorro && ahorro > 0 && (
                        <div className="text-right">
                          <span className="text-sm text-green-400">Ahorras</span>
                          <div className="text-lg font-semibold text-green-400">
                            ${Number(ahorro || 0).toFixed(2)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Artículos incluidos */}
                {promocion.articulos && promocion.articulos.length > 0 && (
                  <div className="mb-4">
                    <h4 className="mb-2 flex items-center text-sm font-semibold text-text-dark-secondary">
                      <FontAwesomeIcon icon={faUtensils} className="mr-2" />
                      Incluye ({promocion.articulos.length} productos)
                    </h4>
                    <div className="space-y-1">
                      {promocion.articulos.slice(0, 3).map((articulo) => (
                        <div key={articulo.id} className="flex justify-between text-sm">
                          <span className="text-text-dark-primary">{articulo.denominacion}</span>
                          <span className="text-text-dark-secondary">
                            ${Number(articulo.precioVenta || 0).toFixed(2)}
                          </span>
                        </div>
                      ))}
                      {promocion.articulos.length > 3 && (
                        <div className="text-sm text-accent-cyan">
                          +{promocion.articulos.length - 3} productos más
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Información de vigencia */}
                <div className="space-y-2 text-sm text-text-dark-secondary">
                  <div className="flex items-center">
                    <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                    <span>
                      {formatearSoloFecha(promocion.fechaDesde)} -{' '}
                      {formatearSoloFecha(promocion.fechaHasta)}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                    <span>
                      {formatearHoraSimple(promocion.horaDesde)} -{' '}
                      {formatearHoraSimple(promocion.horaHasta)}
                    </span>
                  </div>
                  {promocion.sucursal?.nombre && (
                    <div className="flex items-center">
                      <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                      <span>{promocion.sucursal.nombre}</span>
                    </div>
                  )}
                </div>

                {/* Estado de vigencia */}
                <div className="mt-4 border-t border-border-dark-subtle pt-4">
                  <div
                    className={`text-center text-sm font-medium ${
                      vigente ? 'text-green-400' : 'text-yellow-400'
                    }`}
                  >
                    {vigente ? (
                      <>
                        <FontAwesomeIcon icon={faStar} className="mr-1" />
                        ¡Disponible ahora!
                      </>
                    ) : (
                      <>
                        <FontAwesomeIcon icon={faClock} className="mr-1" />
                        Fuera del horario de vigencia
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
