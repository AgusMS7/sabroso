import { Link } from 'react-router-dom';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { useCart } from '../../context/CarritoProvider';
import { notify } from '../Toast/ToastAlert';
import { useAuth0 } from '@auth0/auth0-react';
import { ShoppingCartIcon } from '@heroicons/react/24/solid';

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

  const placeholderImage = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyMDJjIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSInSW50ZXInLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4cHgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGFsaWdubWVudC1iYXNlbGluZT0ibWlkZGxlIiBmaWxsPSIjYTBlYzAiP0ltYWdlbiBubyBkaXNwb25pYmxlPC90ZXh0Pjwvc3ZnPg==';

  return (
    <div className="group bg-dark-surface rounded-xl shadow-card-dark overflow-hidden transition-all duration-300 hover:shadow-xl hover:ring-2 hover:ring-accent-cyan/70 flex flex-col h-full">
      <Link
        to={`/Productos/Detalle/${producto.id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-dark-primary"
        aria-label={`Ver detalles de ${producto.denominacion || 'producto'}`}
      >
        <img
          src={producto.urlImagen || "/burga.jpg"}
          loading="lazy"
          alt={producto.denominacion || 'Imagen de producto'}
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-110"
          onError={(e) => {
            e.currentTarget.src = '/burga.jpg';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      </Link>

      <div className="p-5 flex flex-col flex-grow">
        <h3 className="font-display text-xl lg:text-2xl text-text-dark-primary mb-2 truncate group-hover:text-accent-cyan transition-colors duration-200" title={producto.denominacion || 'Producto CyberChic'}>
          {producto.denominacion || 'Producto CyberChic'}
        </h3>
        <p className="font-body text-sm text-text-dark-secondary mb-4 overflow-hidden">
          {producto.descripcion || 'Delicia futurista directamente a tu paladar. Ingredientes de primera calidad combinados con un toque de neón.'}
        </p>
        
        <div className="mt-auto flex items-center justify-between gap-3 pt-3 border-t border-border-dark-subtle">
          <p className="font-display text-2xl lg:text-3xl font-bold text-accent-magenta">
            ${producto.precioVenta?.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) || '--'}
          </p>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!isAuthenticated} 
            className={`flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-all duration-200 
                        ${isAuthenticated 
                          ? 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover focus:ring-2 focus:ring-accent-cyan focus:ring-offset-2 focus:ring-offset-dark-surface shadow-md hover:shadow-lg transform hover:-translate-y-px' 
                          : 'bg-border-dark-subtle text-text-dark-secondary/70 cursor-not-allowed'}
                        focus:outline-none`}
            aria-label="Agregar al carrito"
          >
            <ShoppingCartIcon className="h-5 w-5" />
            <span>Agregar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
