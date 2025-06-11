import { Link } from 'react-router-dom';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { useCart } from '../../context/CarritoProvider';
import { notify } from '../Toast/ToastAlert';
import { useAuth0 } from '@auth0/auth0-react';
import { ShoppingCartIcon, HeartIcon } from '@heroicons/react/24/outline';
import { StarIcon } from '@heroicons/react/24/solid';

interface ProductCardProps {
  producto: ArticuloManufacturado;
}

export const ProductCard = ({ producto }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth0();

  if (!producto || !producto.id) {
    console.error('Error: Datos de producto incompletos o inválidos en ProductCard', producto);
    return null;
  }

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const idProducto = String(producto.id);
    
    addToCart({ 
      idArticuloManufacturado: idProducto, 
      cantidad: 1,
      producto: producto 
    });
    notify(`${producto.denominacion} añadido al carrito!`, 'success');
  };

  return (
    <div className="group relative bg-white/95 backdrop-blur-sm rounded-2xl shadow-sm border border-gray-100/50 overflow-hidden transition-all duration-500 hover:shadow-xl hover:shadow-amber-100/20 hover:border-amber-200/30 hover:-translate-y-1 flex flex-col h-full">
      
      <Link
        to={`/Productos/Detalle/${producto.id}`}
        className="relative block aspect-[5/4] overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100"
        aria-label={`Ver detalles de ${producto.denominacion || 'producto'}`}
      >
        <img
          src={producto.urlImagen || "/burga.jpg"}
          loading="lazy"
          alt={producto.denominacion || 'Imagen de producto'}
          className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = '/burga.jpg';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
      </Link>

      <div className="p-4 flex flex-col flex-grow">

        <h3 className="font-semibold text-base text-gray-900 mb-1 truncate group-hover:text-amber-700 transition-colors duration-300" title={producto.denominacion || 'Producto Gourmet'}>
          {producto.denominacion || 'Producto Gourmet'}
        </h3>
        
        <p className="text-xs text-gray-600 mb-3 line-clamp-2 leading-relaxed">
          {producto.descripcion || 'Exquisita creación culinaria preparada con ingredientes frescos.'}
        </p>
        
        {/* Tiempo de preparación y precio en una línea */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{producto.tiempoEstimadoCocina || 15} min</span>
          </div>
          
          <span className="text-lg font-bold text-gray-900">
            ${producto.precioVenta?.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || '--'}
          </span>
        </div>
        
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!isAuthenticated} 
          className={`w-full flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs font-medium transition-all duration-300 
                      ${isAuthenticated 
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 shadow-md hover:shadow-lg hover:shadow-amber-200/50 transform hover:-translate-y-0.5 active:scale-95' 
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'}
                      focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2`}
          aria-label="Agregar al carrito"
        >
          <ShoppingCartIcon className="h-3.5 w-3.5" />
          <span>{isAuthenticated ? 'Añadir' : 'Inicia sesión'}</span>
        </button>
      </div>
    </div>
  );
};
