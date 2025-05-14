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
  let promedioT = 0;
  for (let producto of productosPedido) {
    if (producto.tiempoEstimadoCocina !== null) promedioT += producto.tiempoEstimadoCocina;
  }
  return Number((promedioT / productosPedido.length).toFixed(0));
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
