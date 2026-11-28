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
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark, faTags } from '@fortawesome/free-solid-svg-icons';
import { useAuth0 } from '@auth0/auth0-react';
import { AxiosError } from 'axios';
import { ABMFormHeader } from '../../ABM/Common/ABMFormHeader';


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
      <div className="flex justify-center items-center py-16">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg">Cargando datos de la categoría...</p>
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12 lg:py-16 font-body">
      <div className="mx-auto max-w-screen-md px-4 md:px-8">
        <ABMFormHeader
          title={isNew ? 'Nuevo Rubro' : 'Editar Rubro'}
          icon={faTags}
          backPath={'/employee/ABM/RubroArticulos'}
          onSave={() => document.getElementById('rubro-form')?.requestSubmit()}
          saving={isSubmitting}
          confirmOnBack={true}
          confirmOnSave={true}
        />
        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">

          <form
            id="rubro-form"
            className={`grid grid-cols-1 gap-y-5 text-text-dark-secondary`}
            onSubmit={(e) => handleSubmit(e)}
          >
            {/* Denominaci��n */}
            <div className="flex flex-col gap-2">
            <label htmlFor="denominacion" className="text-sm font-medium">Denominación</label>
            <input
              name={'denominacion'}
              id={'denominacion'}
              className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={(e) => handleChange(e)}
              value={categoria.denominacion || ''}
              placeholder="Ej: Pizzas Cyberpunk"
              required
            />
            <p className="text-xs text-text-dark-secondary/70 italic">Ej: Pizzas Cyberpunk</p>
            </div>

            {/* Categoría Padre */}
            <div className="flex flex-col gap-2">
            <label htmlFor="idRubroPadre" className="text-sm font-medium">Rubro Padre</label>
            <div className="flex items-center gap-3 flex-wrap">
              {(!categoria.idRubroPadre && !categoria.rubroPadre) ? (
                <>
                  <span className="flex-grow rounded-lg border border-border-dark-subtle bg-dark-primary min-h-[42px] px-4 py-2.5 text-sm text-text-dark-secondary flex items-center">No hay rubro padre</span>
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
                    {categoria.rubroPadre?.denominacion || (categoria.idRubroPadre ? `ID: ${categoria.idRubroPadre}` : 'No disponible')}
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
                    content={<FontAwesomeIcon icon={faXmark} />}
                    title="Quitar"
                    className="h-[42px] px-3 rounded-lg border border-accent-magenta text-accent-magenta hover:bg-accent-magenta hover:text-dark-primary transition-colors flex items-center justify-center"
                  />
                </>
              )}
            </div>
            <p className="text-xs text-text-dark-secondary">Selecciona un rubro padre si corresponde.</p>
            </div>

          </form>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
