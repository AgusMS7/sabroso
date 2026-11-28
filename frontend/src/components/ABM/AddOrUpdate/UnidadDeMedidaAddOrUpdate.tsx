import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  getOne,
  saveThrottled,
  updateThrottled,
} from '../../../API/Requests/BaseRequests';
import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida';
import { base_unidad } from '../../../Interfaces/ABM/InterfaceDelivery';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { AxiosError } from 'axios';
import { handleChange } from '../../../Utils/FormUtils';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';
import { ABMFormHeader } from '../Common/ABMFormHeader';

export const UnidadDeMedidaAddOrUpdate = () => {
  const { id } = useParams();
  const [unidadDeMedida, setUnidadDeMedida] = useState<UnidadDeMedida>(base_unidad);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const dataToSend = {
        ...unidadDeMedida,
        denominacion: unidadDeMedida.denominacion || '',
        abreviatura: unidadDeMedida.abreviatura || '',
        activa: unidadDeMedida.activa === undefined ? true : unidadDeMedida.activa,
      };

      if (id) {
        await updateThrottled({
          endpoint: 'unidades-medida',
          object: dataToSend,
          id: id,
        });
      } else {
        await saveThrottled({
          endpoint: 'unidades-medida',
          object: dataToSend,
        });
      }

      notify('Operación completada con éxito', 'success');
      setTimeout(() => {
        navigate('/employee/ABM/UnidadDeMedida');
      }, DELAYED_REDIRECT_COMMON_TIME);
    } catch (err) {
      const error = err as AxiosError;
      if (error.response?.data) {
        notify(`Error: ${JSON.stringify(error.response.data)}`, 'error');
      } else {
        notify(`Error: ${error.message}`, 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const getRegisterData = async () => {
    if (!id) return;
    setIsLoadingPage(true);
    try {
      const response = await getOne({ id: id, endpoint: 'unidades-medida' });
      if (!response || typeof response !== 'object') {
        throw new Error('La respuesta del servidor no contiene datos válidos');
      }
      const unidadData: UnidadDeMedida = {
        ...base_unidad,
        ...response,
        id: response.id,
        denominacion: response.denominacion || '',
        abreviatura: response.abreviatura || '',
        activa: response.activa === undefined ? true : response.activa,
      };
      setUnidadDeMedida(unidadData);
      notify('Datos cargados correctamente', 'success');
    } catch (err) {
      const error = err as AxiosError;
      if (error.response?.status === 404) {
        notify('La unidad de medida solicitada no existe', 'error');
      } else if (error.response?.status === 500) {
        notify('Error en el servidor. Intente nuevamente más tarde', 'error');
      } else {
        notify(`Error al cargar datos: ${error.message}`, 'error');
      }
      setUnidadDeMedida(base_unidad);
    } finally {
      setIsLoadingPage(false);
    }
  };

  useEffect(() => {
    if (id) getRegisterData();
    else setUnidadDeMedida(base_unidad);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (isLoadingPage) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg">Cargando datos de la unidad...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="mx-auto max-w-screen-md px-4 md:px-8">
        <ABMFormHeader
          title={id === undefined ? 'Nueva Unidad de Medida' : `Editar Unidad de Medida`}
          backPath="/employee/ABM/UnidadDeMedida"
          onSave={() => formRef.current?.requestSubmit()}
          saving={isSubmitting}
          confirmOnBack
        />

        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          <form ref={formRef} className="grid grid-cols-1 md:grid-cols-2 gap-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label htmlFor="denominacion" className="text-sm font-medium text-text-dark-primary">
                Denominación
              </label>
              <input
                id="denominacion"
                name="denominacion"
                className="w-full px-4 py-2.5 rounded-lg bg-dark-primary border border-border-dark-subtle text-text-dark-primary placeholder:text-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                onChange={(e) => handleChange(e, unidadDeMedida, setUnidadDeMedida)}
                value={unidadDeMedida.denominacion || ''}
                placeholder="Ej: Kilogramo"
                required
              />
              <p className="text-xs text-text-dark-secondary">Ejemplo: Kilogramo, Litro, Unidad</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="abreviatura" className="text-sm font-medium text-text-dark-primary">
                Abreviatura
              </label>
              <input
                id="abreviatura"
                name="abreviatura"
                className="w-full px-4 py-2.5 rounded-lg bg-dark-primary border border-border-dark-subtle text-text-dark-primary placeholder:text-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                onChange={(e) => handleChange(e, unidadDeMedida, setUnidadDeMedida)}
                value={unidadDeMedida.abreviatura || ''}
                placeholder="Ej: kg"
                required
              />
              <p className="text-xs text-text-dark-secondary">Ejemplo: kg, l, un</p>
            </div>

          </form>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
