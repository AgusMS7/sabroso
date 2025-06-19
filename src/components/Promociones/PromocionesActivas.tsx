import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTag,
  faClock,
  faCalendarAlt,
  faDollarSign,
  faPercentage,
  faUtensils,
  faMapMarkerAlt,
  faImage,
  faSpinner,
  faExclamationCircle,
  faInfoCircle,
  faStar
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
  className = ''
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
    const minutosDesde = horasDesde * 60 + minutosDesde;
    const minutosHasta = horasHasta * 60 + minutosHasta;
    
    const enRangoHora = horaActual >= minutosDesde && horaActual <= minutosHasta;
    
    return enRangoFecha && enRangoHora;
  };

  const calcularAhorro = (promocion: PromocionDto): number | null => {
    if (!promocion.precioPromocional || !promocion.articulos?.length) return null;
    
    const precioOriginal = promocion.articulos.reduce((sum, art) => sum + art.precioVenta, 0);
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
      <div className={`bg-red-500/10 border border-red-500/20 rounded-lg p-6 text-center ${className}`}>
        <FontAwesomeIcon icon={faExclamationCircle} className="text-red-400 text-2xl mb-2" />
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  if (promociones.length === 0) {
    return (
      <div className={`bg-dark-surface rounded-lg p-8 text-center ${className}`}>
        <FontAwesomeIcon icon={faInfoCircle} className="text-text-dark-secondary text-3xl mb-3" />
        <h3 className="text-lg font-semibold text-text-dark-primary mb-2">
          No hay promociones disponibles
        </h3>
        <p className="text-text-dark-secondary">
          {showOnlyVigentes 
            ? 'No hay promociones vigentes en este momento' 
            : 'No hay promociones activas disponibles'
          }
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-text-dark-primary flex items-center">
          <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
          {showOnlyVigentes ? 'Promociones Vigentes' : 'Promociones Activas'}
        </h2>
        <p className="text-text-dark-secondary mt-1">
          {showOnlyVigentes 
            ? 'Aprovecha estas ofertas especiales disponibles ahora'
            : `${promociones.length} promociones disponibles`
          }
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {promociones.map((promocion) => {
          const vigente = isVigente(promocion);
          const ahorro = calcularAhorro(promocion);
          
          return (
            <div
              key={promocion.id}
              className={`bg-dark-surface rounded-xl shadow-card-dark overflow-hidden transition-all duration-300 hover:shadow-xl hover:transform hover:scale-105 ${
                !vigente ? 'opacity-75' : ''
              }`}
            >
              {/* Imagen de la promoción */}
              <div className="relative h-48 bg-gradient-to-br from-accent-cyan/20 to-purple-500/20">
                {promocion.urlImagen ? (
                  <img
                    src={promocion.urlImagen}
                    alt={promocion.denominacion}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <FontAwesomeIcon icon={faImage} className="text-4xl text-text-dark-secondary" />
                  </div>
                )}
                
                {/* Badge de tipo de promoción */}
                <div className="absolute top-3 right-3">
                  <span className="bg-accent-cyan text-dark-primary px-3 py-1 rounded-full text-sm font-semibold">
                    {promocion.tipoPromocion === 'PRECIO_FIJO' ? 'Precio Fijo' : 'Descuento'}
                  </span>
                </div>

                {/* Badge de vigencia */}
                {vigente && (
                  <div className="absolute top-3 left-3">
                    <span className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center">
                      <FontAwesomeIcon icon={faStar} className="mr-1" />
                      Vigente
                    </span>
                  </div>
                )}
              </div>

              {/* Contenido de la promoción */}
              <div className="p-6">
                <h3 className="text-xl font-bold text-text-dark-primary mb-2">
                  {promocion.denominacion}
                </h3>
                
                {promocion.descripcion && (
                  <p className="text-text-dark-secondary mb-4 line-clamp-2">
                    {promocion.descripcion}
                  </p>
                )}

                {/* Precio promocional */}
                {promocion.precioPromocional && (
                  <div className="bg-dark-primary rounded-lg p-4 mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-text-dark-secondary text-sm">Precio Promocional</span>
                        <div className="text-2xl font-bold text-accent-cyan flex items-center">
                          <FontAwesomeIcon icon={faDollarSign} className="mr-1" />
                          {formatearPrecio(promocion.precioPromocional)}
                        </div>
                      </div>
                      {ahorro && ahorro > 0 && (
                        <div className="text-right">
                          <span className="text-green-400 text-sm">Ahorras</span>
                          <div className="text-lg font-semibold text-green-400">
                            ${ahorro.toFixed(2)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Artículos incluidos */}
                {promocion.articulos && promocion.articulos.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-semibold text-text-dark-secondary mb-2 flex items-center">
                      <FontAwesomeIcon icon={faUtensils} className="mr-2" />
                      Incluye ({promocion.articulos.length} productos)
                    </h4>
                    <div className="space-y-1">
                      {promocion.articulos.slice(0, 3).map((articulo) => (
                        <div key={articulo.id} className="flex justify-between text-sm">
                          <span className="text-text-dark-primary">{articulo.denominacion}</span>
                          <span className="text-text-dark-secondary">
                            ${articulo.precioVenta.toFixed(2)}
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
                      {formatearSoloFecha(promocion.fechaDesde)} - {formatearSoloFecha(promocion.fechaHasta)}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                    <span>
                      {formatearHoraSimple(promocion.horaDesde)} - {formatearHoraSimple(promocion.horaHasta)}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    <span>{promocion.sucursal.nombre}</span>
                  </div>
                </div>

                {/* Estado de vigencia */}
                <div className="mt-4 pt-4 border-t border-border-dark-subtle">
                  <div className={`text-center text-sm font-medium ${
                    vigente ? 'text-green-400' : 'text-yellow-400'
                  }`}>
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