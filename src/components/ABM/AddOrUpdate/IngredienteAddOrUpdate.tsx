import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  base_category,
  base_ingredient,
  base_unidad,
} from '../../../Interfaces/ABM/InterfaceDelivery';
import { ArticuloInsumo } from '../../../Interfaces/ABM/ArticuloInsumo';
import { RubroArticulo } from '../../../Interfaces/ABM/RubroArticulo';
import { UnidadDeMedidaModal } from './Modal/UnidadDeMedidaModal';
import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida';
import { CategoryModal } from './Modal/CategoriaModal';
import {
  createIngredienteThrottled,
  updateIngredienteThrottled,
} from '../../../API/Requests/IngredienteRequests/IngredienteRequests';
import { handleChange, handleImageChange } from '../../../Utils/FormUtils';
import { Button } from '../../Botones/Button';
import { ClipLoader, MoonLoader } from 'react-spinners';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { AxiosError } from 'axios';
import { HardDeleteButton } from '../../Botones/HardDeleteButton';
import { getOne } from '../../../API/Requests/BaseRequests';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';

export const IngredienteAddOrUpdate = () => {
  const { id } = useParams();
  const [ingrediente, setIngrediente] = useState<ArticuloInsumo>(base_ingredient);
  const [categoria, setCategoria] = useState<RubroArticulo>(base_category);
  const [unidadDeMedida, setUnidadDeMedida] = useState<UnidadDeMedida>(base_unidad);
  const [imagen, setImagen] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      if (!categoria.id) {
        notify('Debes seleccionar una categoría para el ingrediente', 'error');
        setIsSubmitting(false);
        return;
      }
      
      if (!unidadDeMedida.id) {
        notify('Debes seleccionar una unidad de medida para el ingrediente', 'error');
        setIsSubmitting(false);
        return;
      }
      
      // Preparar los datos del ingrediente con los IDs de categoría y unidad de medida
      const ingredienteData: ArticuloInsumo = {
        ...ingrediente,
        denominacion: ingrediente.denominacion || '',
        precioCompra: ingrediente.precioCompra || 0,
        stockActual: ingrediente.stockActual || 0,
        stockMinimo: ingrediente.stockMinimo || 0,
        // Usar los IDs directamente de los objetos seleccionados
        rubroArticuloId: categoria.id,
        unidadMedidaId: unidadDeMedida.id
      };
      
      console.log('Datos del ingrediente a enviar:', ingredienteData);
      console.log('ID de Rubro:', categoria.id, 'Tipo:', typeof categoria.id);
      console.log('ID de Unidad de Medida:', unidadDeMedida.id, 'Tipo:', typeof unidadDeMedida.id);
      
      notify(`${id ? 'Actualizando' : 'Creando'} ingrediente... Por favor espera`, 'info');
      
      if (id) {
        // Actualizar ingrediente existente
        await updateIngredienteThrottled({
          id: id,
          imagen: imagen,
          ingrediente: ingredienteData
        });
      } else {
        // Crear nuevo ingrediente
        if (!imagen) {
          notify('Debes seleccionar una imagen para el ingrediente', 'error');
          setIsSubmitting(false);
          return;
        }
        
        await createIngredienteThrottled({
          imagen: imagen,
          ingrediente: ingredienteData
        });
      }
      
      // Mostrar notificación adicional antes de redirigir
      notify(`Operación exitosa. Redirigiendo a la lista de ingredientes...`, 'success');
      
      setTimeout(() => {
        navigate('/employee/ABM/Ingredientes');
      }, DELAYED_REDIRECT_COMMON_TIME);
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error en el envío del formulario:', error);
      
      if (error.response) {
        console.error('Respuesta del servidor:', error.response.data);
        notify(`Error del servidor: ${JSON.stringify(error.response.data)}`, 'error');
      } else {
        notify(`Error: ${error.message}`, 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const setPropsOfExistentIngredient = async () => {
    try {
      setIsLoadingPage(true);
      
      if (!id) {
        throw new Error('ID no proporcionado');
      }
      
      console.log('Cargando ingrediente con ID:', id);
      
      // Obtener datos del ingrediente
      const ingredienteData = await getOne({
        id: id,
        endpoint: 'articulos-insumo'
      });
      
      console.log('Datos del ingrediente recibidos:', ingredienteData);
      
      // Si hay datos relacionados, configurarlos
      if (ingredienteData.rubroArticulo) {
        setCategoria(ingredienteData.rubroArticulo);
      } else if (ingredienteData.rubroArticuloId || ingredienteData.idRubroArticulo) {
        // Intentar cargar la categoría si solo tenemos el ID
        try {
          const rubroId = ingredienteData.rubroArticuloId || ingredienteData.idRubroArticulo;
          const rubroData = await getOne({
            id: rubroId,
            endpoint: 'rubros-articulos'
          });
          setCategoria(rubroData);
        } catch (err) {
          console.error('Error al cargar datos de la categoría:', err);
        }
      }
      
      if (ingredienteData.unidadMedida) {
        setUnidadDeMedida(ingredienteData.unidadMedida);
      } else if (ingredienteData.unidadMedidaId || ingredienteData.idUnidadMedida) {
        // Intentar cargar la unidad de medida si solo tenemos el ID
        try {
          const unidadId = ingredienteData.unidadMedidaId || ingredienteData.idUnidadMedida;
          const unidadData = await getOne({
            id: unidadId,
            endpoint: 'unidades-medida'
          });
          setUnidadDeMedida(unidadData);
        } catch (err) {
          console.error('Error al cargar datos de la unidad de medida:', err);
        }
      }
      
      setIngrediente(ingredienteData);
    } catch (err) {
      console.error('Error al cargar datos del ingrediente:', err);
      const error = err as AxiosError;
      notify(`Error al cargar datos: ${error.message}`, 'error');
    } finally {
      setIsLoadingPage(false);
    }
  };

  useEffect(() => {
    if (id !== undefined) {
      setPropsOfExistentIngredient();
    }
  }, [id]);

  if (isLoadingPage) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg">Cargando datos del ingrediente...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="mx-auto max-w-screen-lg px-4 md:px-8">
        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          <div className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="mb-4 sm:mb-0">
              <h2 className="text-center sm:text-left text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
                {id === undefined ? 'Nuevo Ingrediente CyberChic' : 'Editar Ingrediente CyberChic'}
              </h2>
              <p className="text-center sm:text-left text-md text-accent-cyan font-medium">
                Artículo Insumo para la Cocina del Futuro
              </p>
            </div>
            {id !== undefined && 
              <HardDeleteButton 
                id={id} 
                endpoint={'articulos-insumo'} 
              />}
          </div>

          <form
            encType="multipart/form-data"
            className={`grid grid-cols-1 sm:grid-cols-6 gap-x-6 gap-y-5 items-center text-text-dark-secondary`}
            onSubmit={(e) => handleSubmit(e)}
          >
            <label htmlFor="denominacion" className="sm:col-span-2 sm:text-right text-sm font-medium">Denominación</label>
            <input
              name={'denominacion'}
              id={'denominacion'}
              type="text"
              placeholder="Ej: Tomate Triturado Cyber" 
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={(e) => handleChange(e, ingrediente, setIngrediente)}
              value={ingrediente.denominacion || ''}
              required
            />

            <label htmlFor="precioCompra" className="sm:col-span-2 sm:text-right text-sm font-medium">Precio de Compra</label>
            <input
              name={'precioCompra'}
              id={'precioCompra'}
              type="number"
              placeholder="Ej: 1500"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={(e) => handleChange(e, ingrediente, setIngrediente)}
              value={ingrediente.precioCompra || ''}
              required
              step="0.01"
            />

            <label htmlFor="stockActual" className="sm:col-span-2 sm:text-right text-sm font-medium">Stock Actual</label>
            <input
              name={'stockActual'}
              id={'stockActual'}
              type="number"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={(e) => handleChange(e, ingrediente, setIngrediente)}
              placeholder="Ej: 100"
              value={ingrediente.stockActual || ''}
              required
            />

            <label htmlFor="stockMinimo" className="sm:col-span-2 sm:text-right text-sm font-medium">Stock Mínimo</label>
            <input
              name={'stockMinimo'}
              id={'stockMinimo'}
              type="number"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={(e) => handleChange(e, ingrediente, setIngrediente)}
              value={ingrediente.stockMinimo || ''}
              placeholder="Ej: 20"
              required
            />

            <label htmlFor="urlImagen" className="sm:col-span-2 sm:text-right text-sm font-medium self-start pt-2">Imagen</label>
            <div className="sm:col-span-4 flex flex-col gap-3">
              {(id !== undefined && ingrediente.urlImagen && !imagen) && (
                <img
                  src={ingrediente.urlImagen?.toString()}
                  alt={'Vista previa del insumo'}
                  className="w-full max-w-xs h-auto rounded-lg border-2 border-border-dark-subtle object-cover shadow-md self-start"
                />
              )}
              {imagen && (
                <div className="self-start">
                  <p className="mb-1 text-xs text-text-dark-secondary">Nueva imagen seleccionada:</p>
                  <img
                    src={URL.createObjectURL(imagen)}
                    alt={'Vista previa seleccionada'}
                    className="w-full max-w-xs h-auto rounded-lg border-2 border-accent-cyan object-cover shadow-md"
                  />
                </div>
              )}
              <input
                name="imagen"
                id="imagen"
                type="file"
                accept="image/*"
                className="file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-accent-cyan file:text-dark-primary hover:file:bg-accent-cyan-hover w-full text-sm text-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan rounded-lg border border-border-dark-subtle bg-dark-primary cursor-pointer"
                onChange={(e) => handleImageChange(e, imagen, setImagen)}
                {...(id === undefined ? { required: true } : {})}
              />
              <small className="text-xs text-text-dark-secondary/80">
                {id ? "Sube una nueva imagen solo si deseas cambiar la actual." : "Selecciona una imagen para el insumo."}
              </small>
            </div>

            <label htmlFor="idRubroPadre" className="sm:col-span-2 sm:text-right text-sm font-medium">Categoría</label>
            <div className="sm:col-span-4 flex items-center gap-3 flex-wrap">
              {categoria.id ? (
                <>
                  <span
                    className="flex-grow rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary truncate"
                  >
                    {categoria.denominacion || 'Categoría seleccionada'}
                  </span>
                  <Button
                    callback={() => setCategoria(base_category)}
                    type="button"
                    content="Quitar"
                    className="text-xs border border-accent-magenta text-accent-magenta hover:bg-accent-magenta hover:text-dark-primary px-3 py-1.5 rounded-md transition-colors"
                  />
                </>
              ) : (
                <>
                  <span className="text-sm text-text-dark-secondary/80">No seleccionada</span>
                  <CategoryModal 
                    setRubroArticulo={setCategoria} 
                    id={ingrediente.id && ingrediente.id !== "undefined" ? ingrediente.id : undefined} 
                  />
                </>
              )}
            </div>

            <label htmlFor="idUnidadMedida" className="sm:col-span-2 sm:text-right text-sm font-medium">Unidad de Medida</label>
            <div className="sm:col-span-4 flex items-center gap-3 flex-wrap">
              {unidadDeMedida.id ? (
                <>
                  <span
                    className="flex-grow rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary truncate"
                  >
                    {unidadDeMedida.denominacion}
                  </span>
                  <Button
                    callback={() => setUnidadDeMedida(base_unidad)}
                    type="button"
                    content="Quitar"
                    className="text-xs border border-accent-magenta text-accent-magenta hover:bg-accent-magenta hover:text-dark-primary px-3 py-1.5 rounded-md transition-colors"
                  />
                </>
              ) : (
                <>
                  <span className="text-sm text-text-dark-secondary/80">No seleccionada</span>
                  <UnidadDeMedidaModal setUnidadDeMedida={setUnidadDeMedida} id={unidadDeMedida.id} />
                </>
              )}
            </div>
            
            <input name="idUnidadMedida" type="hidden" value={unidadDeMedida.id || ''} />
            <input name="idRubroArticulo" type="hidden" value={categoria.id || ''} />

            <div className="sm:col-span-6 flex justify-end mt-6 pt-6 border-t border-border-dark-subtle">
              <Button
                type="submit"
                content={isSubmitting ? 
                  <span className="flex items-center gap-2">
                    <ClipLoader size={20} color="#10141D" />
                    <span>Guardando...</span>
                  </span> : 
                  (id ? 'Actualizar Ingrediente' : 'Crear Ingrediente')
                }
                disabled={isSubmitting}
                className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover focus:ring-2 focus:ring-accent-cyan focus:ring-offset-2 focus:ring-offset-dark-surface font-semibold px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center"
              />
            </div>
          </form>
          <ToastAlert />
        </div>
      </div>
    </div>
  );
};
