import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faEdit,
  faToggleOn,
  faToggleOff,
  faTrash,
  faTag,
  faCalendarAlt,
  faClock,
  faDollarSign,
  faMapMarkerAlt,
  faInfoCircle,
  faImage,
  faUtensils,
  faCheckCircle,
  faTimesCircle,
  faEye,
  faList,
  faCog,
  faStore,
  faGlobe,
  faCalculator,
  faShoppingCart,
  faPercent,
  faExclamationTriangle,
  faCopy,
  faShare,
} from '@fortawesome/free-solid-svg-icons';

import { PromocionDto } from '../../Interfaces/ABM/Promocion';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { Button } from '../Botones/Button';
import { notify } from '../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { formatearSoloFecha, formatearHoraSimple } from '../../Utils/DateUtils';
import { formatearPrecio } from '../../Utils/CalculosUtils';

interface PromocionDetailImprovedProps {
  promocionId?: string;
  onClose?: () => void;
  showActions?: boolean;
}

export const PromocionDetailImproved: React.FC<PromocionDetailImprovedProps> = ({
  promocionId,
  onClose,
  showActions = true,
}) => {
  const { id: paramId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const id = promocionId || paramId;

  const [promocion, setPromocion] = useState<PromocionDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (id) {
      fetchPromocion(id);
    }
  }, [id]);

  const fetchPromocion = async (promocionId: string) => {
    try {
      setIsLoading(true);
      const data = await PromocionService.getPromocionById(promocionId);
      setPromocion(data);
    } catch (error: any) {
      console.error('Error al cargar promoción:', error);
      notify(`Error al cargar promoción: ${error.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleActiva = async () => {
    if (!promocion || !id) return;

    try {
      setIsUpdating(true);
      if (promocion.activa) {
        await PromocionService.desactivarPromocion(id);
        notify('Promoción desactivada exitosamente', 'success');
      } else {
        await PromocionService.activarPromocion(id);
        notify('Promoción activada exitosamente', 'success');
      }
      await fetchPromocion(id);
    } catch (error: any) {
      notify(
        `Error al ${promocion.activa ? 'desactivar' : 'activar'} promoción: ${error.message}`,
        'error'
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEdit = () => {
    if (id) {
      navigate(`/employee/ABM/Promociones/AddOrUpdate/${id}`);
    }
  };

  const handleBack = () => {
    if (onClose) {
      onClose();
    } else {
      navigate('/employee/ABM/Promociones');
    }
  };

  const handleCopyPromocion = () => {
    if (id) {
      navigate(`/employee/ABM/Promociones/AddOrUpdate?copy=${id}`);
    }
  };

  const calculateTotalOriginal = () => {
    if (!promocion?.detalles) return 0;
    return promocion.detalles.reduce((total, detalle) => {
      const precio = detalle.articuloManufacturado?.precioVenta || 0;
      return total + precio * detalle.cantidad;
    }, 0);
  };

  const calculateSavings = () => {
    const totalOriginal = calculateTotalOriginal();
    const precioPromo = promocion?.precioPromocional || 0;

    if (promocion?.tipoPromocion === 'DESCUENTO') {
      // Para descuentos, precioPromo es el porcentaje de descuento
      return (totalOriginal * precioPromo) / 100;
    } else {
      // Para precio fijo, ahorro = precio original - precio promocional
      return totalOriginal - precioPromo;
    }
  };

  const getSucursalInfo = () => {
    if (!promocion) return { text: 'N/A', icon: faInfoCircle, color: 'text-text-dark-secondary' };

    if (!promocion.sucursal) {
      return {
        text: 'Promoción Global (Todas las sucursales)',
        icon: faGlobe,
        color: 'text-accent-cyan',
      };
    }

    return {
      text: promocion.sucursal.nombre || 'Sucursal específica',
      icon: faStore,
      color: 'text-accent-cyan',
    };
  };

  const isActiveNow = () => {
    if (!promocion || !promocion.activa) return false;

    try {
      const now = new Date();

      // Convertir fechas de manera segura
      const fechaDesde = new Date(promocion.fechaDesde + 'T00:00:00');
      const fechaHasta = new Date(promocion.fechaHasta + 'T23:59:59');

      // Verificar que las fechas son válidas
      if (isNaN(fechaDesde.getTime()) || isNaN(fechaHasta.getTime())) {
        return false;
      }

      return now >= fechaDesde && now <= fechaHasta;
    } catch (error) {
      console.warn('Error al validar fechas de promoción:', error);
      return false;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <MoonLoader color="#00D2FF" size={40} />
      </div>
    );
  }

  if (!promocion) {
    return (
      <div className="rounded-lg bg-dark-surface p-8 text-center">
        <FontAwesomeIcon icon={faTimesCircle} className="mb-4 text-4xl text-red-400" />
        <h3 className="text-lg font-semibold text-text-dark-primary">Promoción no encontrada</h3>
        <p className="mt-2 text-text-dark-secondary">
          No se pudo cargar la información de la promoción.
        </p>
        <Button
          content="Volver"
          callback={handleBack}
          className="mt-4 bg-accent-cyan hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  const sucursalInfo = getSucursalInfo();
  const totalOriginal = calculateTotalOriginal();
  const ahorro = calculateSavings();

  return (
    <div className="min-h-screen bg-dark-primary">
      {/* Header */}
      <div className="border-b border-border-dark-subtle bg-dark-surface">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                content={<FontAwesomeIcon icon={faArrowLeft} />}
                callback={handleBack}
                className="rounded-lg bg-dark-primary px-3 py-2 text-text-dark-secondary hover:bg-dark-primary/80 hover:text-text-dark-primary"
              />
              <div>
                <h1 className="flex items-center text-2xl font-bold text-text-dark-primary">
                  <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
                  {promocion.denominacion}
                </h1>
                <div className="mt-1 flex items-center space-x-4">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      isActiveNow()
                        ? 'bg-green-500/20 text-green-400'
                        : promocion.activa
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    <FontAwesomeIcon
                      icon={
                        isActiveNow() ? faCheckCircle : promocion.activa ? faClock : faTimesCircle
                      }
                      className="mr-1"
                    />
                    {isActiveNow() ? 'Activa ahora' : promocion.activa ? 'Programada' : 'Inactiva'}
                  </span>
                  <span className="text-sm text-text-dark-secondary">
                    {promocion.tipoPromocion === 'PRECIO_FIJO'
                      ? 'Tipo: Precio fijo'
                      : `Tipo: Descuento (${promocion.precioPromocional || 0}%)`}
                  </span>
                </div>
              </div>
            </div>

            {showActions && (
              <div className="flex space-x-3">
                <Button
                  content={<FontAwesomeIcon icon={faCopy} />}
                  callback={handleCopyPromocion}
                  className="rounded-lg bg-dark-primary px-3 py-2 text-text-dark-secondary hover:bg-dark-primary/80 hover:text-accent-cyan"
                  title="Duplicar promoción"
                />
                <Button
                  content={<FontAwesomeIcon icon={faEdit} />}
                  callback={handleEdit}
                  className="rounded-lg bg-accent-cyan px-4 py-2 text-dark-primary hover:bg-accent-cyan-hover"
                />
                <Button
                  content={<FontAwesomeIcon icon={promocion.activa ? faToggleOn : faToggleOff} />}
                  callback={handleToggleActiva}
                  disabled={isUpdating}
                  className={`rounded-lg px-4 py-2 ${
                    promocion.activa
                      ? 'bg-yellow-500 text-dark-primary hover:bg-yellow-600'
                      : 'bg-green-500 text-white hover:bg-green-600'
                  }`}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Main Content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Imagen */}
            {promocion.urlImagen && !imageError && (
              <div className="overflow-hidden rounded-xl bg-dark-surface">
                <img
                  src={promocion.urlImagen}
                  alt={promocion.denominacion}
                  className="h-64 w-full object-cover"
                  onError={() => setImageError(true)}
                />
              </div>
            )}

            {/* Descripción */}
            {promocion.descripcion && (
              <div className="rounded-xl bg-dark-surface p-6">
                <h3 className="mb-3 flex items-center text-lg font-semibold text-text-dark-primary">
                  <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-cyan" />
                  Descripción
                </h3>
                <p className="leading-relaxed text-text-dark-secondary">{promocion.descripcion}</p>
              </div>
            )}

            {/* Artículos incluidos */}
            <div className="rounded-xl bg-dark-surface p-6">
              <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faUtensils} className="mr-2 text-accent-cyan" />
                Artículos Incluidos ({promocion.detalles?.length || 0})
              </h3>
              {promocion.detalles && promocion.detalles.length > 0 ? (
                <div className="space-y-3">
                  {promocion.detalles.map((detalle, index) => {
                    const insumo = (detalle as any).articuloInsumo;
                    const nombre = detalle.articuloManufacturado?.denominacion || insumo?.denominacion || 'Artículo';
                    const precioUnit = detalle.articuloManufacturado?.precioVenta || insumo?.precioVenta || 0;
                    const esInsumo = !!insumo && !detalle.articuloManufacturado;
                    return (
                    <div
                      key={index}
                      className="flex items-center justify-between rounded-lg bg-dark-primary p-4"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent-cyan/20">
                          <FontAwesomeIcon icon={faUtensils} className="text-accent-cyan" />
                        </div>
                        <div>
                          <h4 className="font-medium text-text-dark-primary">{nombre}</h4>
                          <p className="text-sm text-text-dark-secondary">
              Cantidad: {detalle.cantidad}{esInsumo ? ' (Insumo)' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-text-dark-secondary">Precio individual</p>
            <p className="font-semibold text-text-dark-primary">{formatearPrecio(precioUnit)}</p>
                      </div>
                    </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <FontAwesomeIcon
                    icon={faShoppingCart}
                    className="mb-3 text-4xl text-text-dark-secondary/50"
                  />
                  <p className="text-text-dark-secondary">No hay artículos en esta promoción</p>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Calculadora de precios */}
            <div className="rounded-xl border border-accent-cyan/20 bg-gradient-to-br from-accent-cyan/10 to-accent-cyan/5 p-6">
              <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faCalculator} className="mr-2 text-accent-cyan" />
                Calculadora de Precio
              </h3>

              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-text-dark-secondary">Precio original total:</span>
                  <span className="font-semibold text-text-dark-primary">
                    {formatearPrecio(totalOriginal)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-text-dark-secondary">Precio promocional:</span>
                  <span className="font-semibold text-accent-cyan">
                    {(() => {
                      if (promocion.tipoPromocion === 'PRECIO_FIJO') {
                        return formatearPrecio(promocion.precioPromocional || 0);
                      } else {
                        // Para descuento, calcular precio final
                        const totalOriginal = calculateTotalOriginal();
                        const descuento =
                          (totalOriginal * Number(promocion.precioPromocional || 0)) / 100;
                        return formatearPrecio(totalOriginal - descuento);
                      }
                    })()}
                  </span>
                </div>

                <hr className="border-border-dark-subtle" />

                <div className="flex justify-between">
                  <span className="font-medium text-text-dark-primary">Ahorro total:</span>
                  <span className="font-bold text-green-400">{formatearPrecio(ahorro)}</span>
                </div>

                {totalOriginal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-text-dark-secondary">% Descuento:</span>
                    <span className="font-medium text-green-400">
                      {(totalOriginal > 0 ? (ahorro / totalOriginal) * 100 : 0).toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Información temporal */}
            <div className="rounded-xl bg-dark-surface p-6">
              <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                Período de Validez
              </h3>

              <div className="space-y-3">
                <div>
                  <span className="text-sm text-text-dark-secondary">Fecha de inicio</span>
                  <p className="font-medium text-text-dark-primary">
                    {formatearSoloFecha(promocion.fechaDesde)}
                  </p>
                </div>

                <div>
                  <span className="text-sm text-text-dark-secondary">Fecha de fin</span>
                  <p className="font-medium text-text-dark-primary">
                    {formatearSoloFecha(promocion.fechaHasta)}
                  </p>
                </div>

                <div>
                  <span className="text-sm text-text-dark-secondary">Horario</span>
                  <p className="font-medium text-text-dark-primary">
                    {formatearHoraSimple(promocion.horaDesde)} -{' '}
                    {formatearHoraSimple(promocion.horaHasta)}
                  </p>
                </div>
              </div>
            </div>

            {/* Ubicación */}
            <div className="rounded-xl bg-dark-surface p-6">
              <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                Ubicación
              </h3>

              <div className="flex items-center">
                <FontAwesomeIcon
                  icon={sucursalInfo.icon}
                  className={`mr-3 ${sucursalInfo.color}`}
                />
                <span className={`${sucursalInfo.color} font-medium`}>{sucursalInfo.text}</span>
              </div>

              {promocion.sucursal &&
                promocion.sucursal.horarioApertura &&
                promocion.sucursal.horarioCierre && (
                  <div className="mt-3 text-sm text-text-dark-secondary">
                    <p>Horario de sucursal:</p>
                    <p>
                      {formatearHoraSimple(promocion.sucursal.horarioApertura)} -{' '}
                      {formatearHoraSimple(promocion.sucursal.horarioCierre)}
                    </p>
                  </div>
                )}
            </div>

            {/* Estado */}
            <div className="rounded-xl bg-dark-surface p-6">
              <h3 className="mb-4 flex items-center text-lg font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faCog} className="mr-2 text-accent-cyan" />
                Estado
              </h3>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-text-dark-secondary">Activa:</span>
                  <FontAwesomeIcon
                    icon={promocion.activa ? faCheckCircle : faTimesCircle}
                    className={promocion.activa ? 'text-green-400' : 'text-red-400'}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-text-dark-secondary">Vigente ahora:</span>
                  <FontAwesomeIcon
                    icon={isActiveNow() ? faCheckCircle : faTimesCircle}
                    className={isActiveNow() ? 'text-green-400' : 'text-yellow-400'}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PromocionDetailImproved;
