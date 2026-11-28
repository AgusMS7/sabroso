import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faEdit,
  faTrash,
  faRuler,
  faInfoCircle,
  faCheckCircle,
  faTimesCircle,
  faCalendarAlt
} from '@fortawesome/free-solid-svg-icons';

import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida';
import { Button } from '../../Botones/Button';
import { notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';

// Import del servicio cuando esté disponible
// import UnidadMedidaService from '../../../API/Requests/UnidadMedidaRequests/UnidadMedidaService';

export const UnidadDeMedidaDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [unidadMedida, setUnidadMedida] = useState<UnidadDeMedida | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (id) {
      fetchUnidadMedida(id);
    }
  }, [id]);

  const fetchUnidadMedida = async (unidadMedidaId: string) => {
    setIsLoading(true);
    try {
      // Datos de ejemplo mientras no esté el servicio
      const data: UnidadDeMedida = {
        id: unidadMedidaId,
        denominacion: 'Kilogramo',
        abreviatura: 'kg',
        activa: true,
        fechaAlta: new Date().toISOString(),
        fechaModificacion: new Date().toISOString()
      };
      
      setUnidadMedida(data);
      
      // Cuando esté el servicio:
      // const data = await UnidadMedidaService.getUnidadMedidaById(unidadMedidaId);
      // setUnidadMedida(data);
    } catch (error) {
      console.error('Error al cargar unidad de medida:', error);
      notify('Error al cargar la unidad de medida', 'error');
      navigate('/employee/ABM/UnidadDeMedida');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEliminar = async () => {
    if (!unidadMedida) return;
    
    const confirmed = window.confirm(`¿Estás seguro de que deseas eliminar la unidad de medida "${unidadMedida.denominacion}"?`);
    if (!confirmed) return;

    try {
      // await UnidadMedidaService.deleteUnidadMedida(unidadMedida.id);
      notify('Unidad de medida eliminada exitosamente', 'success');
      navigate('/employee/ABM/UnidadDeMedida');
    } catch (error) {
      console.error('Error al eliminar unidad de medida:', error);
      notify('Error al eliminar la unidad de medida', 'error');
    }
  };

  const handleEditar = () => {
    navigate(`/employee/ABM/UnidadDeMedida/edit/${id}`);
  };

  const handleGoBack = () => {
    navigate('/employee/ABM/UnidadDeMedida');
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader color="#00d4ff" size={60} />
      </div>
    );
  }

  if (!unidadMedida) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-dark-primary text-text-dark-primary">
        <h2 className="text-2xl font-bold mb-4">Unidad de Medida no encontrada</h2>
        <Button
          content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Unidades de Medida</>}
          callback={handleGoBack}
          className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-primary p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Button
              content={<FontAwesomeIcon icon={faArrowLeft} />}
              callback={handleGoBack}
              className="bg-dark-surface text-text-dark-secondary hover:bg-dark-hover p-3"
            />
            <div>
              <h1 className="text-3xl font-bold text-text-dark-primary flex items-center">
                <FontAwesomeIcon icon={faRuler} className="mr-3 text-accent-cyan" />
                {unidadMedida.denominacion}
              </h1>
              <div className="flex items-center space-x-4 mt-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  unidadMedida.activa 
                    ? 'bg-green-500/20 text-green-400' 
                    : 'bg-red-500/20 text-red-400'
                }`}>
                  <FontAwesomeIcon icon={unidadMedida.activa ? faCheckCircle : faTimesCircle} className="mr-1" />
                  {unidadMedida.activa ? 'Activa' : 'Inactiva'}
                </span>
              </div>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex space-x-3">
            <Button
              content={<><FontAwesomeIcon icon={faEdit} className="mr-2" />Editar</>}
              callback={handleEditar}
              className="bg-blue-600 text-white hover:bg-blue-700"
            />
            <Button
              content={<><FontAwesomeIcon icon={faTrash} className="mr-2" />Eliminar</>}
              callback={handleEliminar}
              className="bg-red-600 text-white hover:bg-red-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Información principal */}
          <div className="bg-dark-surface rounded-lg p-6 shadow-card-dark">
            <h2 className="text-xl font-semibold text-text-dark-primary mb-4 flex items-center">
              <FontAwesomeIcon icon={faInfoCircle} className="mr-2 text-accent-cyan" />
              Información General
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                  Denominación
                </label>
                <p className="text-text-dark-primary bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                  {unidadMedida.denominacion}
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                  Estado
                </label>
                <p className={`px-3 py-2 rounded border border-border-dark-subtle ${
                  unidadMedida.activa ? 'text-green-400' : 'text-red-400'
                }`}>
                  <FontAwesomeIcon 
                    icon={unidadMedida.activa ? faCheckCircle : faTimesCircle} 
                    className="mr-2" 
                  />
                  {unidadMedida.activa ? 'Activa' : 'Inactiva'}
                </p>
              </div>
            </div>
          </div>

          {/* Metadatos */}
          <div className="bg-dark-surface rounded-lg p-6 shadow-card-dark">
            <h2 className="text-xl font-semibold text-text-dark-primary mb-4 flex items-center">
              <FontAwesomeIcon icon={faCalendarAlt} className="mr-2 text-accent-cyan" />
              Metadatos
            </h2>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                  ID
                </label>
                <p className="text-text-dark-primary text-sm font-mono bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                  {unidadMedida.id}
                </p>
              </div>
              
              {unidadMedida.abreviatura && (
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                    Abreviatura
                  </label>
                  <p className="text-text-dark-primary text-sm bg-dark-primary px-3 py-2 rounded border border-border-dark-subtle">
                    {unidadMedida.abreviatura}
                  </p>
                </div>
              )}
              
              {unidadMedida.fechaAlta && (
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                    Fecha de Alta
                  </label>
                  <p className="text-text-dark-primary text-sm">
                    {new Date(unidadMedida.fechaAlta).toLocaleString('es-AR')}
                  </p>
                </div>
              )}
              
              {unidadMedida.fechaModificacion && (
                <div>
                  <label className="block text-sm font-medium text-text-dark-secondary mb-1">
                    Última Modificación
                  </label>
                  <p className="text-text-dark-primary text-sm">
                    {new Date(unidadMedida.fechaModificacion).toLocaleString('es-AR')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Información adicional si es necesaria */}
        <div className="mt-6 bg-dark-surface rounded-lg p-6 shadow-card-dark">
          <h2 className="text-xl font-semibold text-text-dark-primary mb-4">
            Información Adicional
          </h2>
          <p className="text-text-dark-secondary">
            Esta unidad de medida se utiliza para especificar las cantidades de los productos e ingredientes en el sistema.
          </p>
        </div>
      </div>
    </div>
  );
}; 