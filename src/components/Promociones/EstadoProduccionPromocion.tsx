import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheckCircle,
  faExclamationTriangle,
  faTimesCircle,
  faSpinner,
  faBox,
  faCog,
  faInfoCircle,
  faWarning,
  faShoppingCart,
} from '@fortawesome/free-solid-svg-icons';
import PromocionProductionService, {
  VerificacionProduccionDto,
} from '../../API/Services/PromocionProductionService';
import { Button } from '../Botones/Button';
import { MoonLoader } from 'react-spinners';

interface EstadoProduccionPromocionProps {
  promocionId: string;
  onEstadoCambiado?: (esViable: boolean) => void;
  showDetailed?: boolean;
  className?: string;
}

export const EstadoProduccionPromocion: React.FC<EstadoProduccionPromocionProps> = ({
  promocionId,
  onEstadoCambiado,
  showDetailed = false,
  className = '',
}) => {
  const [verificacion, setVerificacion] = useState<VerificacionProduccionDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mostrarDetalles, setMostrarDetalles] = useState(showDetailed);

  useEffect(() => {
    if (promocionId) {
      verificarProduccion();
    }
  }, [promocionId]);

  useEffect(() => {
    if (verificacion && onEstadoCambiado) {
      onEstadoCambiado(verificacion.esViable);
    }
  }, [verificacion, onEstadoCambiado]);

  const verificarProduccion = async () => {
    if (!promocionId) {
      setError('ID de promoción no válido');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const resultado = await PromocionProductionService.verificarViabilidadProduccion(promocionId);
      setVerificacion(resultado);
    } catch (err: any) {
      // Si el endpoint no existe (404), mostrar mensaje más amigable
      if (err.response?.status === 404) {
        setError('Funcionalidad de verificación no disponible');
      } else {
        setError('Error al verificar el estado de producción');
      }
      console.error('Error verificando producción:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleDetalles = () => {
    setMostrarDetalles(!mostrarDetalles);
  };

  if (isLoading) {
    return (
      <div className={`flex items-center space-x-2 text-text-dark-secondary ${className}`}>
        <MoonLoader size={16} color="#00E0FF" />
        <span className="text-sm">Verificando producción...</span>
      </div>
    );
  }

  if (error || !verificacion) {
    return (
      <div className={`flex items-center space-x-2 text-red-400 ${className}`}>
        <FontAwesomeIcon icon={faTimesCircle} />
        <span className="text-sm">{error || 'Error desconocido'}</span>
        <Button
          type="button"
          content="Reintentar"
          callback={verificarProduccion}
          className="bg-dark-hover hover:bg-dark-hover-strong px-2 py-1 text-xs"
        />
      </div>
    );
  }

  const problemasFormateados = PromocionProductionService.formatProblemasProduccion(verificacion);

  // Vista compacta
  if (!mostrarDetalles) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        {verificacion.esViable ? (
          <div className="flex items-center space-x-2 text-green-400">
            <FontAwesomeIcon icon={faCheckCircle} />
            <span className="text-sm font-medium">Producible</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2 text-red-400">
            <FontAwesomeIcon icon={faExclamationTriangle} />
            <span className="text-sm font-medium">No producible</span>
          </div>
        )}

        {showDetailed && (
          <Button
            type="button"
            content={mostrarDetalles ? 'Ocultar' : 'Ver detalles'}
            callback={toggleDetalles}
            className="bg-dark-hover hover:bg-dark-hover-strong px-2 py-1 text-xs text-accent-cyan"
          />
        )}
      </div>
    );
  }

  // Vista detallada
  return (
    <div className={`space-y-4 ${className}`}>
      {/* Estado general */}
      <div
        className={`flex items-start space-x-3 rounded-lg p-4 ${
          verificacion.esViable
            ? 'border border-green-500/20 bg-green-500/10'
            : 'border border-red-500/20 bg-red-500/10'
        }`}
      >
        <FontAwesomeIcon
          icon={verificacion.esViable ? faCheckCircle : faExclamationTriangle}
          className={`mt-1 ${verificacion.esViable ? 'text-green-400' : 'text-red-400'}`}
        />
        <div className="flex-1">
          <h4
            className={`font-semibold ${verificacion.esViable ? 'text-green-400' : 'text-red-400'}`}
          >
            Estado de Producción
          </h4>
          <p className="mt-1 text-sm text-text-dark-secondary">{verificacion.mensaje}</p>
        </div>
        <Button
          type="button"
          content={mostrarDetalles ? 'Ocultar' : 'Ver detalles'}
          callback={toggleDetalles}
          className="bg-dark-hover hover:bg-dark-hover-strong px-3 py-1 text-xs text-accent-cyan"
        />
      </div>

      {/* Detalles por producto */}
      {mostrarDetalles && verificacion.detalles.length > 0 && (
        <div className="space-y-3">
          <h5 className="flex items-center text-sm font-semibold text-text-dark-primary">
            <FontAwesomeIcon icon={faBox} className="mr-2 text-accent-cyan" />
            Detalles por Producto
          </h5>

          {verificacion.detalles.map((detalle, index) => (
            <div
              key={index}
              className={`rounded-lg border p-3 ${
                detalle.puedeSerFabricado && detalle.maxProduccion >= detalle.cantidad
                  ? 'border-green-500/20 bg-green-500/5'
                  : 'border-red-500/20 bg-red-500/5'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h6 className="font-medium text-text-dark-primary">{detalle.articulo}</h6>
                  <div className="mt-1 space-y-1 text-sm text-text-dark-secondary">
                    <div>
                      Cantidad requerida: <span className="font-medium">{detalle.cantidad}</span>
                    </div>
                    <div>
                      Máxima producción:{' '}
                      <span className="font-medium">{detalle.maxProduccion}</span>
                    </div>
                  </div>

                  {/* Insumos limitantes */}
                  {detalle.insumosLimitantes.length > 0 && (
                    <div className="mt-2">
                      <div className="flex items-center text-xs text-orange-400">
                        <FontAwesomeIcon icon={faWarning} className="mr-1" />
                        Insumos limitantes:
                      </div>
                      <div className="mt-1 text-xs text-text-dark-secondary">
                        {detalle.insumosLimitantes.join(', ')}
                      </div>
                    </div>
                  )}
                </div>

                <div className="ml-3">
                  <FontAwesomeIcon
                    icon={
                      detalle.puedeSerFabricado && detalle.maxProduccion >= detalle.cantidad
                        ? faCheckCircle
                        : faTimesCircle
                    }
                    className={
                      detalle.puedeSerFabricado && detalle.maxProduccion >= detalle.cantidad
                        ? 'text-green-400'
                        : 'text-red-400'
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Problemas y soluciones */}
      {mostrarDetalles &&
        !verificacion.esViable &&
        problemasFormateados.detallesPorProducto.length > 0 && (
          <div className="space-y-3">
            <h5 className="flex items-center text-sm font-semibold text-text-dark-primary">
              <FontAwesomeIcon icon={faCog} className="mr-2 text-accent-cyan" />
              Soluciones Sugeridas
            </h5>

            {problemasFormateados.detallesPorProducto.map((problema, index) => (
              <div
                key={index}
                className="rounded-lg border border-orange-500/20 bg-orange-500/5 p-3"
              >
                <h6 className="mb-2 font-medium text-orange-400">{problema.producto}</h6>
                <div className="space-y-2 text-sm">
                  {problema.solucionesSugeridas.map((solucion, idx) => (
                    <div key={idx} className="flex items-start space-x-2">
                      <FontAwesomeIcon
                        icon={faShoppingCart}
                        className="mt-0.5 text-xs text-accent-cyan"
                      />
                      <span className="text-text-dark-secondary">{solucion}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

      {/* Botón de actualizar */}
      <div className="flex justify-end">
        <Button
          type="button"
          content={
            <>
              <FontAwesomeIcon icon={faSpinner} className="mr-2" />
              Verificar nuevamente
            </>
          }
          callback={verificarProduccion}
          className="bg-accent-cyan px-4 py-2 text-sm text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    </div>
  );
};

export default EstadoProduccionPromocion;
