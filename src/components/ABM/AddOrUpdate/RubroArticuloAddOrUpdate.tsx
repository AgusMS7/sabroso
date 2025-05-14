import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  save,
  saveThrottled,
  throttleConfig,
  update,
  updateThrottled,
  getOne
} from '../../../API/Requests/BaseRequests';
import { RubroArticulo } from '../../../Interfaces/ABM/RubroArticulo';
import { base_category } from '../../../Interfaces/ABM/InterfaceDelivery';
import { CategoryModal } from './Modal/CategoriaModal';
import { getAllFathers } from '../../../API/Requests/CategoriaRequests/CategoriaRequests';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { ClipLoader } from 'react-spinners';
import { AxiosError } from 'axios';
import { Loader } from '../../Loader/Loader';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';
import { HardDeleteButton } from '../../Botones/HardDeleteButton';

export const RubroArticuloAddOrUpdate = () => {
  const { id } = useParams<{ id?: string }>();
  const [categoria, setCategoria] = useState<RubroArticulo>(base_category);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [isNew, setIsNew] = useState(true);

  // Determinar si es una creación nueva o una edición
  useEffect(() => {
    if (id && id !== 'undefined' && id !== 'null') {
      setIsNew(false);
    } else {
      setIsNew(true);
    }
  }, [id]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Preparar los datos para enviar al backend
      const dataToSend = {
        denominacion: categoria.denominacion || '',
        rubroPadreId: categoria.idRubroPadre || null
      };
      
      console.log("Enviando datos:", dataToSend);
      
      if (!isNew && id) {
        // Actualizar categoría existente
        await updateThrottled({
          endpoint: 'rubros-articulos',
          object: dataToSend,
          id: id
        });
        notify('Categoría actualizada correctamente', 'success');
      } else {
        // Crear nueva categoría
        await saveThrottled({
          endpoint: 'rubros-articulos',
          object: dataToSend
        });
        notify('Categoría creada correctamente', 'success');
      }
      
      setTimeout(() => {
        navigate('/employee/ABM/RubroArticulos');
      }, DELAYED_REDIRECT_COMMON_TIME);
    } catch (err) {
      const error = err as AxiosError;
      
      if (error.response?.data) {
        notify(`Error: ${JSON.stringify(error.response.data)}`, 'error');
      } else {
        notify(`Error: ${error.message}`, 'error');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setCategoria({
      ...categoria,
      [e.target.name]: e.target.value,
    });
  }

  const setPropsOfExistentCategoria = async () => {
    if (!id || id === 'undefined' || id === 'null') {
      console.log('ID no válido, operación cancelada');
      return;
    }
    
    setLoading(true);
    try {
      console.log(`Cargando datos para ID: "${id}"`);
      
      // Obtener datos de la categoría por ID
      const response = await getOne({
        endpoint: 'rubros-articulos',
        id: id
      });
      
      console.log('Datos de categoría recibidos:', response);
      
      if (response) {
        setCategoria(response);
      }
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error al cargar datos de la categoría:', error);
      
      if (error.response?.status === 404) {
        notify('No se encontró la categoría solicitada', 'error');
        // Redireccionar a la lista después de un tiempo
        setTimeout(() => {
          navigate('/employee/ABM/RubroArticulos');
        }, 2000);
      } else if (error.response?.data) {
        notify(`Error: ${JSON.stringify(error.response.data)}`, 'error');
      } else {
        notify(`Error: ${error.message}`, 'error');
      }
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    if (!isNew) {
      setPropsOfExistentCategoria();
    }
  }, [isNew]);

  return (
    <div className="relative min-h-600 bg-neutral-100 py-6 dark:bg-neutral-800 sm:py-8 lg:py-12 ">
      {loading ? (
        <Loader texto="Cargando registros" closeLoading={setLoading} />
      ) : (
        <div className="mx-auto max-w-screen-xl px-4 md:px-8 lg:px-20">
          <div className="mb-10 flex w-full items-center justify-between md:mb-16">
            <div className="flex flex-col ">
              <h2 className=" text-center text-2xl font-bold text-neutral-800 dark:text-neutral-100  lg:text-4xl">
                {isNew ? (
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
                Categoría | Rubro - Artículo
              </h3>
            
            </div>
            {!isNew && id && <HardDeleteButton id={id} endpoint='rubros-articulos' />}
          </div>

          <form
            className={`mx-auto grid max-w-2xl items-center gap-4 text-end dark:text-neutral-100 sm:grid-cols-3 lg:gap-10`}
            onSubmit={(e) => handleSubmit(e)}
          >
            <label htmlFor="denominacion" className="lg:text-2xl">
              Denominación
            </label>
            <input
              name={'denominacion'}
              id={'denominacion'}
              className="col-span-2 w-full rounded border bg-neutral-50 px-3 py-2 text-neutral-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e)}
              value={categoria.denominacion || ''}
              placeholder="Denominación..."
              required
            />

            <label htmlFor="idRubroPadre" className="col-span-1 lg:text-2xl">
              Categoría padre
            </label>
            <div className="col-span-2 flex items-center gap-5">
              {categoria.idRubroPadre === null && categoria.rubroPadre === null && (
                <>
                  <label>No posee</label>
                  <CategoryModal 
                    setRubroArticuloPadre={setCategoria} 
                    id={categoria.id && categoria.id !== "undefined" ? categoria.id : undefined} 
                  />
                </>
              )}
              {(categoria.rubroPadre !== null || categoria.idRubroPadre !== null) && (
                <>
                  <span
                    className="col-span-2 w-full rounded border bg-neutral-100 px-3 py-2 text-start text-neutral-800 outline-none
              ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
                  >
                    {categoria.rubroPadre?.denominacion || 'Rubro padre seleccionado'}
                  </span>
                  <Button
                    callback={() => {
                      setCategoria((prevCategoria) => ({
                        ...prevCategoria,
                        idRubroPadre: null,
                        rubroPadre: null,
                      }));
                    }}
                    type="button"
                    content="x"
                    color="rojo"
                  />
                </>
              )}
            </div>

            <div className="relative z-0 col-span-3 flex w-full gap-3">
              <Button type="submit" content={isNew ? "Agregar" : "Actualizar"} fullsize={true} />
              {loading && (
                <div className="absolute -right-20 flex items-center">
                  <ClipLoader size={45} aria-label="Loading Spinner" data-testid="loader" />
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
