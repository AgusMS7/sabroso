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
import { ClipLoader } from 'react-spinners';
import { AxiosError } from 'axios';
import { handleChange, handleCheckboxChange } from '../../../Utils/FormUtils';
import { Loader } from '../../Loader/Loader';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';

export const UnidadDeMedidaAddOrUpdate = () => {
  const { id } = useParams();
  const [unidadDeMedida, setUnidadDeMedida] = useState<UnidadDeMedida>(base_unidad);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    console.log("UnidadDeMedidaAddOrUpdate - Componente montado");
    console.log("ID de URL:", id);
  }, [id]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    console.log("Enviando formulario...", unidadDeMedida);
    
    try {
      const dataToSend = {
        ...unidadDeMedida,
        denominacion: unidadDeMedida.denominacion || '',
        abreviatura: unidadDeMedida.abreviatura || '',
      };
      
      console.log("Datos a enviar:", dataToSend);
      
      if (id) {
        const response = await updateThrottled({
          endpoint: 'unidades-medida',
          object: dataToSend,
          id: id,
        });
        console.log("Actualización exitosa:", response);
      } else {
        const response = await saveThrottled({
          endpoint: 'unidades-medida',
          object: dataToSend,
        });
        console.log("Creación exitosa:", response);
      }
      
      notify("Operación completada con éxito", "success");
      setTimeout(() => {
        navigate('/employee/ABM/UnidadDeMedida');
      }, DELAYED_REDIRECT_COMMON_TIME);
    } catch (err) {
      console.error("Error en handleSubmit:", err);
      const error = err as AxiosError;
      
      if (error.response?.data) {
        notify(`Error: ${JSON.stringify(error.response.data)}`, "error");
      } else {
        notify(`Error: ${error.message}`, "error");
      }
    } finally {
      setLoading(false);
    }
  }

  const getRegisterData = async () => {
    if (!id) return;
    
    // No convertimos el ID a número ya que puede ser un UUID (string)
    setLoading(true);
    console.log("Cargando unidad de medida con ID:", id);
    console.log("URL API configurada:", import.meta.env.VITE_API_SERVER_URL);
    
    try {
      // Intento directo usando fetch para depurar
      const apiUrl = `${import.meta.env.VITE_API_SERVER_URL}/unidades-medida/${id}`;
      console.log("URL completa para obtener unidad:", apiUrl);
      
      const fetchResponse = await fetch(apiUrl);
      const jsonData = await fetchResponse.json();
      console.log("Respuesta directa de fetch:", jsonData);
      
      // Ahora usamos getOne pasando el ID directamente
      const response = await getOne({
        id: id,
        endpoint: 'unidades-medida',
      });
      
      console.log("Datos recibidos de la API (getOne):", response);
      
      if (!response || typeof response !== 'object') {
        throw new Error("La respuesta del servidor no contiene datos válidos");
      }
      
      // Asegurar que todos los campos requeridos estén presentes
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
      console.error("Error al cargar datos:", err);
      const error = err as AxiosError;
      
      if (error.response?.status === 404) {
        notify("La unidad de medida solicitada no existe", "error");
      } else if (error.response?.status === 500) {
        notify("Error en el servidor. Intente nuevamente más tarde", "error");
      } else {
        notify(`Error: ${error.message}`, "error");
      }
      
      // En caso de error, asegurarse de mantener la form vacía/default
      setUnidadDeMedida(base_unidad);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      getRegisterData();
    } else {
      // Reset form cuando no hay ID (nuevo registro)
      setUnidadDeMedida(base_unidad);
    }
  }, [id]);

  return (
    <div className="relative bg-neutral-100 py-6 dark:bg-neutral-800 sm:py-8 lg:py-12 ">
      {loading ? (
        <Loader texto="Cargando datos de unidad de medida" closeLoading={setLoading} />
      ) : (
        <div className="mx-auto max-w-screen-xl px-4 md:px-8 lg:px-20">
          <div className="mb-10 flex w-full items-center justify-between md:mb-16">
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
            
            <div className="relative z-0 col-span-3 flex w-full gap-3">
              <Button type="submit" content={id ? "Actualizar" : "Agregar"} fullsize={true} />
              {loading && (
                <div className="absolute -right-20 flex items-center">
                  <ClipLoader
                    size={45}
                    aria-label="Loading Spinner"
                    data-testid="loader"
                    color=""
                  />
                </div>
              )}
            </div>
          </form>
        </div>
      )}
      <ToastAlert />
    </div>
  );
};
