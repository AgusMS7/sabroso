import React, { createContext, useContext } from 'react';
import { 
  CarritoUnificado, 
  ItemCarrito, 
  ValidacionCarrito,
  TipoProductoCarrito 
} from '../Interfaces/ClientSide/DetallePedido';
import { useCarritoUnificado } from '../hooks/useCarritoUnificado';

interface CarritoUnificadoContextProps {
  // Estado del carrito
  carrito: CarritoUnificado;
  validacion: ValidacionCarrito | null;
  isValidating: boolean;
  totalItems: number;
  estaVacio: boolean;
  totalEstimado: number;

  // Acciones básicas
  agregarItem: (item: ItemCarrito) => void;
  removerItem: (idProducto: string, tipo: TipoProductoCarrito) => void;
  actualizarCantidad: (idProducto: string, tipo: TipoProductoCarrito, cantidad: number) => void;
  limpiarCarrito: () => void;
  actualizarObservaciones: (observaciones: string) => void;
  validarCarrito: () => Promise<boolean>;

  // Helpers específicos
  agregarArticuloManufacturado: (idProducto: string, cantidad: number, observaciones?: string) => void;
  agregarArticuloInsumo: (idProducto: string, cantidad: number, observaciones?: string) => void;
  agregarPromocion: (idProducto: string, cantidad: number, observaciones?: string) => void;
}

const CarritoUnificadoContext = createContext<CarritoUnificadoContextProps | undefined>(undefined);

interface CarritoUnificadoProviderProps {
  children: React.ReactNode;
}

export const CarritoUnificadoProvider: React.FC<CarritoUnificadoProviderProps> = ({ children }) => {
  const carritoHook = useCarritoUnificado();

  return (
    <CarritoUnificadoContext.Provider value={carritoHook}>
      {children}
    </CarritoUnificadoContext.Provider>
  );
};

// Hook para usar el contexto del carrito
export const useCarritoUnificadoContext = (): CarritoUnificadoContextProps => {
  const context = useContext(CarritoUnificadoContext);
  if (!context) {
    throw new Error('useCarritoUnificadoContext debe ser usado dentro de CarritoUnificadoProvider');
  }
  return context;
};

// Hook alternativo que mantiene compatibilidad con el sistema anterior
export const useCartCompat = () => {
  const {
    carrito,
    agregarItem,
    removerItem,
    actualizarCantidad,
    limpiarCarrito,
    totalItems,
    estaVacio,
    totalEstimado
  } = useCarritoUnificadoContext();

  // Adaptar métodos para compatibilidad
  const addToCart = (detalle: any) => {
    let tipo: TipoProductoCarrito;
    let idProducto: string;

    if (detalle.idArticuloManufacturado) {
      tipo = TipoProductoCarrito.ARTICULO_MANUFACTURADO;
      idProducto = detalle.idArticuloManufacturado;
    } else if (detalle.idArticuloInsumo) {
      tipo = TipoProductoCarrito.ARTICULO_INSUMO;
      idProducto = detalle.idArticuloInsumo;
    } else if (detalle.idPromocion) {
      tipo = TipoProductoCarrito.PROMOCION;
      idProducto = detalle.idPromocion;
    } else {
      console.error('Tipo de producto no válido:', detalle);
      return;
    }

    const item: ItemCarrito = {
      tipo,
      idProducto,
      cantidad: detalle.cantidad || 1,
      observaciones: detalle.observaciones
    };

    agregarItem(item);
  };

  const removeFromCart = (detalle: any) => {
    let tipo: TipoProductoCarrito;
    let idProducto: string;

    if (detalle.idArticuloManufacturado) {
      tipo = TipoProductoCarrito.ARTICULO_MANUFACTURADO;
      idProducto = detalle.idArticuloManufacturado;
    } else if (detalle.idArticuloInsumo) {
      tipo = TipoProductoCarrito.ARTICULO_INSUMO;
      idProducto = detalle.idArticuloInsumo;
    } else if (detalle.idPromocion) {
      tipo = TipoProductoCarrito.PROMOCION;
      idProducto = detalle.idPromocion;
    } else {
      console.error('Tipo de producto no válido:', detalle);
      return;
    }

    removerItem(idProducto, tipo);
  };

  const resetCart = limpiarCarrito;

  // Convertir carrito unificado a formato legacy para compatibilidad
  const cart = carrito.items.map(item => ({
    tipo: item.tipo === TipoProductoCarrito.ARTICULO_MANUFACTURADO ? 'ARTICULO' : 
          item.tipo === TipoProductoCarrito.PROMOCION ? 'PROMOCION' : 'INSUMO',
    idArticuloManufacturado: item.tipo === TipoProductoCarrito.ARTICULO_MANUFACTURADO ? item.idProducto : undefined,
    idArticuloInsumo: item.tipo === TipoProductoCarrito.ARTICULO_INSUMO ? item.idProducto : undefined,
    idPromocion: item.tipo === TipoProductoCarrito.PROMOCION ? item.idProducto : undefined,
    cantidad: item.cantidad,
    observaciones: item.observaciones,
    precioUnitario: item.precioUnitario
  }));

  return {
    cart,
    addToCart,
    removeFromCart,
    resetCart,
    totalItems,
    estaVacio,
    totalEstimado
  };
};
