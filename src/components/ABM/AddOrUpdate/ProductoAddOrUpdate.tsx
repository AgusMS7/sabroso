import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { base_ingredient, base_product } from '../../../Interfaces/ABM/InterfaceDelivery';
import { ArticuloInsumo } from '../../../Interfaces/ABM/ArticuloInsumo';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';
import { IngredienteModal } from './Modal/IngredienteModal';
import TablaIngredientes from './Tables/TablaIngredientes';
import { DetalleProducto } from '../../../Interfaces/ABM/DetalleProducto';
import {
  updateProducto,
  createProducto,
  updateProductoThrottled,
  createProductoThrottled,
} from '../../../API/Requests/ProductoRequests/ProductoRequests';
import { getDetalles } from '../../../API/Requests/ProductoRequests/DetalleProductoRequests';
import { handleChange, handleImageChange } from '../../../Utils/FormUtils';
import { Button } from '../../Botones/Button';
import { ClipLoader } from 'react-spinners';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { AxiosError } from 'axios';
import { HardDeleteButton } from '../../Botones/HardDeleteButton';
import { getOne } from '../../../API/Requests/BaseRequests';
import { Loader } from '../../Loader/Loader';
import { calcularCostoEstimado } from '../../../Utils/CalculosUtils';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';

export const ProductoAddOrUpdate = () => {
  const { id } = useParams();
  const [imagen, setImagen] = useState<File | null>(null);
  const [detalle, setDetalle] = useState<DetalleProducto[]>([]);
  const [cantidad, setCantidad] = useState(0);
  const [producto, setProducto] = useState<ArticuloManufacturado>(base_product);
  const [ingrediente, setIngrediente] = useState<ArticuloInsumo>(base_ingredient);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    try {
      console.log('Enviando formulario con datos:', {
        producto,
        detalles: detalle,
        hayImagen: !!imagen,
        id
      });
      
      if (id) {
        // Pasamos el ID sin convertir a número
        await updateProductoThrottled({
          producto: producto,
          detalles: detalle,
          imagen: imagen,
          id: id, // Ya no convertimos a Number
        });
      } else {
        await createProductoThrottled({
          producto: producto,
          detalles: detalle,
          imagen: imagen,
        });
      }
      
      notify('Operación completada con éxito', 'success');
      setTimeout(() => {
        navigate('/employee/ABM/Productos');
      }, DELAYED_REDIRECT_COMMON_TIME);
    } catch (err) {
      console.error('Error al enviar el formulario:', err);
      const error = err as AxiosError;
      notify(`Error: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleIngredientesList(e: React.ChangeEvent<HTMLInputElement>) {
    setIngrediente({
      ...ingrediente,
      [e.target.name]: e.target.value,
    });
  }

  const confirmarIngrediente = () => {
    // Verificar si el ingrediente ya existe en la lista
    const ingredienteExistente = detalle.find(d => 
      (d.idArticuloInsumo === ingrediente.id) || 
      (d.articuloInsumo?.id === ingrediente.id)
    );

    if (ingredienteExistente) {
      // Si el ingrediente ya existe, actualizar su cantidad
      const nuevosDetalles = detalle.map(d => {
        if ((d.idArticuloInsumo === ingrediente.id) || (d.articuloInsumo?.id === ingrediente.id)) {
          // Convertir explícitamente a número para asegurar una suma numérica
          const cantidadActual = parseFloat(d.cantidad?.toString() || '0');
          const cantidadNueva = parseFloat(cantidad?.toString() || '0');
          
          return {
            ...d,
            cantidad: cantidadActual + cantidadNueva
          };
        }
        return d;
      });
      
      setDetalle(nuevosDetalles);
      notify('Se actualizó la cantidad del ingrediente existente', 'success');
    } else {
      // Si es un ingrediente nuevo, agregarlo a la lista
      const nuevoDetalle: DetalleProducto = {
        idArticuloInsumo: ingrediente.id,
        denominacion: ingrediente.denominacion,
        cantidad: cantidad,
        articuloInsumo: ingrediente,
        unidadMedida: ingrediente.unidadMedida,
      };
      setDetalle([...detalle, nuevoDetalle]);
      notify('Se agregó el ingrediente', 'success');
    }
    
    // Resetear los campos
    setCantidad(0);
    setIngrediente(base_ingredient);
  };

  const setPropsOfExistentProduct = async () => {
    try {
      setLoading(true);
      if (!id) {
        throw new Error('ID de producto no proporcionado');
      }
      
      console.log('Cargando producto con ID:', id);
      
      // Pasamos el ID sin convertir a Number para manejar IDs UUID
      const productoData = await getOne({
        id: id,
        endpoint: 'articulos-manufacturados',
      });
      
      console.log('Datos del producto recibidos:', productoData);
      
      // Obtenemos los detalles pasando el ID como string
      const detalleData = await getDetalles({ id });
      console.log('Detalles del producto recibidos:', detalleData);
      
      // Para cada detalle, asegurarse de que tenga toda la información necesaria
      // especialmente que cada articuloInsumo tenga su precioCompra
      if (detalleData && detalleData.length > 0) {
        // Cargar información completa de los artículos insumo si es necesario
        const detallesCompletos = await Promise.all(
          detalleData.map(async (detalle: DetalleProducto) => {
            if (!detalle.articuloInsumo || !detalle.articuloInsumo.precioCompra) {
              try {
                // Si no tiene información completa del artículo insumo, obtenerla
                if (detalle.idArticuloInsumo || detalle.articuloInsumo?.id) {
                  const articuloId = detalle.idArticuloInsumo || detalle.articuloInsumo?.id;
                  console.log(`Obteniendo información completa del artículo ${articuloId}`);
                  
                  const articuloCompleto = await getOne({
                    id: articuloId,
                    endpoint: 'articulos-insumo',
                  });
                  
                  console.log('Artículo completo obtenido:', articuloCompleto);
                  return {
                    ...detalle,
                    articuloInsumo: articuloCompleto
                  };
                }
              } catch (error) {
                console.error('Error al obtener información del artículo:', error);
              }
            }
            return detalle;
          })
        );
        
        console.log('Detalles completos con información de artículos:', detallesCompletos);
        // Actualizamos el estado con los detalles completos
        setDetalle(detallesCompletos);
      } else {
        setDetalle([]);
      }
      
      setProducto(productoData);
      
      // Calcular el costo está implementado en TablaIngredientes a través de useEffect
      console.log('Costo estimado actualizado con los ingredientes cargados');
    } catch (err) {
      console.error('Error al cargar el producto:', err);
      const error = err as AxiosError;
      notify(`Error al cargar el producto: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      setPropsOfExistentProduct();
    }
  }, [id]);

  return (
    <div className="relative bg-neutral-100 py-6 dark:bg-neutral-800 sm:py-8 lg:py-12 ">
      {loading ? (
        <Loader texto="Cargando registros" closeLoading={setLoading} />
      ) : (
        <div className="mx-auto max-w-screen-xl px-4 md:px-8 lg:px-20">
          <div className="mb-5 flex w-full items-center justify-between ">
            <div className="flex flex-col ">
              <h2 className=" text-start text-2xl font-bold text-gray-800 dark:text-neutral-100  lg:text-4xl">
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
                Producto | Artículo - Manufacturado
              </h3>
            </div>
            {id !== undefined && (
              <HardDeleteButton id={id} endpoint={'articulos-manufacturados'} />
            )}
          </div>

          <form
            encType="multipart/form-data"
            className={`mx-auto grid w-full items-center gap-4 text-end dark:text-neutral-100 sm:grid-cols-3  md:w-11/12 lg:gap-10`}
            onSubmit={(e) => handleSubmit(e)}
          >
            <label htmlFor="denominacion" className="lg:text-2xl">
              Denominacion
            </label>
            <input
              name={'denominacion'}
              id={'denominacion'}
              type="text"
              className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, producto, setProducto)}
              placeholder="Denominación"
              value={producto.denominacion || ''}
              required
            />
            <label htmlFor="descripcion" className="lg:text-2xl">
              Descripcion
            </label>
            <input
              name={'descripcion'}
              id={'descripcion'}
              type="text"
              className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, producto, setProducto)}
              value={producto.descripcion || ''}
              placeholder="Descripción..."
              required
            />
            <label htmlFor="tiempoEstimadoCocina" className="lg:text-2xl">
              Tiempo estimado (Min)
            </label>
            <input
              name={'tiempoEstimadoCocina'}
              id={'tiempoEstimadoCocina'}
              type="number"
              className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, producto, setProducto)}
              placeholder="Tiempo Estimado..."
              value={producto.tiempoEstimadoCocina || ''}
              required
            />
            <label htmlFor="precioVenta" className="lg:text-2xl">
              Precio de Venta
            </label>
            <input
              name={'precioVenta'}
              id={'precioVenta'}
              type="number"
              className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
            ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
              onChange={(e) => handleChange(e, producto, setProducto)}
              placeholder="Precio de Venta..."
              value={producto.precioVenta || ''}
              required
            />

            <label htmlFor="urlImagen" className="lg:text-2xl">
              Imagen del producto
            </label>
            <div className="col-span-2 flex flex-col gap-3">
              {id && producto.urlImagen && (
                <img
                  src={producto.urlImagen.toString()}
                  alt={producto.denominacion || 'Imagen del producto'}
                  className="mx-auto h-72 w-full rounded-md border-4 border-amber-400 object-cover dark:border-neutral-400 dark:mix-blend-normal"
                  onError={(e) => {
                    console.error('Error al cargar la imagen');
                    e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2NjYyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE4IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBhbGlnbm1lbnQtYmFzZWxpbmU9Im1pZGRsZSIgZmlsbD0iIzMzMyI+SW1hZ2VuIG5vIGRpc3BvbmlibGU8L3RleHQ+PC9zdmc+';
                  }}
                />
              )}
              <input
                name="imagen"
                id="imagen"
                type="file"
                className="col-span-2 w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
              ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
                onChange={(e) => handleImageChange(e, imagen, setImagen)}
                {...(producto.id === null ? { required: true } : {})}
              />
            </div>

            <label htmlFor="idRubroArticulo" className="lg:text-2xl">
              Agregar Ingrediente
            </label>
            <div className="z-0 col-span-2 flex items-center gap-5">
              {ingrediente.id == null && <IngredienteModal setInsumo={setIngrediente} />}
              {ingrediente.id != null && (
                <div className="col-span-2 flex w-full flex-wrap justify-between gap-3">
                  <div className="flex w-full gap-3 flex-wrap">
                    <span
                      className="flex w-full items-center rounded border bg-gray-50 px-3 py-2 text-start text-gray-800
            outline-none ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
                    >
                      {ingrediente.denominacion}
                    </span>
                    <input
                      name={'cantidad'}
                      id={'cantidad'}
                      type="number"
                      className="w-full rounded border bg-gray-50 px-3 py-2 text-gray-800 outline-none
                  ring-amber-400 transition duration-100 focus:ring dark:border-neutral-400 dark:bg-neutral-700 dark:text-neutral-100"
                      onChange={(e) => {
                        setCantidad(Number(e.target.value));
                      }}
                      placeholder="Cantidad..."
                      step="0.01"
                      value={cantidad || ''}
                      required
                    />
                  </div>
                  <input
                    name={'id'}
                    id={'idRubroArticulo'}
                    className="hidden"
                    onChange={(e) => handleIngredientesList(e)}
                    value={ingrediente?.id || 0}
                    required
                  />
                  {ingrediente.id !== null && (
                    <div className="flex w-full gap-3">
                      <Button
                        callback={() => {
                          confirmarIngrediente();
                        }}
                        type="button"
                        content="Confirmar Ingrediente"
                        fullsize={true}
                      />
                      <Button
                        callback={() => {
                          setIngrediente(base_ingredient);
                        }}
                        type="button"
                        content="x"
                        color="rojo"
                        
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className=" col-span-2 col-start-2 flex w-full gap-3">
              <Button type="submit" content={'Confirmar y agregar registro'} fullsize={true} />
              {loading && (
                <div className="absolute -right-20 flex items-center">
                  <ClipLoader size={45} aria-label="Loading Spinner" data-testid="loader" />
                </div>
              )}
            </div>
          </form>
          <TablaIngredientes 
            detalles={detalle} 
            setDetalle={setDetalle} 
            isLoading={loading} 
            setLoading={setLoading} 
          />
          <ToastAlert />
        </div>
      )}
    </div>
  );
};
