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
import { ClipLoader } from 'react-spinners';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { AxiosError } from 'axios';
import { HardDeleteButton } from '../../Botones/HardDeleteButton';
import { getOne } from '../../../API/Requests/BaseRequests';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';
import { Loader } from '../../Loader/Loader';

export const IngredienteAddOrUpdate = () => {
  const { id } = useParams();
  const [ingrediente, setIngrediente] = useState<ArticuloInsumo>(base_ingredient);
  const [categoria, setCategoria] = useState<RubroArticulo>(base_category);
  const [unidadDeMedida, setUnidadDeMedida] = useState<UnidadDeMedida>(base_unidad);
  const [imagen, setImagen] = useState<File | null>(null);
  const [isLoading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    
    try {
      if (!categoria.id) {
        notify('Debes seleccionar una categoría para el ingrediente', 'error');
        setLoading(false);
        return;
      }
      
      if (!unidadDeMedida.id) {
        notify('Debes seleccionar una unidad de medida para el ingrediente', 'error');
        setLoading(false);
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
          setLoading(false);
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
      setLoading(false);
    }
  }

  const setPropsOfExistentIngredient = async () => {
    try {
      setLoading(true);
      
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
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id !== undefined) {
      setPropsOfExistentIngredient();
    }
  }, [id]);

  return (
    <div className="relative bg-neutral-100 py-6 dark:bg-neutral-800 sm:py-8 lg:py-12 ">
      {isLoading ? (
        <Loader texto="Cargando datos del ingrediente..." closeLoading={setLoading} />
      ) : (
        <div className="mx-auto max-w-screen-xl px-4 md:px-8 lg:px-20">
          <div className="mb-5 flex w-full items-center justify-between ">
            <div className="flex flex-col ">
              <h2 className=" text-center text-2xl font-bold text-gray-800 dark:text-neutral-100  lg:text-4xl">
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
                Ingrediente | Artículo - Insumo
              </h3>
            </div>
            {id !== undefined && <HardDeleteButton id={id} endpoint={'articulos-insumo'} />}
          </div>

          <form
            encType="multipart/form-data"
            className={`mx-auto grid max-w-2xl items-center gap-4 text-end dark:text-neutral-100 sm:grid-cols-3 lg:gap-10`}
            onSubmit={(e) => handleSubmit(e)}
          >
            <label htmlFor="denominacion" className="lg:text-2xl">
              Denominación
            </label>
            <input
              name={'denominacion'}
              id={'denominacion'}
              type="text"
              placeholder="Denominación..."
              className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, ingrediente, setIngrediente)}
              value={ingrediente.denominacion || ''}
              required
            />
            <label htmlFor="precioCompra" className="lg:text-2xl">
              Precio de Compra
            </label>
            <input
              name={'precioCompra'}
              id={'precioCompra'}
              type="number"
              placeholder="Precio de Compra..."
              className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, ingrediente, setIngrediente)}
              value={ingrediente.precioCompra || ''}
              required
            />
            <label htmlFor="stockActual" className="lg:text-2xl">
              Stock Actual
            </label>
            <input
              name={'stockActual'}
              id={'stockActual'}
              type="number"
              className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, ingrediente, setIngrediente)}
              placeholder="Stock Actual..."
              value={ingrediente.stockActual || ''}
              required
            />
            <label htmlFor="stockMinimo" className="lg:text-2xl">
              Stock Mínimo
            </label>
            <input
              name={'stockMinimo'}
              id={'stockMinimo'}
              type="number"
              className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, ingrediente, setIngrediente)}
              value={ingrediente.stockMinimo || ''}
              placeholder="Stock Mínimo..."
              required
            />
            <label htmlFor="urlImagen" className="lg:text-2xl">
              Imagen del insumo
            </label>
            <div className="col-span-2 flex flex-col gap-3">
              {id !== undefined && ingrediente.urlImagen && (
                <img
                  src={ingrediente.urlImagen?.toString()}
                  alt={'Vista previa del insumo'}
                  className="mx-auto h-72 w-full rounded-md border-4 border-amber-400 object-cover mix-blend-multiply dark:border-neutral-400 dark:mix-blend-normal"
                />
              )}
              {imagen && !ingrediente.urlImagen && (
                <div className="mx-auto text-center">
                  <p className="mb-2">Vista previa de la imagen seleccionada:</p>
                  <img
                    src={URL.createObjectURL(imagen)}
                    alt={'Vista previa seleccionada'}
                    className="mx-auto h-72 w-full rounded-md border-4 border-amber-400 object-cover mix-blend-multiply dark:border-neutral-400 dark:mix-blend-normal"
                  />
                </div>
              )}

              <input
                name="imagen"
                id="imagen"
                type="file"
                accept="image/*"
                className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
                ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
                onChange={(e) => handleImageChange(e, imagen, setImagen)}
                {...(id === undefined ? { required: true } : {})}
              />
              <small className="text-start text-neutral-500 dark:text-neutral-400">
                {id ? "Sube una nueva imagen solo si deseas cambiar la actual" : "Selecciona una imagen para el insumo"}
              </small>
            </div>
            <label htmlFor="idRubroPadre" className="col-span-1 lg:text-2xl">
              Categoría
            </label>
            <div className="col-span-2 flex items-center gap-5">
              {!categoria.id && (
                <>
                  <label>No posee</label>
                  <CategoryModal 
                    setRubroArticulo={setCategoria} 
                    id={ingrediente.id && ingrediente.id !== "undefined" ? ingrediente.id : undefined} 
                  />
                </>
              )}
              {categoria.id && (
                <>
                  <span
                    className="col-span-2 w-full rounded border bg-neutral-100 px-3 py-2 text-start text-neutral-800 outline-none
              ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
                  >
                    {categoria.denominacion || 'Categoría seleccionada'}
                  </span>
                  <Button
                    callback={() => {
                      setCategoria(base_category);
                    }}
                    type="button"
                    content="x"
                    color="rojo"
                  />
                </>
              )}
            </div>

            <label htmlFor="idRubroPadre" className="col-span-1 lg:text-2xl">
              Unidad de Medida
            </label>
            <div className="col-span-2 flex items-center gap-5">
              {!unidadDeMedida.id && (
                <>
                  <label>No posee</label>
                  <UnidadDeMedidaModal setUnidadDeMedida={setUnidadDeMedida} id={unidadDeMedida.id} />
                </>
              )}
              {unidadDeMedida.id && (
                <>
                  <span
                    className="col-span-2 w-full rounded border bg-neutral-100 px-3 py-2 text-start text-neutral-800 outline-none
              ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
                  >
                    {unidadDeMedida.denominacion}
                  </span>
                  <Button
                    callback={() => {
                      setUnidadDeMedida(base_unidad);
                    }}
                    type="button"
                    content="x"
                    color="rojo"
                  />
                </>
              )}
              <input
                name="idUnidadMedida"
                id="idUnidadMedida"
                type="hidden"
                className="hidden"
                value={unidadDeMedida.id ? String(unidadDeMedida.id) : ''}
                readOnly
              />
              <input
                name="idRubroArticulo"
                id="idRubroArticulo"
                type="hidden"
                className="hidden"
                value={categoria.id ? String(categoria.id) : ''}
                readOnly
              />
            </div>

            <div className="col-span-3 flex w-full justify-end gap-3">
              <Button
                type="submit"
                content={id ? 'Actualizar' : 'Crear'}
                fullsize={true}
              />
              {isLoading && (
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
          <ToastAlert />
        </div>
      )}
    </div>
  );
};
