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
} from '@fortawesome/free-solid-svg-icons';

import { PromocionDto } from '../../../Interfaces/ABM/Promocion';
import PromocionService from '../../../API/Requests/PromocionRequests/PromocionService';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { formatearSoloFecha, formatearHoraSimple } from '../../../Utils/DateUtils';
import { formatearPrecio } from '../../../Utils/CalculosUtils';
import EstadoProduccionPromocion from '../../Promociones/EstadoProduccionPromocion';
import ModalActivacionPromocion from '../../Promociones/ModalActivacionPromocion';

export const PromocionDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [promocion, setPromocion] = useState<PromocionDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [modalActivacionOpen, setModalActivacionOpen] = useState(false);

  useEffect(() => {
    if (id) {
      fetchPromocion(id);
    }
  }, [id]);

  const fetchPromocion = async (promocionId: string) => {
    setIsLoading(true);
    try {
      const data = await PromocionService.getPromocionById(promocionId);
      setPromocion(data);
    } catch (error) {
      console.error('Error al cargar promoción:', error);
      notify('Error al cargar la promoción', 'error');
      navigate('/employee/ABM/Promociones');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleActivar = async () => {
    if (!promocion) return;

    if (promocion.activa) {
      // Desactivar directamente
      setIsUpdating(true);
      try {
        await PromocionService.deactivatePromocion(promocion.id);
        setPromocion((prev) => (prev ? { ...prev, activa: false } : null));
        notify('Promoción desactivada exitosamente', 'success');
      } catch (error) {
        console.error('Error al desactivar promoción:', error);
        notify('Error al desactivar promoción', 'error');
      } finally {
        setIsUpdating(false);
      }
    } else {
      // Para activar, usar el modal con verificación
      setModalActivacionOpen(true);
    }
  };

  const handleActivacionExitosa = () => {
    setPromocion((prev) => (prev ? { ...prev, activa: true } : null));
    fetchPromocion(promocion!.id); // Refrescar datos
  };

  const handleCloseModalActivacion = () => {
    setModalActivacionOpen(false);
  };

  const handleEliminar = async () => {
    if (!promocion) return;

    const confirmed = window.confirm(
      `¿Estás seguro de que deseas eliminar la promoción "${promocion.denominacion}"?`
    );
    if (!confirmed) return;

    try {
      await PromocionService.deletePromocion(promocion.id);
      navigate('/employee/ABM/Promociones');
    } catch (error) {
      console.error('Error al eliminar promoción:', error);
    }
  };

  const handleEditar = () => {
    navigate(`/employee/ABM/Promociones/edit/${id}`);
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/Promociones');
  };

  const isVigente = () => {
    if (!promocion) return false;

    const now = new Date();
    const fechaDesde = new Date(promocion.fechaDesde);
    const fechaHasta = new Date(promocion.fechaHasta);

    // Agregar horas para comparación completa
    const horaDesdeToday = new Date();
    const [horas, minutos] = promocion.horaDesde.split(':');
    horaDesdeToday.setHours(parseInt(horas), parseInt(minutos), 0, 0);

    const horaHastaToday = new Date();
    const [horasHasta, minutosHasta] = promocion.horaHasta.split(':');
    horaHastaToday.setHours(parseInt(horasHasta), parseInt(minutosHasta), 59, 999);

    const fechaActual = new Date();
    fechaActual.setHours(0, 0, 0, 0);
    fechaDesde.setHours(0, 0, 0, 0);
    fechaHasta.setHours(23, 59, 59, 999);

    return (
      fechaActual >= fechaDesde &&
      fechaActual <= fechaHasta &&
      now >= horaDesdeToday &&
      now <= horaHastaToday
    );
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-dark-primary">
        <MoonLoader color="#00d4ff" size={60} />
      </div>
    );
  }

  if (!promocion) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-dark-primary text-text-dark-primary">
        <h2 className="mb-4 text-2xl font-bold">Promoción no encontrada</h2>
        <Button
          type="button"
          content={
            <>
              <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
              Volver a Promociones
            </>
          }
          callback={handleGoBack}
          className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  const vigente = isVigente();

  return (
    <div className="min-h-screen bg-dark-primary p-6">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              type="button"
              content={<FontAwesomeIcon icon={faArrowLeft} />}
              callback={handleGoBack}
              className="hover:bg-dark-hover bg-dark-surface p-3 text-text-dark-secondary"
            />
            <div>
              <h1 className="flex items-center text-3xl font-bold text-text-dark-primary">
                <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
                {promocion.denominacion}
              </h1>
              <div className="mt-2 flex items-center space-x-4">
                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    promocion.activa
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-red-500/20 text-red-400'
                  }`}
                >
                  <FontAwesomeIcon
                    icon={promocion.activa ? faCheckCircle : faTimesCircle}
                    className="mr-1"
                  />
                  {promocion.activa ? 'Activa' : 'Inactiva'}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    vigente ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-500/20 text-gray-400'
                  }`}
                >
                  <FontAwesomeIcon icon={faEye} className="mr-1" />
                  {vigente ? 'Vigente' : 'No Vigente'}
                </span>
                <span className="rounded-full bg-purple-500/20 px-3 py-1 text-sm font-medium text-purple-400">
                  {promocion.tipoPromocion === 'PRECIO_FIJO' ? 'Precio Fijo' : 'Descuento'}
                </span>
              </div>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex space-x-3">
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faEdit} className="mr-2" />
                  Editar
                </>
              }
              callback={handleEditar}
              className="bg-blue-600 text-white hover:bg-blue-700"
            />
            <Button
              type="button"
              content={
                isUpdating ? (
                  <MoonLoader size={16} color="white" />
                ) : (
                  <>
                    <FontAwesomeIcon
                      icon={promocion.activa ? faToggleOff : faToggleOn}
                      className="mr-2"
                    />
                    {promocion.activa ? 'Desactivar' : 'Activar'}
                  </>
                )
              }
              callback={handleToggleActivar}
              disabled={isUpdating}
              className={`${
                promocion.activa ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
              } text-white`}
            />
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faTrash} className="mr-2" />
                  Eliminar
                </>
              }
              callback={handleEliminar}
              className="bg-red-600 text-white hover:bg-red-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Columna izquierda - Información principal */}
          <div className="space-y-6 lg:col-span-2">
            {/* Información general */}
            <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-cyan" />
                Información General
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Denominación
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    {promocion.denominacion}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Tipo de Promoción
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    {promocion.tipoPromocion === 'PRECIO_FIJO' ? 'Precio Fijo' : 'Descuento'}
                  </p>
                </div>

                {promocion.precioPromocional && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Precio Promocional
                    </label>
                    <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 font-semibold text-accent-cyan">
                      <FontAwesomeIcon icon={faDollarSign} className="mr-1" />
                      {formatearPrecio(promocion.precioPromocional)}
                    </p>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Sucursal
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    {promocion.sucursal?.nombre || 'Sin sucursal específica'}
                  </p>
                </div>
              </div>

              {promocion.descripcion && (
                <div className="mt-4">
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Descripción
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    {promocion.descripcion}
                  </p>
                </div>
              )}
            </div>

            {/* Estado de Producción */}
            <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faCog} className="mr-2 text-accent-cyan" />
                Estado de Producción
              </h2>

              <EstadoProduccionPromocion
                promocionId={promocion.id}
                showDetailed={true}
                className="w-full"
              />
            </div>

            {/* Vigencia */}
            <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                Vigencia
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Fecha Desde
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    {formatearSoloFecha(promocion.fechaDesde)}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Fecha Hasta
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    {formatearSoloFecha(promocion.fechaHasta)}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Hora Desde
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                    {formatearHoraSimple(promocion.horaDesde)}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Hora Hasta
                  </label>
                  <p className="rounded border border-border-dark-subtle bg-dark-primary px-3 py-2 text-text-dark-primary">
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                    {formatearHoraSimple(promocion.horaHasta)}
                  </p>
                </div>
              </div>
            </div>

            {/* Artículos incluidos */}
            <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faList} className="mr-2 text-accent-cyan" />
                Artículos Incluidos ({(promocion.articulos || promocion.detalles || []).length})
              </h2>

              {(promocion.articulos && promocion.articulos.length > 0) ||
              (promocion.detalles && promocion.detalles.length > 0) ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Prioritize detalles (new format) over articulos (legacy format) */}
                  {promocion.detalles && promocion.detalles.length > 0
                    ? promocion.detalles
                        .filter(
                          (detalle) =>
                            detalle && (detalle.articuloManufacturado || detalle.articulo)
                        )
                        .map((detalle, index) => {
                          const articulo = detalle.articuloManufacturado || detalle.articulo;
                          return articulo ? (
                            <div
                              key={`detalle-${detalle.id || index}`}
                              className="rounded-lg border border-border-dark-subtle bg-dark-primary p-4"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <h3 className="flex items-center font-medium text-text-dark-primary">
                                    <FontAwesomeIcon
                                      icon={faUtensils}
                                      className="mr-2 text-accent-cyan"
                                    />
                                    {articulo.denominacion || 'Sin denominación'}
                                  </h3>
                                  <p className="mt-1 text-sm text-text-dark-secondary">
                                    <FontAwesomeIcon icon={faDollarSign} className="mr-1" />
                                    Precio original:{' '}
                                    {articulo.precioVenta
                                      ? formatearPrecio(articulo.precioVenta)
                                      : 'No disponible'}
                                  </p>
                                  {detalle.cantidad && (
                                    <p className="mt-1 text-sm font-medium text-accent-cyan">
                                      Cantidad: {detalle.cantidad}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })
                    : promocion.articulos
                        ?.filter((articulo) => articulo && articulo.id)
                        .map((articulo) => (
                          <div
                            key={articulo.id}
                            className="rounded-lg border border-border-dark-subtle bg-dark-primary p-4"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <h3 className="flex items-center font-medium text-text-dark-primary">
                                  <FontAwesomeIcon
                                    icon={faUtensils}
                                    className="mr-2 text-accent-cyan"
                                  />
                                  {articulo.denominacion || 'Sin denominación'}
                                </h3>
                                <p className="mt-1 text-sm text-text-dark-secondary">
                                  <FontAwesomeIcon icon={faDollarSign} className="mr-1" />
                                  Precio original:{' '}
                                  {articulo.precioVenta
                                    ? formatearPrecio(articulo.precioVenta)
                                    : 'No disponible'}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                </div>
              ) : (
                <p className="py-8 text-center text-text-dark-secondary">
                  No hay artículos asociados a esta promoción
                </p>
              )}
            </div>
          </div>

          {/* Columna derecha - Imagen y metadatos */}
          <div className="space-y-6">
            {/* Imagen */}
            <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-4 flex items-center text-xl font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faImage} className="mr-2 text-accent-cyan" />
                Imagen
              </h2>

              {promocion.urlImagen && !imageError ? (
                <div className="relative">
                  <img
                    src={promocion.urlImagen}
                    alt={promocion.denominacion}
                    className="h-64 w-full rounded-lg object-cover"
                    onError={() => setImageError(true)}
                  />
                </div>
              ) : (
                <div className="flex h-64 w-full items-center justify-center rounded-lg border border-border-dark-subtle bg-dark-primary">
                  <div className="text-center text-text-dark-secondary">
                    <FontAwesomeIcon icon={faImage} className="mb-2 text-4xl" />
                    <p>Sin imagen</p>
                  </div>
                </div>
              )}
            </div>

            {/* Metadatos */}
            <div className="rounded-lg bg-dark-surface p-6 shadow-card-dark">
              <h2 className="mb-4 text-xl font-semibold text-text-dark-primary">Metadatos</h2>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Creado
                  </label>
                  <p className="text-sm text-text-dark-primary">
                    {new Date(promocion.createdAt).toLocaleString('es-AR')}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                    Actualizado
                  </label>
                  <p className="text-sm text-text-dark-primary">
                    {new Date(promocion.updatedAt).toLocaleString('es-AR')}
                  </p>
                </div>

                {promocion.deletedAt && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-dark-secondary">
                      Eliminado
                    </label>
                    <p className="text-sm text-red-400">
                      {new Date(promocion.deletedAt).toLocaleString('es-AR')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de activación con verificación de producción */}
      <ModalActivacionPromocion
        isOpen={modalActivacionOpen}
        onClose={handleCloseModalActivacion}
        promocionId={promocion?.id || ''}
        promocionNombre={promocion?.denominacion || ''}
        onActivacionExitosa={handleActivacionExitosa}
      />
    </div>
  );
};
