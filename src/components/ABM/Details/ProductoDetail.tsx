import { Link, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getOne } from '../../../API/Requests/BaseRequests';
import { base_product } from '../../../Interfaces/ABM/InterfaceDelivery';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';
import { DetalleProducto } from '../../../Interfaces/ABM/DetalleProducto';
import { getDetalles } from '../../../API/Requests/ProductoRequests/DetalleProductoRequests';
import { AxiosError } from 'axios';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { Loader } from '../../Loader/Loader';

export const ProductoDetail = () => {
  const { id } = useParams();
  const [producto, setProducto] = useState<ArticuloManufacturado>(base_product);
  const [detalles, setDetalles] = useState<DetalleProducto[]>([]);
  const [loading, setLoading] = useState(false);

  const getProductoData = async () => {
    if (!id) {
      notify("ID de producto no encontrado", "error");
      return;
    }
    
    setLoading(true);
    console.log("Cargando detalles del producto con ID:", id);
    
    try {
      // Obtener información del producto
      const productoData = await getOne({
        id: id, // Pasamos el ID directamente sin convertir a número
        endpoint: 'articulos-manufacturados',
      });
      
      console.log("Datos del producto:", productoData);
      setProducto(productoData);
      
      // Obtener los detalles (ingredientes) del producto
      try {
        const detallesData = await getDetalles({ id });
        console.log("Detalles del producto:", detallesData);
        setDetalles(detallesData);
      } catch (err) {
        console.error("Error al obtener detalles:", err);
        setDetalles([]);
      }
      
    } catch (err) {
      console.error("Error al cargar datos del producto:", err);
      const error = err as AxiosError;
      
      if (error.response?.status === 404) {
        notify("El producto solicitado no existe", "error");
      } else {
        notify(`Error: ${error.message}`, "error");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getProductoData();
  }, [id]);

  return (
    <div className="flex w-full px-5 lg:px-0">
      {loading ? (
        <Loader texto="Cargando datos del producto" closeLoading={setLoading} />
      ) : (
        <div
          className="mx-auto my-10 w-full max-w-4xl rounded-lg border-b-4 border-l-4 border-neutral-300 bg-neutral-100 p-5 py-3 px-4 text-xl shadow-lg 
         dark:border-b-neutral-500 dark:border-l-neutral-500 dark:bg-neutral-700 md:text-2xl lg:py-8"
        >
          <div className="mb-6 w-full lg:mb-0 lg:py-6 lg:pr-10">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="title-font text-sm tracking-widest text-neutral-500 dark:text-neutral-100">
                  ARTÍCULO MANUFACTURADO
                </h1>
                <h2 className="title-font mb-4 text-3xl font-medium text-amber-500 dark:text-white">
                  {producto.denominacion}
                </h2>
              </div>
              <Link to={`/employee/ABM/Productos`} className="shadow-md">
                <Button content="Volver" color="amarillo" type="button" />
              </Link>{' '}
            </div>

            <div className="flex flex-col gap-3 border-t border-neutral-200 py-2 dark:border-t-neutral-500">
              <p className="fontBebas flex w-full justify-between border-b-2 border-b-neutral-200 dark:border-b-neutral-500">
                <span className="text-neutral-500 dark:text-neutral-100">ID</span>
                <span className="ml-auto text-neutral-900 dark:text-neutral-300">
                  {producto.id}
                </span>
              </p>
              <p className="fontBebas flex w-full justify-between border-b-2 border-b-neutral-200 dark:border-b-neutral-500">
                <span className="text-neutral-500 dark:text-neutral-100">DESCRIPCIÓN</span>
                <span className="ml-auto text-neutral-900 dark:text-neutral-300">
                  {producto.descripcion}
                </span>
              </p>
              <p className="fontBebas flex w-full justify-between border-b-2 border-b-neutral-200 dark:border-b-neutral-500">
                <span className="text-neutral-500 dark:text-neutral-100">PRECIO DE VENTA</span>
                <span className="ml-auto text-neutral-900 dark:text-neutral-300">$ {producto.precioVenta}</span>
              </p>
              <p className="fontBebas flex w-full justify-between border-b-2 border-b-neutral-200 dark:border-b-neutral-500">
                <span className="text-neutral-500 dark:text-neutral-100">TIEMPO ESTIMADO EN COCINA</span>
                <span className="ml-auto text-neutral-900 dark:text-neutral-300">
                  {producto.tiempoEstimadoCocina} MINUTOS
                </span>
              </p>
              <div className="flex flex-col gap-3">
                <p className="fontBebas flex w-full justify-between border-b-2 border-b-neutral-200 dark:border-b-neutral-500">
                  <span className="text-neutral-500 dark:text-neutral-100">INSUMOS DISPONIBLES</span>
                </p>
                <div className="flex flex-col gap-3">
                  {detalles.map((detalle: DetalleProducto, index) => (
                    <div key={index} className="flex items-center justify-between gap-3">
                      <div className="flex flex-col">
                        <p className="text-lg font-bold dark:text-neutral-100">{detalle.articuloInsumo?.denominacion || detalle.denominacion}</p>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                          Cantidad: {detalle.cantidad} {detalle.articuloInsumo?.unidadMedida?.abreviatura || detalle.unidadMedida?.abreviatura || ''}
                        </p>
                      </div>
                    </div>
                  ))}
                  {detalles.length === 0 && (
                    <p className="text-center text-neutral-500 dark:text-neutral-400">
                      No hay ingredientes registrados para este producto
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          {producto.urlImagen && (
            <div className="w-full">
              <img
                src={
                  producto.urlImagen && 
                  typeof producto.urlImagen === 'string' && 
                  producto.urlImagen.includes('placeholder.com')
                    ? '/placeholder-food.jpg'
                    : producto.urlImagen.toString()
                }
                alt={producto.denominacion || 'Producto'}
                className="mx-auto mt-4 h-72 w-full rounded-md border-4 border-amber-400 object-cover object-center dark:border-neutral-400"
                onError={(e) => {
                  e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2NjYyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE4IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBhbGlnbm1lbnQtYmFzZWxpbmU9Im1pZGRsZSIgZmlsbD0iIzMzMyI+SW1hZ2VuIG5vIGRpc3BvbmlibGU8L3RleHQ+PC9zdmc+';
                }}
              />
            </div>
          )}
        </div>
      )}
      <ToastAlert />
    </div>
  );
};
