import { useEffect, useState } from 'react';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { useNavigate, useParams } from 'react-router-dom';
import { base_product } from '../../Interfaces/ABM/InterfaceDelivery';
import { Button } from '../../components/Botones/Button';
import { useCart } from '../../context/CarritoProvider';
import { delayedRedirect } from '../../Utils/NavigationUtils';
import { useAuth0 } from '@auth0/auth0-react';
import { getOne } from '../../API/Requests/BaseRequests';
import axios, { AxiosError } from 'axios';
import { Loader } from '../../components/Loader/Loader';
import { backend_url } from '../../Utils/ConstUtils';

export const ProductDetailView = () => {
  const { id } = useParams();
  const [producto, setProducto] = useState<ArticuloManufacturado>(base_product);
  const { addToCart } = useCart();
  const { user } = useAuth0();
  const [loading, isLoading] = useState<boolean>(false);
  
  const getProducto = async () => {
    isLoading(true);
    try {
      const response = await axios.get(`${backend_url}/articulos-manufacturados/${id}`, {});
      
      // Corregir la URL de la imagen si es problemática
      if (response.data.urlImagen && 
          typeof response.data.urlImagen === 'string' && 
          response.data.urlImagen.includes('placeholder.com')) {
        response.data.urlImagen = '/placeholder-food.jpg';
      }
      
      setProducto(response.data);
    } catch (err) {
      const error = err as AxiosError;
      notify(error.response?.data as string, 'error');
    }

    isLoading(false);
  };

  const handleAddToCart = () => {
    if (!producto.id || producto.id === undefined) {
      console.error('Error: Producto sin ID válido', producto);
      notify('No se pudo agregar el producto al carrito', 'error');
      return;
    }
    
    // Asegurarnos de que el ID sea un string para preservar el UUID completo
    const idProducto = String(producto.id);
    console.log('Agregando al carrito producto con UUID:', idProducto);
    
    addToCart({
      idArticuloManufacturado: idProducto,
      cantidad: 1,
      producto: producto
    });
    notify(`Se agregó ${producto.denominacion} al carrito`, 'success');
  };

  useEffect(() => {
    getProducto();
    return () => {};
  }, [user]);
  
  return (
    <div className="bg-neutral-100 px-5 pb-6 dark:bg-neutral-800 ">
      {loading ? (
        <Loader texto="Cargando detalle" closeLoading={isLoading} />
      ) : (
        <section className="body-font overflow-hidden text-neutral-600 dark:text-white">
          <div className="container mx-auto py-24">
            <div className="mx-auto flex flex-wrap justify-center lg:w-4/5 ">
              <div className="mb-6 w-full lg:mb-0 lg:w-1/2 lg:py-6 lg:pr-10">
                <h2 className="title-font text-sm tracking-widest text-neutral-500 dark:text-neutral-200">
                  el buen sabor
                </h2>
                <h1 className="title-font mb-4 text-3xl font-medium text-neutral-900 dark:text-white">
                  {producto.denominacion}
                </h1>
                <div className="mb-4 flex">
                  <a className="flex-grow border-b-2 border-amber-400 py-2 px-1 text-lg text-amber-400">
                    Descripción
                  </a>
                </div>
                <p className="mb-4 leading-relaxed">{producto.descripcion}</p>
                <div className="flex border-t border-neutral-200 py-2">
                  <span className="text-neutral-500 dark:text-neutral-200">Tiempo estimado</span>
                  <span className="ml-auto text-neutral-900 dark:text-neutral-100">
                    {producto.tiempoEstimadoCocina} minutos
                  </span>
                </div>
                <div className="flex border-y border-neutral-200 py-2">
                  <span className="text-neutral-500 dark:text-neutral-200">Precio Unitario</span>
                  <span className="ml-auto text-neutral-900 dark:text-neutral-100">
                    ${producto.precioVenta}
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <h5 className="title-font text-2xl font-medium text-neutral-900 dark:text-neutral-100">
                    ${producto.precioVenta}
                  </h5>
                  <Button
                    content="Agregar al carrito"
                    color="amarillo"
                    type="button"
                    callback={handleAddToCart}
                    textSize="text-lg lg:text-xl"
                  />
                </div>
              </div>
              <img
                alt="ecommerce"
                className="h-64 max-w-xl rounded-lg object-cover object-center  md:h-auto lg:w-1/2"
                src={producto.urlImagen || '/placeholder-food.jpg'}
                onError={(e) => {
                  e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2NjYyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE4IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBhbGlnbm1lbnQtYmFzZWxpbmU9Im1pZGRsZSIgZmlsbD0iIzMzMyI+SW1hZ2VuIG5vIGRpc3BvbmlibGU8L3RleHQ+PC9zdmc+';
                }}
              />
            </div>
          </div>
          <ToastAlert />
        </section>
      )}
    </div>
  );
};
