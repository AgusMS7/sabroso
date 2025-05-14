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
    <Link
      to="/Carrito"
      className="fixed bottom-6 right-6 z-50 flex h-16 w-16 items-center justify-center rounded-full bg-amber-500 text-white shadow-lg transition-all hover:bg-amber-600 hover:scale-110"
    >
      <div className="relative">
        <FontAwesomeIcon icon={faShoppingCart} className="text-2xl" />
        {itemCount > 0 && (
          <div className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold">
            {itemCount}
          </div>
        )}
      </div>
    </Link>
  );
}; 