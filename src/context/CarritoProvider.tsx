import { createContext, useContext, useEffect, useState } from 'react';
import { DetallePedido } from '../Interfaces/ClientSide/DetallePedido';
import { useAuth0 } from '@auth0/auth0-react';
import axios from 'axios';
import { backend_url } from '../Utils/ConstUtils';
import { ArticuloManufacturado } from '../Interfaces/ABM/ArticuloManufacturado';

// Extendemos la interfaz DetallePedido para incluir el producto completo
interface DetalleCarrito extends DetallePedido {
  producto?: ArticuloManufacturado;
}

interface CartContextProps {
  cart: DetalleCarrito[];
  resetCart: () => void;
  addToCart: (detalle: DetallePedido) => void;
  removeFromCart: (detalle: DetallePedido) => void;
  reduceAmountFromCart: (detalle: DetallePedido) => void;
}

interface CartProviderProps {
  children: React.ReactNode;
}

const CartContext = createContext<CartContextProps>({} as CartContextProps);

const GUEST_CART_KEY = 'buenSaborGuestCart';

const CartProvider: React.FC<CartProviderProps> = ({ children }) => {
  const [cart, setCart] = useState<DetalleCarrito[]>([]);
  const { user, isAuthenticated, loginWithRedirect } = useAuth0();

  // Cargar carrito al inicio
  useEffect(() => {
    if (isAuthenticated && user?.sub) {
      // Si el usuario está autenticado, cargar su carrito
      const userCartKey = 'buenSaborCart' + user.sub;
      const storedCart = localStorage.getItem(userCartKey);
      
      if (storedCart) {
        setCart(JSON.parse(storedCart));
      } else {
        // Si no hay carrito, inicializarlo
        localStorage.setItem(userCartKey, JSON.stringify([]));
        
        // Si tenemos un carrito de invitado, migrarlo al usuario
        const guestCart = localStorage.getItem(GUEST_CART_KEY);
        if (guestCart && JSON.parse(guestCart).length > 0) {
          const guestCartItems = JSON.parse(guestCart);
          setCart(guestCartItems);
          localStorage.setItem(userCartKey, JSON.stringify(guestCartItems));
          // Limpiar carrito de invitado
          localStorage.setItem(GUEST_CART_KEY, JSON.stringify([]));
        }
      }
    } else {
      // Si es un invitado, usar carrito de invitado
      const guestCart = localStorage.getItem(GUEST_CART_KEY);
      if (guestCart) {
        setCart(JSON.parse(guestCart));
      } else {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify([]));
      }
    }
  }, [isAuthenticated, user?.sub]);

  // Guardar carrito cuando cambie
  useEffect(() => {
    if (cart.length >= 0) {
      const cartKey = isAuthenticated && user?.sub 
        ? 'buenSaborCart' + user.sub 
        : GUEST_CART_KEY;
      
      // Asegurar que todos los valores de idArticuloManufacturado sean strings para preservar UUIDs
      const safeCart = cart.map(item => ({
        ...item,
        idArticuloManufacturado: String(item.idArticuloManufacturado)
      }));
      
      try {
        localStorage.setItem(cartKey, JSON.stringify(safeCart));
        console.log('Carrito guardado en localStorage (UUIDs preservados):', safeCart);
      } catch (error) {
        console.error('Error al guardar carrito en localStorage:', error);
      }
    }
  }, [cart, isAuthenticated, user?.sub]);

  const resetCart = () => {
    setCart([]);
    const cartKey = isAuthenticated && user?.sub 
      ? 'buenSaborCart' + user.sub 
      : GUEST_CART_KEY;
    
    localStorage.setItem(cartKey, JSON.stringify([]));
  };

  const addToCart = (detalle: DetallePedido) => {
    if (!detalle.idArticuloManufacturado) {
      console.error('Intento de añadir producto sin ID:', detalle);
      return;
    }
    
    // Asegurarnos de que el ID siempre sea un string para preservar UUIDs completos
    const idArticulo = String(detalle.idArticuloManufacturado);
    
    if (idArticulo.trim() === '') {
      console.error('Error: ID vacío');
      return;
    }
    
    console.log('ID del artículo a añadir (como string para preservar UUID):', idArticulo);
    
    // Guardar el ID como string para consistencia y preservar UUIDs
    const detalleNormalizado = {
      ...detalle,
      idArticuloManufacturado: idArticulo
    };
    
    console.log('Detalle normalizado para añadir al carrito:', detalleNormalizado);
    
    // Verificar si el producto ya existe en el carrito
    const existingProductIndex = cart.findIndex(
      (detallePedido) => String(detallePedido.idArticuloManufacturado) === idArticulo
    );

    if (existingProductIndex !== -1) {
      // Si el producto ya existe, incrementar la cantidad
      const updatedCart = [...cart];
      const existingProduct = updatedCart[existingProductIndex];
      
      // Incrementar la cantidad
      updatedCart[existingProductIndex] = {
        ...existingProduct,
        cantidad: (existingProduct.cantidad || 0) + 1
      };
      
      setCart(updatedCart);
      console.log('Producto existente actualizado en carrito:', updatedCart);
    } else {
      // Si es un producto nuevo, agregarlo con cantidad 1
      const newDetalle: DetalleCarrito = { 
        ...detalleNormalizado, 
        cantidad: 1 
      };
      
      console.log('Nuevo detalle a agregar al carrito:', newDetalle);
      
      // Guardar el producto completo si está disponible
      if (detalle.producto) {
        console.log('Producto completo disponible, guardando en carrito');
        const detalleConProducto = {
          ...newDetalle,
          producto: detalle.producto
        };
        setCart([...cart, detalleConProducto]);
        console.log('Carrito actualizado con producto completo');
      } else {
        // Si no hay producto completo, intentar obtenerlo de la API
        console.log('Producto completo no disponible, intentando obtener de API');
        const newCart = [...cart, newDetalle];
        setCart(newCart);
        
        try {
          // Solo intentamos cargar datos adicionales si estamos en el navegador
          if (typeof window !== 'undefined') {
            axios.get(`${backend_url}/articulos-manufacturados/${idArticulo}`)
              .then(response => {
                console.log('Producto obtenido de API:', response.data);
                
                // Actualizar el item en el carrito con la información completa
                const productoCompleto = response.data;
                
                // Buscamos el producto recién agregado
                const updatedCart = [...newCart]; // Usar el carrito que acabamos de crear
                const newItemIndex = updatedCart.findIndex(
                  item => String(item.idArticuloManufacturado) === String(idArticulo)
                );
                
                if (newItemIndex !== -1) {
                  // Si encontramos el producto, actualizamos su información
                  updatedCart[newItemIndex] = {
                    ...updatedCart[newItemIndex],
                    producto: productoCompleto
                  };
                  
                  setCart(updatedCart);
                  console.log('Carrito actualizado con datos de API:', updatedCart);
                }
              })
              .catch(error => {
                console.error(`No se pudo obtener información adicional del producto ${idArticulo}:`, error);
              });
          }
        } catch (error) {
          console.error('Error al intentar obtener información del producto:', error);
        }
      }
    }
  };

  const removeFromCart = (detalle: DetallePedido) => {
    if (!detalle.idArticuloManufacturado) {
      console.error('Intento de eliminar producto sin ID:', detalle);
      return;
    }
    
    // Asegurarnos de que el ID sea un string
    const idArticulo = String(detalle.idArticuloManufacturado);
    console.log('Eliminando producto del carrito con ID:', idArticulo);
    
    const updatedCart = cart.filter(
      (detallePedido) => String(detallePedido.idArticuloManufacturado) !== idArticulo
    );
    
    console.log('Carrito actualizado después de eliminar:', updatedCart);
    setCart(updatedCart);
  };

  const reduceAmountFromCart = (detalle: DetallePedido) => {
    if (!detalle.idArticuloManufacturado) {
      console.error('Intento de reducir producto sin ID:', detalle);
      return;
    }
    
    // Asegurarnos de que el ID sea un string
    const idArticulo = String(detalle.idArticuloManufacturado);
    console.log('Reduciendo cantidad del producto con ID:', idArticulo);
    
    const itemToReduce = cart.find(
      item => String(item.idArticuloManufacturado) === idArticulo
    );
    
    if (!itemToReduce) {
      console.error('No se encontró el producto en el carrito para reducir su cantidad. ID:', idArticulo);
      return;
    }
    
    if (itemToReduce.cantidad === 1) {
      // Si solo queda 1, eliminar el producto
      console.log('Eliminando producto del carrito porque solo queda 1 unidad');
      removeFromCart(detalle);
    } else {
      // Reducir la cantidad en 1
      console.log('Reduciendo cantidad de', itemToReduce.cantidad, 'a', itemToReduce.cantidad - 1);
      const updatedCart = cart.map(item => 
        String(item.idArticuloManufacturado) === idArticulo
          ? { ...item, cantidad: (item.cantidad || 0) - 1 }
          : item
      );
      setCart(updatedCart);
    }
  };

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, reduceAmountFromCart, resetCart }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextProps => {
  const context = useContext(CartContext);
  return context;
};

export { CartContext, CartProvider };
