import { ArticuloManufacturado } from '../Interfaces/ABM/ArticuloManufacturado';
import { DetalleProducto } from '../Interfaces/ABM/DetalleProducto';
import { DetallePedido } from '../Interfaces/ClientSide/DetallePedido';

export const calcularSubtotal = (
  productosPedido: ArticuloManufacturado[],
  detalles: DetallePedido[]
) => {
  let subtotal = 0;

  // Calcular productos normales
  for (let producto of productosPedido) {
    if (producto.precioVenta !== null) {
      const detalle = detalles.find(
  (d) => String(d.idArticuloManufacturado) === String((producto as any).idArticuloManufacturado || producto.id)
      );
      if (detalle) {
        subtotal += producto.precioVenta * detalle.cantidad;
      }
    }
  }

  // Calcular promociones
  const promociones = detalles.filter((d) => d.esPromocion && d.idPromocion);
  for (let promocion of promociones) {
    const precio = promocion.precioUnitario || promocion.promocion?.precio || 0;
    subtotal += precio * promocion.cantidad;
  }

  // Calcular insumos vendibles (tipo INSUMO)
  const insumos = detalles.filter((d: any) => d.tipo === 'INSUMO' && (d.idArticuloInsumo || d.insumo));
  for (let insumo of insumos) {
    const precio = (insumo as any).precioUnitario || (insumo as any).insumo?.precioVenta || 0;
    subtotal += precio * insumo.cantidad;
  }

  return subtotal;
};

export const calcularTiempoEspera = (productosPedido: ArticuloManufacturado[]) => {
  let tiempoTotal = 0;
  let itemsConTiempo = 0;
  for (let producto of productosPedido) {
    if (producto.tiempoEstimadoCocina !== null && producto.tiempoEstimadoCocina > 0) {
      tiempoTotal += producto.tiempoEstimadoCocina;
      itemsConTiempo++;
    }
  }
  // Si no hay productos o ninguno tiene tiempo de cocina, devuelve 0 o un valor por defecto.
  // O podrías sumar los tiempos en lugar de promediar, dependiendo de la lógica de negocio.
  // Por ahora, si no hay items con tiempo, devolvemos un default (ej. 15 minutos), o 0 si prefieres.
  if (itemsConTiempo === 0) {
    return 15; // O el valor por defecto que consideres apropiado, ej: 0
  }
  // Ejemplo: Suma de todos los tiempos de cocina (si un pedido tiene varios items)
  // return tiempoTotal;

  // Ejemplo: Promedio de los tiempos de cocina
  return Number((tiempoTotal / itemsConTiempo).toFixed(0));
};

export const calcularCostoEstimado = (detallesProducto: DetalleProducto[]) => {
  let subtotal = 0;
  if (!detallesProducto || detallesProducto.length === 0) {
    return 0;
  }

  detallesProducto.forEach((detalle, index) => {
    const precio = detalle.articuloInsumo?.precioCompra;
    const cantidad = detalle.cantidad;

    const subtotalActual = precio && cantidad ? precio * cantidad : 0;

    if (precio && cantidad) {
      const costoDetalle = precio * cantidad;
      subtotal += costoDetalle;
    }
  });

  return subtotal;
};

/**
 * Formatea un precio a formato de moneda argentina
 * @param precio - El precio a formatear
 * @returns El precio formateado como string
 */
export const formatearPrecio = (precio: number): string => {
  if (precio === null || precio === undefined || isNaN(precio)) {
    return '$0.00';
  }

  return precio.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/**
 * Formatea un precio simple sin símbolo de moneda
 * @param precio - El precio a formatear
 * @returns El precio formateado como string sin símbolo
 */
export const formatearPrecioSimple = (precio: number | string): string => {
  // Convertir a número si es string
  const numPrecio = typeof precio === 'string' ? parseFloat(precio) : precio;

  if (numPrecio === null || numPrecio === undefined || isNaN(numPrecio)) {
    return '0.00';
  }

  return numPrecio.toFixed(2);
};
