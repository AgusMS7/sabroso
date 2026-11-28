import { useState, useCallback, useEffect } from 'react';
import { 
  CarritoUnificado, 
  ItemCarrito, 
  ValidacionCarrito,
  TipoProductoCarrito 
} from '../Interfaces/ClientSide/DetallePedido';
import { CarritoUnificadoService } from '../Services/CarritoUnificadoService';

const CARRITO_STORAGE_KEY = 'carrito_sabroso';

export const useCarritoUnificado = () => {
  const [carrito, setCarrito] = useState<CarritoUnificado>(() => {
    // Cargar carrito desde localStorage al inicializar
    const carritoGuardado = localStorage.getItem(CARRITO_STORAGE_KEY);
    if (carritoGuardado) {
      try {
        return JSON.parse(carritoGuardado);
      } catch (error) {
        console.error('Error al parsear carrito guardado:', error);
      }
    }
    return CarritoUnificadoService.limpiarCarrito();
  });

  const [validacion, setValidacion] = useState<ValidacionCarrito | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  // Guardar carrito en localStorage cuando cambie
  useEffect(() => {
    localStorage.setItem(CARRITO_STORAGE_KEY, JSON.stringify(carrito));
  }, [carrito]);

  // Agregar ítem al carrito
  const agregarItem = useCallback((item: ItemCarrito) => {
    setCarrito(carritoActual => CarritoUnificadoService.agregarItem(carritoActual, item));
    setValidacion(null); // Limpiar validación anterior
  }, []);

  // Remover ítem del carrito
  const removerItem = useCallback((idProducto: string, tipo: TipoProductoCarrito) => {
    setCarrito(carritoActual => CarritoUnificadoService.removerItem(carritoActual, idProducto, tipo));
    setValidacion(null);
  }, []);

  // Actualizar cantidad de ítem
  const actualizarCantidad = useCallback((idProducto: string, tipo: TipoProductoCarrito, cantidad: number) => {
    setCarrito(carritoActual => CarritoUnificadoService.actualizarCantidad(carritoActual, idProducto, tipo, cantidad));
    setValidacion(null);
  }, []);

  // Limpiar carrito
  const limpiarCarrito = useCallback(() => {
    setCarrito(CarritoUnificadoService.limpiarCarrito());
    setValidacion(null);
    localStorage.removeItem(CARRITO_STORAGE_KEY);
  }, []);

  // Actualizar observaciones generales
  const actualizarObservaciones = useCallback((observaciones: string) => {
    setCarrito(carritoActual => ({
      ...carritoActual,
      observacionesGenerales: observaciones
    }));
  }, []);

  // Validar carrito
  const validarCarrito = useCallback(async () => {
    if (CarritoUnificadoService.estaVacio(carrito)) {
      setValidacion({
        esValido: false,
        total: 0,
        totalCosto: 0,
        cantidadItems: 0,
        errores: ['El carrito está vacío'],
        advertencias: [],
        itemsDetalle: []
      });
      return false;
    }

    setIsValidating(true);
    try {
      const resultado = await CarritoUnificadoService.validarCarrito(carrito);
      setValidacion(resultado);
      return resultado.esValido;
    } catch (error) {
      console.error('Error validando carrito:', error);
      setValidacion({
        esValido: false,
        total: 0,
        totalCosto: 0,
        cantidadItems: 0,
        errores: ['Error al validar carrito'],
        advertencias: [],
        itemsDetalle: []
      });
      return false;
    } finally {
      setIsValidating(false);
    }
  }, [carrito]);

  // Helpers para crear ítems
  const agregarArticuloManufacturado = useCallback((idProducto: string, cantidad: number, observaciones?: string) => {
    const item = CarritoUnificadoService.crearItemManufacturado(idProducto, cantidad, observaciones);
    agregarItem(item);
  }, [agregarItem]);

  const agregarArticuloInsumo = useCallback((idProducto: string, cantidad: number, observaciones?: string) => {
    const item = CarritoUnificadoService.crearItemInsumo(idProducto, cantidad, observaciones);
    agregarItem(item);
  }, [agregarItem]);

  const agregarPromocion = useCallback((idProducto: string, cantidad: number, observaciones?: string) => {
    const item = CarritoUnificadoService.crearItemPromocion(idProducto, cantidad, observaciones);
    agregarItem(item);
  }, [agregarItem]);

  // Propiedades computadas
  const totalItems = CarritoUnificadoService.contarItems(carrito);
  const estaVacio = CarritoUnificadoService.estaVacio(carrito);
  const totalEstimado = validacion?.total || 0;

  return {
    // Estado
    carrito,
    validacion,
    isValidating,
    totalItems,
    estaVacio,
    totalEstimado,

    // Acciones
    agregarItem,
    removerItem,
    actualizarCantidad,
    limpiarCarrito,
    actualizarObservaciones,
    validarCarrito,

    // Helpers
    agregarArticuloManufacturado,
    agregarArticuloInsumo,
    agregarPromocion
  };
};
