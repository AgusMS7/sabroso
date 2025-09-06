import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  saveThrottled,
  updateThrottled,
  getOne
} from '../../../API/Requests/BaseRequests';
import { RubroArticulo } from '../../../Interfaces/ABM/RubroArticulo';
import { base_category } from '../../../Interfaces/ABM/InterfaceDelivery';
import { CategoryModal } from './Modal/CategoriaModal';
import { notify, ToastAlert } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { ClipLoader, MoonLoader } from 'react-spinners';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useAuth0 } from '@auth0/auth0-react';
import { AxiosError } from 'axios';

export const RubroArticuloAddOrUpdate = () => {
  const { id } = useParams<{ id?: string }>();
  const [categoria, setCategoria] = useState<RubroArticulo>(base_category);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const navigate = useNavigate();
  const [isNew, setIsNew] = useState(true);
  const { getAccessTokenSilently } = useAuth0();

  useEffect(() => {
    if (id && id !== 'undefined' && id !== 'null') {
      setIsNew(false);
    } else {
      setIsNew(true);
    }
  }, [id]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const token = await getAccessTokenSilently();
      const dataToSend = {
        denominacion: categoria.denominacion || '',
        rubroPadreId: categoria.idRubroPadre ? String(categoria.idRubroPadre) : null,
        activo: categoria.activo === undefined ? true : categoria.activo
      };

      console.log('🔍 dataToSend:', dataToSend);

      if (!isNew && id) {
        await updateThrottled({
          endpoint: 'rubros-articulos',
          object: dataToSend as any,
          id: id,
          token
        });
        notify('Categoría actualizada correctamente', 'success');
      } else {
        await saveThrottled({
          endpoint: 'rubros-articulos',
          object: dataToSend as any,
          token
        });
        notify('Categoría creada correctamente', 'success');
      }
      
    
        navigate('/employee/ABM/RubroArticulos');
     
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

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setCategoria({
      ...categoria,
      [e.target.name]: e.target.value,
    });
  }

  const setPropsOfExistentCategoria = async () => {
    if (!id || id === 'undefined' || id === 'null') return;

    setIsLoadingPage(true);
    try {
      const token = await getAccessTokenSilently();
      const response = await getOne({
        endpoint: 'rubros-articulos',
        id: id,
        token
      });
      if (response) {
        setCategoria(response);
      }
    } catch (err) {
      const error = err as AxiosError;
      if (error.response?.status === 404) {
        notify('No se encontró la categoría solicitada', 'error');
        setTimeout(() => navigate('/employee/ABM/RubroArticulos'), 2000);
      } else if (error.response?.data) {
        notify(`Error: ${JSON.stringify(error.response.data)}`, 'error');
      } else {
        notify(`Error: ${error.message}`, 'error');
      }
    } finally {
      setIsLoadingPage(false);
    }
  };
  
  useEffect(() => {
    if (!isNew) {
      setPropsOfExistentCategoria();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, id]); // A��adir id a dependencias

  if (isLoadingPage) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg">Cargando datos de la categoría...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="mx-auto max-w-screen-md px-4 md:px-8">
        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <Button
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Rubros</>}
            type="button"
            callback={() => navigate('/employee/ABM/RubroArticulos')}
            className="bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
        </div>
          <div className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="mb-4 sm:mb-0">
              <h2 className="text-center sm:text-left text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
                {isNew ? 'Nuevo Rubro' : 'Editar Rubro'}
              </h2>
              <p className="text-center sm:text-left text-md text-accent-cyan">
                Rubro de Artículo CyberChic
              </p>
            </div>
          </div>

          <form
            className={`grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-5 items-center text-text-dark-secondary`}
            onSubmit={(e) => handleSubmit(e)}
          >
            {/* Denominación */}
            <label htmlFor="denominacion" className="sm:col-span-1 sm:text-right text-sm font-medium">Denominación</label>
            <input
              name={'denominacion'}
              id={'denominacion'}
              className="sm:col-span-2 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={(e) => handleChange(e)}
              value={categoria.denominacion || ''}
              placeholder="Ej: Pizzas Cyberpunk"
              required
            />

            {/* Categoría Padre */}
            <label htmlFor="idRubroPadre" className="sm:col-span-1 sm:text-right text-sm font-medium">Rubro Padre</label>
            <div className="sm:col-span-2 flex items-center gap-3 flex-wrap">
              {(categoria.idRubroPadre === null && categoria.rubroPadre === null) ? (
                <>
                  <span className="text-sm text-text-dark-secondary/80">No posee</span>
                  {/* CategoryModal ya está estilizado */}
                  <CategoryModal 
                    setRubroArticuloPadre={setCategoria} 
                    id={categoria.id && categoria.id !== "undefined" ? categoria.id : undefined} 
                  />
                </>
              ) : (
                <>
                  <span
                    className="flex-grow rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary truncate"
                  >
                    {categoria.rubroPadre?.denominacion || categoria.idRubroPadre || 'Rubro padre seleccionado'}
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
                    content="Quitar"
                    className="text-xs border border-accent-magenta text-accent-magenta hover:bg-accent-magenta hover:text-dark-primary px-3 py-1.5 rounded-md transition-colors"
                  />
                </>
              )}
            </div>

            {/* Botón de Envío */}
            <div className="sm:col-span-3 flex justify-end mt-6 pt-6 border-t border-border-dark-subtle">
              <Button 
                type="submit" 
                content={isSubmitting ? 
                  <span className="flex items-center gap-2">
                    <ClipLoader size={20} color="#10141D" />
                    <span>Guardando...</span>
                  </span> : 
                  (isNew ? "Crear Rubro" : "Actualizar Rubro")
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
