import { Link } from 'react-router-dom';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { Button } from '../Botones/Button';
import { useCart } from '../../context/CarritoProvider';
import { ToastAlert, notify } from '../Toast/ToastAlert';
import { useAuth0 } from '@auth0/auth0-react';

interface ProductCardProps {
  producto: ArticuloManufacturado;
}

export const ProductCard = ({ producto }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth0();

  const handleAddToCart = () => {
    // Verificar que el ID exista y sea válido
    if (!producto.id || producto.id === undefined) {
      console.error('Error: Producto sin ID válido', producto);
      notify('No se pudo agregar el producto al carrito', 'error');
      return;
    }
    
    // Asegurarnos de que el ID sea un string para preservar el UUID completo
    const idProducto = String(producto.id);
    console.log('Agregando al carrito producto con UUID:', idProducto);
    
    // Añadir el producto completo junto con su ID y cantidad
    addToCart({ 
      idArticuloManufacturado: idProducto, 
      cantidad: 1,
      producto: producto // Pasar el producto completo
    });
    notify(`Se agregó ${producto.denominacion} al carrito`, 'success');
  };

  return (
    <div className="">
      <Link
        to={`/Productos/Detalle/${producto.id}`}
        className="group relative mb-2 block h-80 overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900 lg:mb-3"
      >
        <img
          src={
            producto.urlImagen && 
            typeof producto.urlImagen === 'string' && 
            producto.urlImagen.includes('placeholder.com')
              ? '/placeholder-food.jpg'
              : (producto.urlImagen || '/placeholder-food.jpg')
          }
          loading="lazy"
          alt={producto.denominacion?.toString()}
          className="h-full w-full object-cover object-center transition duration-200 group-hover:scale-110"
          onError={(e) => {
            e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2NjYyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE4IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBhbGlnbm1lbnQtYmFzZWxpbmU9Im1pZGRsZSIgZmlsbD0iIzMzMyI+SW1hZ2VuIG5vIGRpc3BvbmlibGU8L3RleHQ+PC9zdmc+';
          }}
        />
      </Link>

      <div className="flex flex-col gap-3  py-2 text-lg  text-neutral-800 transition  duration-100 dark:text-white lg:text-xl xl:text-2xl">
        <h5 className="hover:text-amber-400">{producto.denominacion}</h5>

        <div className="flex items-end justify-between gap-2 text-lg lg:text-xl xl:text-2xl">
          <h6 className="hover:text-red-600">${producto.precioVenta}</h6>
          <Button
            color="amarillo"
            type="button"
            content="Agregar al carrito"
            callback={handleAddToCart}
            textSize="text-lg"
          />
        </div>
      </div>
    </div>
  );
};
