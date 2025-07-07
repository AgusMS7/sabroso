import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import axios from 'axios';
import { backend_url } from '../Utils/ConstUtils';
import { ArticuloManufacturado } from '../Interfaces/ABM/ArticuloManufacturado';
import { ItemCarrito } from '../Interfaces/ClientSide/CarritoItem';
import { PromocionProductoDto } from '../Interfaces/ABM/Promocion';
import { notify } from '../components/Toast/ToastAlert';
import { ArticuloInsumo } from '../Interfaces/ABM/ArticuloInsumo';

interface CartContextProps {
  cart: ItemCarrito[];
  resetCart: () => void;
  addToCart: (item: ItemCarrito) => void;
  removeFromCart: (itemId: string) => void;
  reduceAmountFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, cantidad: number) => void;
  getCartTotal: () => number;
  getCartItemCount: () => number;
  addProductToCart: (product: ArticuloManufacturado, cantidad?: number) => void;
  addPromotionToCart: (promotion: PromocionProductoDto, cantidad?: number) => void;
  addInsumoToCart: (insumo: ArticuloInsumo, cantidad?: number) => void;
}

interface CartProviderProps {
  children: React.ReactNode;
}

const CartContext = createContext<CartContextProps>({} as CartContextProps);

const GUEST_CART_KEY = 'buenSaborGuestCart';

const CartProvider: React.FC<CartProviderProps> = ({ children }) => {
  const [cart, setCart] = useState<ItemCarrito[]>([]);
  const { user, isAuthenticated } = useAuth0();

  // Cargar carrito al inicio
  useEffect(() => {
    if (isAuthenticated && user?.sub) {
      // Si el usuario está autenticado, cargar su carrito
      const userCartKey = 'buenSaborCart' + user.sub;
      const storedCart = localStorage.getItem(userCartKey);

      if (storedCart) {
        try {
          setCart(JSON.parse(storedCart));
        } catch (error) {
          console.error('Error al cargar carrito del usuario:', error);
          localStorage.setItem(userCartKey, JSON.stringify([]));
          setCart([]);
        }
      } else {
        // Si no hay carrito, inicializarlo
        localStorage.setItem(userCartKey, JSON.stringify([]));

        // Si tenemos un carrito de invitado, migrarlo al usuario
        const guestCart = localStorage.getItem(GUEST_CART_KEY);
        if (guestCart) {
          try {
            const guestCartItems = JSON.parse(guestCart);
            if (Array.isArray(guestCartItems) && guestCartItems.length > 0) {
              setCart(guestCartItems);
              localStorage.setItem(userCartKey, JSON.stringify(guestCartItems));
              // Limpiar carrito de invitado
              localStorage.setItem(GUEST_CART_KEY, JSON.stringify([]));
            }
          } catch (error) {
            console.error('Error al migrar carrito de invitado:', error);
            localStorage.setItem(GUEST_CART_KEY, JSON.stringify([]));
          }
        }
      }
    } else {
      // Si es un invitado, usar carrito de invitado
      const guestCart = localStorage.getItem(GUEST_CART_KEY);
      if (guestCart) {
        try {
          setCart(JSON.parse(guestCart));
        } catch (error) {
          console.error('Error al cargar carrito de invitado:', error);
          localStorage.setItem(GUEST_CART_KEY, JSON.stringify([]));
          setCart([]);
        }
      } else {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify([]));
        setCart([]);
      }
    }
  }, [isAuthenticated, user?.sub]);

  // Guardar carrito cuando cambie
  useEffect(() => {
    if (cart.length >= 0) {
      const cartKey = isAuthenticated && user?.sub ? 'buenSaborCart' + user.sub : GUEST_CART_KEY;

      try {
        localStorage.setItem(cartKey, JSON.stringify(cart));
      } catch (error) {
        console.error('Error al guardar carrito en localStorage:', error);
      }
    }
  }, [cart, isAuthenticated, user?.sub]);

  const resetCart = () => {
    setCart([]);
    const cartKey = isAuthenticated && user?.sub ? 'buenSaborCart' + user.sub : GUEST_CART_KEY;

    try {
      localStorage.setItem(cartKey, JSON.stringify([]));
    } catch (error) {
      console.error('Error al resetear carrito:', error);
    }
  };

  const addToCart = (item: ItemCarrito) => {
    if (!item.id) {
      console.error('Intento de añadir item sin ID:', item);
      return;
    }

    // Limpiar campos no usados según el tipo
    let newItem = { ...item };
    if (item.tipo === 'PROMOCION') {
      newItem = {
        ...item,
        idArticuloManufacturado: undefined,
        idArticuloInsumo: undefined,
        idPromocion: item.id,
      };
    } else if (item.tipo === 'ARTICULO') {
      newItem = {
        ...item,
        idArticuloManufacturado: item.id,
        idArticuloInsumo: undefined,
        idPromocion: undefined,
      };
    } else if (item.tipo === 'INSUMO') {
      newItem = {
        ...item,
        idArticuloManufacturado: undefined,
        idArticuloInsumo: item.id,
        idPromocion: undefined,
      };
    }

    // Verificar si el item ya existe en el carrito
    const existingItemIndex = cart.findIndex((cartItem) => cartItem.id === item.id);

    if (existingItemIndex !== -1) {
      // Si existe, incrementar la cantidad
      const updatedCart = [...cart];
      updatedCart[existingItemIndex] = {
        ...updatedCart[existingItemIndex],
        cantidad: updatedCart[existingItemIndex].cantidad + (item.cantidad || 1),
      };
      setCart(updatedCart);
    } else {
      // Si es nuevo, agregarlo
      setCart([...cart, { ...newItem, cantidad: item.cantidad || 1 }]);
    }
  };

  const removeFromCart = (itemId: string) => {
    if (!itemId) {
      console.error('Intento de eliminar item sin ID');
      return;
    }

    const updatedCart = cart.filter((item) => item.id !== itemId);
    setCart(updatedCart);
  };

  const reduceAmountFromCart = (itemId: string) => {
    if (!itemId) {
      console.error('Intento de reducir item sin ID');
      return;
    }

    const itemToReduce = cart.find((item) => item.id === itemId);

    if (!itemToReduce) {
      console.error('No se encontró el item en el carrito. ID:', itemId);
      return;
    }

    if (itemToReduce.cantidad === 1) {
      // Si solo queda 1, eliminar el item
      removeFromCart(itemId);
    } else {
      // Reducir la cantidad en 1
      const updatedCart = cart.map((item) =>
        item.id === itemId ? { ...item, cantidad: item.cantidad - 1 } : item
      );
      setCart(updatedCart);
    }
  };

  const updateQuantity = (itemId: string, cantidad: number) => {
    if (!itemId) {
      console.error('Intento de actualizar cantidad sin ID');
      return;
    }

    if (cantidad <= 0) {
      removeFromCart(itemId);
      return;
    }

    const updatedCart = cart.map((item) => (item.id === itemId ? { ...item, cantidad } : item));
    setCart(updatedCart);
  };

  const getCartTotal = (): number => {
    return cart.reduce((total, item) => total + item.precio * item.cantidad, 0);
  };

  const getCartItemCount = (): number => {
    return cart.reduce((count, item) => count + item.cantidad, 0);
  };

  const addProductToCart = (product: ArticuloManufacturado, cantidad: number = 1) => {
    try {
      const item: ItemCarrito = {
        id: product.id,
        tipo: 'ARTICULO',
        denominacion: product.denominacion,
        precio: product.precioVenta,
        cantidad,
        imagen: product.urlImagen,
        idArticuloManufacturado: product.id,
        producto: product,
      };

      addToCart(item);
      notify(`"${product.denominacion}" agregado al carrito`, 'success');
    } catch (error) {
      console.error('Error al agregar producto al carrito:', error);
      notify('Error al agregar el producto al carrito', 'error');
    }
  };

  const addPromotionToCart = (promotion: PromocionProductoDto, cantidad: number = 1) => {
    try {
      if (!promotion.stock.disponible) {
        notify('Esta promoción no está disponible', 'error');
        return;
      }

      // Asegurarse que los detalles de la promoción estén completos
      const detallesFormateados = promotion.detalles?.map(detalle => ({
        articuloManufacturadoId: detalle.articuloManufacturadoId || detalle.articuloId || (detalle.articuloManufacturado && detalle.articuloManufacturado.id),
        cantidad: detalle.cantidad || 1,
        articulo: detalle.articuloManufacturado?.denominacion || 'Producto'
      })).filter(d => d.articuloManufacturadoId) || [];

      if (detallesFormateados.length === 0) {
        notify('Error: La promoción no tiene productos válidos', 'error');
        return;
      }

      const item: ItemCarrito = {
        id: promotion.id,
        tipo: 'PROMOCION',
        denominacion: promotion.denominacion,
        precio: promotion.precio,
        cantidad,
        imagen: promotion.urlImagen,
        idPromocion: promotion.id,
        promocion: promotion,
        esPromocion: true,
        descuentoInfo: promotion.descuento,
        detallesPromocion: detallesFormateados
      };

      addToCart(item);
      notify(`Promoción "${promotion.denominacion}" agregada al carrito`, 'success');
    } catch (error) {
      console.error('Error al agregar promoción al carrito:', error);
      notify('Error al agregar la promoción al carrito', 'error');
    }
  };

  const addInsumoToCart = (insumo: ArticuloInsumo, cantidad: number = 1) => {
    try {
      if (!insumo.precioVenta && !insumo.precioCompra) {
        notify('Este insumo no es vendible', 'error');
        return;
      }
      const precio = insumo.precioVenta ?? insumo.precioCompra;
      const item: ItemCarrito = {
        id: insumo.id,
        tipo: 'INSUMO',
        denominacion: insumo.denominacion,
        precio: precio,
        cantidad,
        imagen: insumo.urlImagen,
        idArticuloInsumo: insumo.id,
        insumo,
      };
      addToCart(item);
      notify(`"${insumo.denominacion}" agregado al carrito`, 'success');
    } catch (error) {
      console.error('Error al agregar insumo al carrito:', error);
      notify('Error al agregar el insumo al carrito', 'error');
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        resetCart,
        addToCart,
        removeFromCart,
        reduceAmountFromCart,
        updateQuantity,
        getCartTotal,
        getCartItemCount,
        addProductToCart,
        addPromotionToCart,
        addInsumoToCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextProps => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart debe usarse dentro de un CartProvider');
  }
  return context;
};

export { CartContext, CartProvider };
