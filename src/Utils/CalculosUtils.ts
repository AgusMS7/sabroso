import { ArticuloManufacturado } from '../Interfaces/ABM/ArticuloManufacturado';
import { DetalleProducto } from '../Interfaces/ABM/DetalleProducto';
import { DetallePedido } from '../Interfaces/ClientSide/DetallePedido';

export const calcularSubtotal = (
  productosPedido: ArticuloManufacturado[],
  detalles: DetallePedido[]
) => {
  let subtotal = 0;

  for (let producto of productosPedido) {
    if (producto.precioVenta !== null)
      subtotal += producto.precioVenta * detalles[productosPedido.indexOf(producto)]?.cantidad;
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
  console.log('Calculando costo estimado para', detallesProducto.length, 'detalles');

  if (!detallesProducto || detallesProducto.length === 0) {
    console.log('No hay detalles para calcular costo');
    return 0;
  }

  detallesProducto.forEach((detalle, index) => {
    const precio = detalle.articuloInsumo?.precioCompra;
    const cantidad = detalle.cantidad;
    
    console.log(`Detalle ${index}:`, {
      articuloId: detalle.idArticuloInsumo || detalle.articuloInsumo?.id,
      nombre: detalle.denominacion || detalle.articuloInsumo?.denominacion,
      precio: precio,
      cantidad: cantidad,
      subtotalActual: precio && cantidad ? precio * cantidad : 0
    });
    
    if (precio && cantidad) {
      const costoDetalle = precio * cantidad;
      subtotal += costoDetalle;
    }
  });
  
  console.log('Costo total calculado:', subtotal);
  return subtotal;
};
