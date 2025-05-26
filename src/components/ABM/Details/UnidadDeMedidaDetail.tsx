import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getOne } from '../../../API/Requests/BaseRequests';
import { base_unidad } from '../../../Interfaces/ABM/InterfaceDelivery';
import { AxiosError } from 'axios';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faRulerCombined, faCheckCircle, faTimesCircle } from '@fortawesome/free-solid-svg-icons';

export const UnidadDeMedidaDetail = () => {
  const { id } = useParams();
  const [unidadDeMedida, setUnidadDeMedida] = useState<UnidadDeMedida>(base_unidad);
  const [isLoading, setIsLoading] = useState(true);

  const getRegisterData = async () => {
    if (!id) {
      notify("ID de unidad no encontrado", "error");
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await getOne({
        id: id, 
        endpoint: 'unidades-medida',
      });
      setUnidadDeMedida(response);
    } catch (err) {
      const error = err as AxiosError;
      if (error.response?.status === 404) {
        notify("La unidad de medida solicitada no existe", "error");
      } else {
        notify(`Error al cargar detalles: ${error.message}`, "error");
      }
      setUnidadDeMedida(base_unidad);
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    getRegisterData();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[calc(100vh-200px)] bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="mt-4 text-text-dark-primary text-lg">Cargando detalles de la unidad...</p>
      </div>
    );
  }

  if (!unidadDeMedida || !unidadDeMedida.id) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[calc(100vh-200px)] bg-dark-primary p-8 text-center">
        <FontAwesomeIcon icon={faRulerCombined} className="text-6xl text-accent-magenta mb-6" />
        <h2 className="text-2xl font-display text-text-dark-primary mb-3">Unidad de Medida no Encontrada</h2>
        <p className="text-text-dark-secondary mb-6">No pudimos encontrar los detalles para la unidad solicitada.</p>
        <Link to={`/employee/ABM/UnidadDeMedida`}>
          <Button 
            content={<span><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Unidades</span>} 
            type="button" 
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md transition-colors"
          />
        </Link>
      </div>
    );
  }

  const infoItems = [
    { label: 'ID', value: unidadDeMedida.id },
    { label: 'Abreviatura', value: unidadDeMedida.abreviatura || 'N/A' },
    {
      label: 'Estado',
      value: unidadDeMedida.activa !== false ? 'Activa' : 'Inactiva',
      icon: unidadDeMedida.activa !== false ? faCheckCircle : faTimesCircle,
      className: unidadDeMedida.activa !== false ? 'text-green-400' : 'text-accent-magenta'
    },
    { label: 'Fecha de Alta', value: unidadDeMedida.fechaAlta ? new Date(unidadDeMedida.fechaAlta).toLocaleDateString() : 'N/A' },
    { label: 'Fecha de Modificación', value: unidadDeMedida.fechaModificacion ? new Date(unidadDeMedida.fechaModificacion).toLocaleDateString() : 'N/A' },
    { label: 'Fecha de Baja', value: unidadDeMedida.fechaBaja ? new Date(unidadDeMedida.fechaBaja).toLocaleDateString() : 'N/A',
      className: unidadDeMedida.fechaBaja ? 'text-accent-magenta font-semibold' : 'text-text-dark-secondary'
    }
  ];

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-2xl mx-auto bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
        <div className="flex flex-col sm:flex-row items-start justify-between mb-6 pb-6 border-b border-border-dark-subtle">
          <div>
            <h3 className="text-sm font-semibold tracking-wider text-accent-cyan uppercase mb-1">Detalle de Unidad de Medida</h3>
            <h1 className="text-3xl lg:text-4xl font-display font-bold text-text-dark-primary break-words">
              {unidadDeMedida.denominacion}
            </h1>
          </div>
          <Link to={`/employee/ABM/UnidadDeMedida`} className="mt-4 sm:mt-0 self-start sm:self-center">
            <Button 
              content={<span><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver</span>} 
              type="button" 
              className="bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm whitespace-nowrap"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-y-1">
          {infoItems.map(item => (
            <div key={item.label} className="py-3 border-b border-border-dark-subtle last:border-b-0">
              <p className="text-xs font-medium text-text-dark-secondary uppercase tracking-wider flex items-center">
                {item.icon && <FontAwesomeIcon icon={item.icon} className={`mr-2 w-4 h-4 ${item.className || 'text-accent-cyan/80'}`} />}
                {item.label}
              </p>
              <p className={`text-lg text-text-dark-primary ${item.className && !item.icon ? item.className : ''}`}>{String(item.value)}</p>
            </div>
          ))}
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
