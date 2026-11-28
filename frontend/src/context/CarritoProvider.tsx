import { createContext, useContext, useEffect, useState } from 'react';
import { DetallePedido } from '../Interfaces/ClientSide/DetallePedido';
import { useAuth0 } from '@auth0/auth0-react';
import axios from 'axios';
import { backend_url } from '../Utils/ConstUtils';
import { ArticuloManufacturado } from '../Interfaces/ABM/ArticuloManufacturado';

// Extendemos la interfaz DetallePedido para incluir el producto completo y promociones
interface DetalleCarrito extends DetallePedido {
  producto?: ArticuloManufacturado;
  // Campos adicionales para promociones
  esPromocion?: boolean;
  promocion?: any; // PromocionProductoDto
  precioUnitario?: number;
  descuentoInfo?: {
    porcentaje: number;
    mensaje: string;
    ahorro: number;
  };
}

interface CartContextProps {
  cart: DetalleCarrito[];
  resetCart: () => void;
  addToCart: (detalle: DetallePedido) => void;
  removeFromCart: (detalle: DetallePedido | string) => void;
  reduceAmountFromCart: (detalle: DetallePedido) => void;
  updateQuantity: (itemId: string, cantidad: number) => void;
}

interface CartProviderProps {
  children: React.ReactNode;
}

const CartContext = createContext<CartContextProps>({} as CartContextProps);

const GUEST_CART_KEY = 'sabrosoGuestCart';

const CartProvider: React.FC<CartProviderProps> = ({ children }) => {
  const [cart, setCart] = useState<DetalleCarrito[]>([]);
  const { user, isAuthenticated } = useAuth0();

  // Cargar carrito al inicio
  useEffect(() => {
    if (isAuthenticated && user?.sub) {
      // Si el usuario está autenticado, cargar su carrito
      const userCartKey = 'sabrosoCart' + user.sub;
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
      const cartKey = isAuthenticated && user?.sub ? 'sabrosoCart' + user.sub : GUEST_CART_KEY;

      // Asegurar que todos los valores de idArticuloManufacturado sean strings para preservar UUIDs
      const safeCart = cart.map((item) => ({
        ...item,
        idArticuloManufacturado: String(item.idArticuloManufacturado),
      }));

      try {
        localStorage.setItem(cartKey, JSON.stringify(safeCart));
      } catch (error) {
        console.error('Error al guardar carrito en localStorage:', error);
      }
    }
  }, [cart, isAuthenticated, user?.sub]);

  const resetCart = () => {
    setCart([]);
    const cartKey = isAuthenticated && user?.sub ? 'sabrosoCart' + user.sub : GUEST_CART_KEY;

    localStorage.setItem(cartKey, JSON.stringify([]));
  };

  const addToCart = (detalle: DetallePedido) => {
    // Manejar promociones
      if (detalle.tipo === 'PROMOCION') {
        // Fallback: si no vino idPromocion explícito, intentar extraerlo de detalle.promocion.id
        if (!detalle.idPromocion && (detalle as any).promocion?.id) {
          detalle.idPromocion = (detalle as any).promocion.id;
        }

        if (!detalle.idPromocion) {
          console.error('Intento de añadir promoción sin idPromocion ni promocion.id', detalle);
          return;
        }

        const idPromocion = String(detalle.idPromocion);

      if (idPromocion.trim() === '') {
        console.error('Error: ID de promoción vacío');
        return;
      }

      // Normalizar precio de la promoción
      const precioPromo = (detalle as any).precioUnitario || (detalle as any).precio || (detalle as any).promocion?.precio || 0;

      // Verificar si la promoción ya existe en el carrito
      const existingPromotionIndex = cart.findIndex(
        (item) => item.idPromocion && String(item.idPromocion) === idPromocion
      );

      if (existingPromotionIndex !== -1) {
        // Si la promoción ya existe, incrementar la cantidad
        const updatedCart = [...cart];
        const existingItem = updatedCart[existingPromotionIndex];

        updatedCart[existingPromotionIndex] = {
          ...existingItem,
          cantidad: (existingItem.cantidad || 0) + (detalle.cantidad || 1),
          precioUnitario: existingItem.precioUnitario || precioPromo,
        } as any;

        setCart(updatedCart);
      } else {
        // Si es una promoción nueva, agregarla
        const newDetalle: DetalleCarrito = {
          ...detalle,
          cantidad: detalle.cantidad || 1,
          esPromocion: true,
          precioUnitario: precioPromo,
        } as any;

        setCart([...cart, newDetalle]);
      }
      return;
    }

    // Manejar insumos vendibles
    if (detalle.tipo === 'INSUMO' && detalle.idArticuloInsumo) {
      const idInsumo = String(detalle.idArticuloInsumo);

      if (idInsumo.trim() === '') {
        console.error('Error: ID de insumo vacío');
        return;
      }

      // Verificar si el insumo ya existe en el carrito
      const existingInsumoIndex = cart.findIndex(
        (item) => item.idArticuloInsumo && String(item.idArticuloInsumo) === idInsumo
      );

      if (existingInsumoIndex !== -1) {
        // Si el insumo ya existe, incrementar la cantidad
        const updatedCart = [...cart];
        const existingItem = updatedCart[existingInsumoIndex];

        updatedCart[existingInsumoIndex] = {
          ...existingItem,
          cantidad: (existingItem.cantidad || 0) + (detalle.cantidad || 1),
        };

        setCart(updatedCart);
      } else {
        // Si es un insumo nuevo, agregarlo
        const newDetalle: DetalleCarrito = {
          ...detalle,
          cantidad: detalle.cantidad || 1,
          tipo: 'INSUMO',
        };

        // Guardar el insumo completo si está disponible
        if (detalle.insumo) {
          const detalleConInsumo = {
            ...newDetalle,
            insumo: detalle.insumo,
          };
          setCart([...cart, detalleConInsumo]);
        } else {
          // Si no hay insumo completo, agregarlo sin datos adicionales
          setCart([...cart, newDetalle]);
        }
      }
      return;
    }

    // Manejar productos manufacturados normales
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

    // Guardar el ID como string para consistencia y preservar UUIDs
    const detalleNormalizado = {
      ...detalle,
      idArticuloManufacturado: idArticulo,
    };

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
        cantidad: (existingProduct.cantidad || 0) + 1,
      };

      setCart(updatedCart);
    } else {
      // Si es un producto nuevo, agregarlo con cantidad 1
      const newDetalle: DetalleCarrito = {
        ...detalleNormalizado,
        cantidad: 1,
      };

      // Guardar el producto completo si está disponible
      if (detalle.producto) {
        const detalleConProducto = {
          ...newDetalle,
          producto: detalle.producto,
        };
        setCart([...cart, detalleConProducto]);
      } else {
        // Si no hay producto completo, intentar obtenerlo de la API
        const newCart = [...cart, newDetalle];
        setCart(newCart);

        try {
          // Solo intentamos cargar datos adicionales si estamos en el navegador
          if (typeof window !== 'undefined') {
            axios
              .get(`${backend_url}/articulos-manufacturados/${idArticulo}`)
              .then((response) => {
                // Actualizar el item en el carrito con la información completa
                const productoCompleto = response.data;

                // Buscamos el producto recién agregado
                const updatedCart = [...newCart]; // Usar el carrito que acabamos de crear
                const newItemIndex = updatedCart.findIndex(
                  (item) => String(item.idArticuloManufacturado) === String(idArticulo)
                );

                if (newItemIndex !== -1) {
                  // Si encontramos el producto, actualizamos su información
                  updatedCart[newItemIndex] = {
                    ...updatedCart[newItemIndex],
                    producto: productoCompleto,
                  };

                  setCart(updatedCart);
                }
              })
              .catch((error) => {
                console.error(
                  `No se pudo obtener información adicional del producto ${idArticulo}:`,
                  error
                );
              });
          }
        } catch (error) {
          console.error('Error al intentar obtener información del producto:', error);
        }
      }
    }
  };

  const removeFromCart = (detalle: DetallePedido | string) => {
    // Soporte para eliminar por id (usado por los componentes de carrito)
    if (typeof detalle === 'string') {
      const id = detalle.startsWith('promo-') ? detalle.slice('promo-'.length) : detalle;
      setCart((prev) =>
        prev.filter(
          (item) =>
            String(item.idArticuloManufacturado) !== id &&
            String(item.idPromocion) !== id &&
            String(item.idArticuloInsumo) !== id
        )
      );
      return;
    }
    // Manejar eliminación de promociones
    if (detalle.tipo === 'PROMOCION' && detalle.idPromocion) {
      const idPromocion = String(detalle.idPromocion);
      const updatedCart = cart.filter(
        (item) => !(item.idPromocion && String(item.idPromocion) === idPromocion)
      );
      setCart(updatedCart);
      return;
    }

    // Manejar eliminación de insumos vendibles
    if (detalle.tipo === 'INSUMO' && detalle.idArticuloInsumo) {
      const idInsumo = String(detalle.idArticuloInsumo);
      const updatedCart = cart.filter(
        (item) => !(item.idArticuloInsumo && String(item.idArticuloInsumo) === idInsumo)
      );
      setCart(updatedCart);
      return;
    }

    // Manejar eliminación de productos manufacturados normales
    if (!detalle.idArticuloManufacturado) {
      console.error('Intento de eliminar producto sin ID:', detalle);
      return;
    }

    // Asegurarnos de que el ID sea un string
    const idArticulo = String(detalle.idArticuloManufacturado);

    const updatedCart = cart.filter(
      (detallePedido) => String(detallePedido.idArticuloManufacturado) !== idArticulo
    );
    setCart(updatedCart);
  };

  const reduceAmountFromCart = (detalle: DetallePedido) => {
    // Manejar reducción de promociones
    if (detalle.tipo === 'PROMOCION' && detalle.idPromocion) {
      const idPromocion = String(detalle.idPromocion);

      const itemToReduce = cart.find(
        (item) => item.idPromocion && String(item.idPromocion) === idPromocion
      );

      if (!itemToReduce) {
        console.error(
          'No se encontró la promoción en el carrito para reducir su cantidad. ID:',
          idPromocion
        );
        return;
      }

      if (itemToReduce.cantidad === 1) {
        // Si solo queda 1, eliminar la promoción
        removeFromCart(detalle);
      } else {
        // Reducir la cantidad en 1
        const updatedCart = cart.map((item) =>
          item.idPromocion && String(item.idPromocion) === idPromocion
            ? { ...item, cantidad: (item.cantidad || 0) - 1 }
            : item
        );
        setCart(updatedCart);
      }
      return;
    }

    // Manejar reducción de insumos vendibles
    if (detalle.tipo === 'INSUMO' && detalle.idArticuloInsumo) {
      const idInsumo = String(detalle.idArticuloInsumo);

      const itemToReduce = cart.find(
        (item) => item.idArticuloInsumo && String(item.idArticuloInsumo) === idInsumo
      );

      if (!itemToReduce) {
        console.error(
          'No se encontró el insumo en el carrito para reducir su cantidad. ID:',
          idInsumo
        );
        return;
      }

      if (itemToReduce.cantidad === 1) {
        // Si solo queda 1, eliminar el insumo
        removeFromCart(detalle);
      } else {
        // Reducir la cantidad en 1
        const updatedCart = cart.map((item) =>
          item.idArticuloInsumo && String(item.idArticuloInsumo) === idInsumo
            ? { ...item, cantidad: (item.cantidad || 0) - 1 }
            : item
        );
        setCart(updatedCart);
      }
      return;
    }

    // Manejar reducción de productos manufacturados normales
    if (!detalle.idArticuloManufacturado) {
      console.error('Intento de reducir producto sin ID:', detalle);
      return;
    }

    const idArticulo = String(detalle.idArticuloManufacturado);

    const itemToReduce = cart.find(
      (detallePedido) => String(detallePedido.idArticuloManufacturado) === idArticulo
    );

    if (!itemToReduce) {
      console.error(
        'No se encontró el producto en el carrito para reducir su cantidad. ID:',
        idArticulo
      );
      return;
    }

    if (itemToReduce.cantidad === 1) {
      // Si solo queda 1, eliminar el producto
      removeFromCart(detalle);
    } else {
      // Reducir la cantidad en 1
      const updatedCart = cart.map((item) =>
        String(item.idArticuloManufacturado) === idArticulo
          ? { ...item, cantidad: (item.cantidad || 0) - 1 }
          : item
      );
      setCart(updatedCart);
    }
  };

  const updateQuantity = (itemId: string, cantidad: number) => {
    if (cantidad <= 0) {
      removeFromCart(itemId);
      return;
    }
    const id = itemId.startsWith('promo-') ? itemId.slice('promo-'.length) : itemId;
    setCart((prev) =>
      prev.map((item) => {
        const matches =
          String(item.idArticuloManufacturado) === id ||
          String(item.idPromocion) === id ||
          String(item.idArticuloInsumo) === id;
        return matches ? { ...item, cantidad } : item;
      })
    );
  };

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, reduceAmountFromCart, resetCart, updateQuantity }}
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
