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
  faList
} from '@fortawesome/free-solid-svg-icons';

import { PromocionDto } from '../../../Interfaces/ABM/Promocion';
import PromocionService from '../../../API/Requests/PromocionRequests/PromocionService';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { formatearSoloFecha, formatearHoraSimple } from '../../../Utils/DateUtils';
import { formatearPrecio } from '../../../Utils/CalculosUtils';

export const PromocionDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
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
    
    setIsUpdating(true);
    try {
      if (promocion.activa) {
        await PromocionService.deactivatePromocion(promocion.id);
      } else {
        await PromocionService.activatePromocion(promocion.id);
      }
      
      // Actualizar estado local
      setPromocion(prev => prev ? { ...prev, activa: !prev.activa } : null);
    } catch (error) {
      console.error('Error al cambiar estado de promoción:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEliminar = async () => {
    if (!promocion) return;
    
    const confirmed = window.confirm(`¿Estás seguro de que deseas eliminar la promoción "${promocion.denominacion}"?`);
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
    
    return fechaActual >= fechaDesde && fechaActual <= fechaHasta && 
           now >= horaDesdeToday && now <= horaHastaToday;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader color="#00d4ff" size={60} />
      </div>
    );
  }

  if (!promocion) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-dark-primary text-text-dark-primary">
        <h2 className="text-2xl font-bold mb-4">Promoción no encontrada</h2>
        <Button
          type="button"
          content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Promociones</>}
          callback={handleGoBack}
          className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  const vigente = isVigente();

  return (
    <div className="min-h-screen bg-dark-primary p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Button
              type="button"
              content={<FontAwesomeIcon icon={faArrowLeft} />}
              callback={handleGoBack}
              className="bg-dark-surface text-text-dark-secondary hover:bg-dark-hover p-3"
            />
            <div>
              <h1 className="text-3xl font-bold text-text-dark-primary flex items-center">
                <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
                {promocion.denominacion}
              </h1>
              <div className="flex items-center space-x-4 mt-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  promocion.activa 
                    ? 'bg-green-500/20 text-green-400' 
                    : 'bg-red-500/20 text-red-400'
                }`}>
                  <FontAwesomeIcon icon={promocion.activa ? faCheckCircle : faTimesCircle} className="mr-1" />
                  {promocion.activa ? 'Activa' : 'Inactiva'}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  vigente 
                    ? 'bg-blue-500/20 text-blue-400' 
                    : 'bg-gray-500/20 text-gray-400'
                }`}>
                  <FontAwesomeIcon icon={faEye} className="mr-1" />
                  {vigente ? 'Vigente' : 'No Vigente'}
                </span>
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-purple-500/20 text-purple-400">
                  {promocion.tipoPromocion === 'PRECIO_FIJO' ? 'Precio Fijo' : 'Descuento'}
                </span>
              </div>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex space-x-3">
            <Button
              type="button"
              content={<><FontAwesomeIcon icon={faEdit} className="mr-2" />Editar</>}
              callback={handleEditar}
              className="bg-blue-600 text-white hover:bg-blue-700"
            />
            <Button
              type="button"
              content={
                isUpdating ? (
                  <MoonLoader size={16} color="white" />
                ) : (
                  <><FontAwesomeIcon icon={promocion.activa ? faToggleOff : faToggleOn} className="mr-2" />
                  {promocion.activa ? 'Desactivar' : 'Activar'}</>
                )
              }
              callback={handleToggleActivar}
              disabled={isUpdating}
              className={`${promocion.activa ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'} text-white`}
            />
            <Button
              type="button"
              content={<><FontAwesomeIcon icon={faTrash} className="mr-2" />Eliminar</>}
              callback={handleEliminar}
              className="bg-red-600 text-white hover:bg-red-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Columna izquierda - Información principal */}
          <div className="lg:col-span-2 space-y-6">
            {/* Información general */}
            <div className="bg-dark-surface rounded-lg p-6 shadow-card-dark">
              <h2 className="text-xl font-semibold text-text-dark-primary mb-4 flex items-center">
                <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-cyan" />
                Información General
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Denominación</label>
                  <p className="text-text-dark-primary bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                    {promocion.denominacion}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Tipo de Promoción</label>
                  <p className="text-text-dark-primary bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                    {promocion.tipoPromocion === 'PRECIO_FIJO' ? 'Precio Fijo' : 'Descuento'}
                  </p>
                </div>

                {promocion.precioPromocional && (
                  <div>
                    <label className="block text-sm font-medium text-text-dark-secondary mb-1">Precio Promocional</label>
                    <p className="text-accent-cyan bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle font-semibold">
                      <FontAwesomeIcon icon={faDollarSign} className="mr-1" />
                      {formatearPrecio(promocion.precioPromocional)}
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Sucursal</label>
                  <p className="text-text-dark-primary bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    {promocion.sucursal.nombre}
                  </p>
                </div>
              </div>

              {promocion.descripcion && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Descripción</label>
                  <p className="text-text-dark-primary bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                    {promocion.descripcion}
                  </p>
                </div>
              )}
            </div>

            {/* Vigencia */}
            <div className="bg-dark-surface rounded-lg p-6 shadow-card-dark">
              <h2 className="text-xl font-semibold text-text-dark-primary mb-4 flex items-center">
                <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
                Vigencia
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Fecha Desde</label>
                  <p className="text-text-dark-primary bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                    {formatearSoloFecha(promocion.fechaDesde)}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Fecha Hasta</label>
                  <p className="text-text-dark-primary bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                    {formatearSoloFecha(promocion.fechaHasta)}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Hora Desde</label>
                  <p className="text-text-dark-primary bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                                         {formatearHoraSimple(promocion.horaDesde)}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Hora Hasta</label>
                  <p className="text-text-dark-primary bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                    <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan" />
                                         {formatearHoraSimple(promocion.horaHasta)}
                  </p>
                </div>
              </div>
            </div>

            {/* Artículos incluidos */}
            <div className="bg-dark-surface rounded-lg p-6 shadow-card-dark">
              <h2 className="text-xl font-semibold text-text-dark-primary mb-4 flex items-center">
                <FontAwesomeIcon icon={faList} className="mr-2 text-accent-cyan" />
                Artículos Incluidos ({(promocion.articulos || promocion.detalles || []).length})
              </h2>
              
              {((promocion.articulos && promocion.articulos.length > 0) || (promocion.detalles && promocion.detalles.length > 0)) ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Mostrar articulos (formato legacy) o detalles (formato nuevo) */}
                  {(promocion.articulos || promocion.detalles?.map(d => d.articulo) || [])
                    .filter(articulo => articulo && articulo.id) // Filtrar elementos válidos
                    .map((articulo) => (
                    <div key={articulo.id} className="bg-dark-primary p-4 rounded-lg border border-border-dark-subtle">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium text-text-dark-primary flex items-center">
                            <FontAwesomeIcon icon={faUtensils} className="mr-2 text-accent-cyan" />
                            {articulo.denominacion || 'Sin denominación'}
                          </h3>
                          <p className="text-text-dark-secondary text-sm mt-1">
                            <FontAwesomeIcon icon={faDollarSign} className="mr-1" />
                            Precio original: {articulo.precioVenta ? formatearPrecio(articulo.precioVenta) : 'No disponible'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-text-dark-secondary text-center py-8">
                  No hay artículos asociados a esta promoción
                </p>
              )}
            </div>
          </div>

          {/* Columna derecha - Imagen y metadatos */}
          <div className="space-y-6">
            {/* Imagen */}
            <div className="bg-dark-surface rounded-lg p-6 shadow-card-dark">
              <h2 className="text-xl font-semibold text-text-dark-primary mb-4 flex items-center">
                <FontAwesomeIcon icon={faImage} className="mr-2 text-accent-cyan" />
                Imagen
              </h2>
              
              {promocion.urlImagen && !imageError ? (
                <div className="relative">
                  <img
                    src={promocion.urlImagen}
                    alt={promocion.denominacion}
                    className="w-full h-64 object-cover rounded-lg"
                    onError={() => setImageError(true)}
                  />
                </div>
              ) : (
                <div className="w-full h-64 bg-dark-primary rounded-lg flex items-center justify-center border border-border-dark-subtle">
                  <div className="text-center text-text-dark-secondary">
                    <FontAwesomeIcon icon={faImage} className="text-4xl mb-2" />
                    <p>Sin imagen</p>
                  </div>
                </div>
              )}
            </div>

            {/* Metadatos */}
            <div className="bg-dark-surface rounded-lg p-6 shadow-card-dark">
              <h2 className="text-xl font-semibold text-text-dark-primary mb-4">Metadatos</h2>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Creado</label>
                  <p className="text-text-dark-primary text-sm">
                    {new Date(promocion.createdAt).toLocaleString('es-AR')}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">Actualizado</label>
                  <p className="text-text-dark-primary text-sm">
                    {new Date(promocion.updatedAt).toLocaleString('es-AR')}
                  </p>
                </div>

                {promocion.deletedAt && (
                  <div>
                    <label className="block text-sm font-medium text-text-dark-secondary mb-1">Eliminado</label>
                    <p className="text-red-400 text-sm">
                      {new Date(promocion.deletedAt).toLocaleString('es-AR')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}; 