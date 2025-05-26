import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CarritoProvider';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShoppingCart } from '@fortawesome/free-solid-svg-icons';

export const FloatingCart = () => {
  const { cart } = useCart();
  const [itemCount, setItemCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Calcular el número total de items en el carrito
    const count = cart.reduce((total, item) => total + (item.cantidad || 0), 0);
    setItemCount(count);
    
    // Mostrar el carrito flotante solo si hay productos
    setIsVisible(count > 0);
  }, [cart]);

  if (!isVisible) return null;
  return (
    <div className="fixed bottom-8 right-8 z-40">
      <Link
        to="/Carrito"
        className="group relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-sabroso-500 to-sabroso-600 text-white shadow-xl hover:shadow-sabroso-500/20 transition-all duration-300 hover:scale-105"
        aria-label="Ver carrito"
      >
        <span className="absolute inset-0 rounded-full bg-white opacity-0 transition-opacity duration-300 group-hover:opacity-15"></span>
        <span className="absolute inset-0 rounded-full border-4 border-white border-opacity-20"></span>
        
        <div className="relative flex items-center justify-center">
          <FontAwesomeIcon icon={faShoppingCart} className="text-2xl transition-transform duration-300 group-hover:scale-110" />
          
          {itemCount > 0 && (
            <div className="absolute -top-3 -right-3 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-xs font-bold shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:bg-red-700">
              {itemCount}
            </div>
          )}
        </div>
        
        {itemCount > 0 && (
          <span className="absolute -bottom-10 whitespace-nowrap rounded-md bg-neutral-800 px-3 py-1 text-xs font-medium text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            {itemCount} {itemCount === 1 ? 'producto' : 'productos'}
          </span>
        )}
      </Link>
    </div>
  );
}; 