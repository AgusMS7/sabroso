import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  getOne,
  save,
  saveThrottled,
  update,
  updateThrottled,
} from '../../../API/Requests/BaseRequests';
import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida';
import { base_unidad } from '../../../Interfaces/ABM/InterfaceDelivery';
import { HardDeleteButton } from '../../Botones/HardDeleteButton';
import { Button } from '../../Botones/Button';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { ClipLoader, MoonLoader } from 'react-spinners';
import { AxiosError } from 'axios';
import { handleChange, handleCheckboxChange } from '../../../Utils/FormUtils';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';

export const UnidadDeMedidaAddOrUpdate = () => {
  const { id } = useParams();
  const [unidadDeMedida, setUnidadDeMedida] = useState<UnidadDeMedida>(base_unidad);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // No es necesario loguear aquí, se puede remover si no es para debug específico
  }, [id]);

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
      
      notify("Operación completada con éxito", "success");
      setTimeout(() => {
        navigate('/employee/ABM/UnidadDeMedida');
      }, DELAYED_REDIRECT_COMMON_TIME);
    } catch (err) {
      const error = err as AxiosError;
      if (error.response?.data) {
        notify(`Error: ${JSON.stringify(error.response.data)}`, "error");
      } else {
        notify(`Error: ${error.message}`, "error");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const getRegisterData = async () => {
    if (!id) return;
    setIsLoadingPage(true);
    try {
      const response = await getOne({
        id: id,
        endpoint: 'unidades-medida',
      });
      
      if (!response || typeof response !== 'object') {
        throw new Error("La respuesta del servidor no contiene datos válidos");
      }
      
      const unidadData: UnidadDeMedida = {
        ...base_unidad,
        ...response,
        id: response.id,
        denominacion: response.denominacion || '',
        abreviatura: response.abreviatura || '',
        // Asegurar que activa tenga un valor booleano
        activa: response.activa === undefined ? true : response.activa,
      };
      
      console.log("Datos procesados para el formulario:", unidadData);
      setUnidadDeMedida(unidadData);
      notify("Datos cargados correctamente", "success");
    } catch (err) {
      const error = err as AxiosError;
      if (error.response?.status === 404) {
        notify("La unidad de medida solicitada no existe", "error");
      } else if (error.response?.status === 500) {
        notify("Error en el servidor. Intente nuevamente más tarde", "error");
      } else {
        notify(`Error al cargar datos: ${error.message}`, "error");
      }
      setUnidadDeMedida(base_unidad);
    } finally {
      setIsLoadingPage(false);
    }
  };

  useEffect(() => {
    if (id) {
      getRegisterData();
    } else {
      setUnidadDeMedida(base_unidad);
    }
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
        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          <div className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col ">
              <h2 className=" text-center text-2xl font-bold text-neutral-800 dark:text-neutral-100  lg:text-4xl">
                {id === undefined ? (
                  <>
                    <span className="block">Carga de registro </span>
                  </>
                ) : (
                  <>
                    <span>Edición de registro </span>
                  </>
                )}
              </h2>{' '}
              <h3 className="mb-4 text-start  text-xl font-bold text-amber-400 md:mb-6 ">
                Unidad de Medida
              </h3>
            </div>
            {id !== undefined && <HardDeleteButton id={id} endpoint={'unidades-medida'} />}
          </div>

          <form
            className={`mx-auto grid max-w-2xl  gap-4 text-end dark:text-neutral-100  sm:grid-cols-3 lg:gap-10`}
            onSubmit={(e) => handleSubmit(e)}
          >
            <label htmlFor="denominacion" className="lg:text-2xl">
              Denominacion
            </label>
            <input
              name={'denominacion'}
              id={'denominacion'}
              className="col-span-2 w-full rounded border bg-neutral-50 px-3 py-2 text-neutral-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, unidadDeMedida, setUnidadDeMedida)}
              value={unidadDeMedida.denominacion || ''}
              placeholder="Denominación..."
              required
            />
            <label htmlFor="abreviatura" className="lg:text-2xl">
              Abreviatura
            </label>
            <input
              name={'abreviatura'}
              id={'abreviatura'}
              className="col-span-2 w-full rounded border bg-neutral-50 px-3 py-2 text-neutral-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, unidadDeMedida, setUnidadDeMedida)}
              value={unidadDeMedida.abreviatura || ''}
              placeholder="Abreviatura..."
              required
            />
            
            <label htmlFor="activa" className="lg:text-2xl">
              Estado
            </label>
            <div className="col-span-2 flex items-center">
              <input
                name={'activa'}
                id={'activa'}
                type="checkbox"
                className="h-5 w-5 rounded border-gray-300 text-amber-500 focus:ring-amber-400"
                onChange={(e) => handleCheckboxChange(e, unidadDeMedida, setUnidadDeMedida)}
                checked={unidadDeMedida.activa !== false}
              />
              <label htmlFor="activa" className="ml-2 text-sm text-gray-700 dark:text-neutral-100">
                Unidad de medida activa
              </label>
            </div>
            
            <div className="sm:col-span-3 flex justify-end mt-6 pt-6 border-t border-border-dark-subtle">
              <Button 
                type="submit" 
                content={isSubmitting ? 
                  <span className="flex items-center gap-2">
                    <ClipLoader size={20} color="#10141D" />
                    <span>Guardando...</span>
                  </span> : 
                  (id ? "Actualizar Unidad" : "Crear Unidad")
                }
                disabled={isSubmitting}
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover focus:ring-2 focus:ring-accent-cyan focus:ring-offset-2 focus:ring-offset-dark-surface font-semibold px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center"
              />
            </div>
          </form>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
