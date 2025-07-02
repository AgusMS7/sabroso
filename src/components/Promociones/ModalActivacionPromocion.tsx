import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTimes,
  faExclamationTriangle,
  faCheckCircle,
  faSpinner,
  faBox,
  faShoppingCart,
  faWarning,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '../Botones/Button';
import PromocionProductionService, {
  VerificacionProduccionDto,
} from '../../API/Services/PromocionProductionService';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { MoonLoader } from 'react-spinners';

interface ModalActivacionPromocionProps {
  isOpen: boolean;
  onClose: () => void;
  promocionId: string;
  promocionNombre: string;
  onActivacionExitosa?: () => void;
}

export const ModalActivacionPromocion: React.FC<ModalActivacionPromocionProps> = ({
  isOpen,
  onClose,
  promocionId,
  promocionNombre,
  onActivacionExitosa,
}) => {
  const [verificacion, setVerificacion] = useState<VerificacionProduccionDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mostrandoVerificacion, setMostrandoVerificacion] = useState(false);

  React.useEffect(() => {
    if (isOpen && promocionId) {
      verificarYActivar();
    }
  }, [isOpen, promocionId]);

  const verificarYActivar = async () => {
    if (!promocionId) {
      setError('ID de promoción no válido');
      return;
    }

    setIsLoading(true);
    setError(null);
    setMostrandoVerificacion(false);

    try {
      const resultado = await PromocionProductionService.activarPromocionConVerificacion(
        promocionId
      );

      if (resultado.success) {
        // Activación exitosa
        if (onActivacionExitosa) {
          onActivacionExitosa();
        }
        onClose();
      } else {
        // No se pudo activar por problemas de producción
        setVerificacion(resultado.verificacion || null);
        setError(resultado.error || 'No se puede activar la promoción');
        setMostrandoVerificacion(true);
      }
    } catch (err: any) {
      // Si el endpoint no existe, mostrar mensaje específico
      if (err.response?.status === 404) {
        setError(
          'El sistema de verificación de producción no está disponible. La promoción se activará sin verificación.'
        );
        // Intentar activación directa como fallback
        try {
          await PromocionService.activatePromocion(promocionId);
          if (onActivacionExitosa) {
            onActivacionExitosa();
          }
          onClose();
        } catch (activationError) {
          setError('Error al activar la promoción');
        }
      } else {
        setError('Error al intentar activar la promoción');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const forzarActivacion = async () => {
    // Para implementar en el futuro si se permite activación forzada
    console.log('Activación forzada no implementada');
  };

  const handleClose = () => {
    setVerificacion(null);
    setError(null);
    setMostrandoVerificacion(false);
    onClose();
  };

  if (!isOpen) return null;

  const problemasFormateados = verificacion
    ? PromocionProductionService.formatProblemasProduccion(verificacion)
    : { problemasGenerales: [], detallesPorProducto: [] };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />

      {/* Modal */}
      <div className="relative mx-4 max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-xl bg-dark-surface shadow-card-dark">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-dark-subtle p-6">
          <h3 className="text-xl font-bold text-text-dark-primary">Activar Promoción</h3>
          <Button
            type="button"
            content={<FontAwesomeIcon icon={faTimes} />}
            callback={handleClose}
            className="hover:bg-dark-hover rounded-lg p-2 text-text-dark-secondary"
          />
        </div>

        {/* Content */}
        <div className="max-h-96 overflow-y-auto p-6">
          {isLoading && !mostrandoVerificacion && (
            <div className="flex flex-col items-center space-y-4 py-8">
              <MoonLoader size={40} color="#00E0FF" />
              <div className="text-center">
                <p className="font-medium text-text-dark-primary">
                  Verificando disponibilidad de producción...
                </p>
                <p className="mt-1 text-sm text-text-dark-secondary">{promocionNombre}</p>
              </div>
            </div>
          )}

          {error && mostrandoVerificacion && verificacion && (
            <div className="space-y-6">
              {/* Error principal */}
              <div className="flex items-start space-x-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4">
                <FontAwesomeIcon icon={faExclamationTriangle} className="mt-1 text-red-400" />
                <div className="flex-1">
                  <h4 className="mb-2 font-semibold text-red-400">
                    No se puede activar la promoción
                  </h4>
                  <p className="text-sm text-text-dark-secondary">
                    <strong>{promocionNombre}</strong> no puede ser activada debido a problemas de
                    disponibilidad de producción.
                  </p>
                </div>
              </div>

              {/* Mensaje detallado */}
              {verificacion.mensaje && (
                <div className="rounded-lg border border-orange-500/20 bg-orange-500/10 p-4">
                  <p className="text-text-dark-primary">{verificacion.mensaje}</p>
                </div>
              )}

              {/* Detalles por producto */}
              {verificacion.detalles.length > 0 && (
                <div className="space-y-4">
                  <h5 className="flex items-center text-lg font-semibold text-text-dark-primary">
                    <FontAwesomeIcon icon={faBox} className="mr-2 text-accent-cyan" />
                    Detalles por Producto
                  </h5>

                  {verificacion.detalles.map((detalle, index) => (
                    <div
                      key={index}
                      className={`rounded-lg border p-4 ${
                        detalle.puedeSerFabricado && detalle.maxProduccion >= detalle.cantidad
                          ? 'border-green-500/20 bg-green-500/5'
                          : 'border-red-500/20 bg-red-500/5'
                      }`}
                    >
                      <div className="mb-3 flex items-start justify-between">
                        <h6 className="text-lg font-medium text-text-dark-primary">
                          {detalle.articulo}
                        </h6>
                        <FontAwesomeIcon
                          icon={
                            detalle.puedeSerFabricado && detalle.maxProduccion >= detalle.cantidad
                              ? faCheckCircle
                              : faExclamationTriangle
                          }
                          className={
                            detalle.puedeSerFabricado && detalle.maxProduccion >= detalle.cantidad
                              ? 'text-green-400'
                              : 'text-red-400'
                          }
                          size="lg"
                        />
                      </div>

                      <div className="mb-3 grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-text-dark-secondary">Cantidad requerida:</span>
                          <div className="font-semibold text-text-dark-primary">
                            {detalle.cantidad} unidades
                          </div>
                        </div>
                        <div>
                          <span className="text-text-dark-secondary">Máxima producción:</span>
                          <div
                            className={`font-semibold ${
                              detalle.maxProduccion >= detalle.cantidad
                                ? 'text-green-400'
                                : 'text-red-400'
                            }`}
                          >
                            {detalle.maxProduccion} unidades
                          </div>
                        </div>
                      </div>

                      {detalle.insumosLimitantes.length > 0 && (
                        <div className="mt-3 rounded-lg border border-orange-500/20 bg-orange-500/10 p-3">
                          <div className="mb-2 flex items-center text-orange-400">
                            <FontAwesomeIcon icon={faWarning} className="mr-2" />
                            <span className="font-medium">Insumos que limitan la producción:</span>
                          </div>
                          <ul className="space-y-1 text-sm text-text-dark-secondary">
                            {detalle.insumosLimitantes.map((insumo, idx) => (
                              <li key={idx} className="flex items-center">
                                <span className="mr-2 h-2 w-2 rounded-full bg-orange-400"></span>
                                {insumo}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Soluciones sugeridas */}
              {problemasFormateados.detallesPorProducto.length > 0 && (
                <div className="space-y-4">
                  <h5 className="flex items-center text-lg font-semibold text-text-dark-primary">
                    <FontAwesomeIcon icon={faShoppingCart} className="mr-2 text-accent-cyan" />
                    Soluciones Sugeridas
                  </h5>

                  <div className="space-y-3">
                    {problemasFormateados.detallesPorProducto.map((problema, index) => (
                      <div
                        key={index}
                        className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-4"
                      >
                        <h6 className="mb-3 font-medium text-blue-400">
                          Para {problema.producto}:
                        </h6>
                        <ul className="space-y-2">
                          {problema.solucionesSugeridas.map((solucion, idx) => (
                            <li key={idx} className="flex items-start space-x-3">
                              <FontAwesomeIcon
                                icon={faShoppingCart}
                                className="mt-1 text-sm text-accent-cyan"
                              />
                              <span className="text-text-dark-secondary">{solucion}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {error && !verificacion && (
            <div className="flex flex-col items-center space-y-4 py-8">
              <FontAwesomeIcon icon={faExclamationTriangle} className="text-4xl text-red-400" />
              <div className="text-center">
                <h4 className="mb-2 font-semibold text-red-400">Error</h4>
                <p className="text-text-dark-secondary">{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 border-t border-border-dark-subtle p-6">
          <Button
            type="button"
            content="Cerrar"
            callback={handleClose}
            className="bg-dark-hover hover:bg-dark-hover-strong px-4 py-2 text-text-dark-secondary"
          />

          {mostrandoVerificacion && (
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faSpinner} className="mr-2" />
                  Verificar nuevamente
                </>
              }
              callback={verificarYActivar}
              className="bg-accent-cyan px-4 py-2 text-dark-primary hover:bg-accent-cyan-hover"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ModalActivacionPromocion;
