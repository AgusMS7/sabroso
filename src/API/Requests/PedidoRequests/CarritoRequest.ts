import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';
import { DetallePedido } from '../../../Interfaces/ClientSide/DetallePedido';
import { getOne } from '../BaseRequests';

export const getProductosDelCarrito = async (userid: string): Promise<ArticuloManufacturado[]> => {
  const productos: ArticuloManufacturado[] = [];
  let storedCart: string | null = null;
  if (userid) {
    storedCart = localStorage.getItem('buenSaborCart' + userid);
  }

  if (!storedCart) {
    return productos;
  }

  let detalles: DetallePedido[] = [];
  try {
    detalles = JSON.parse(storedCart);
    if (!Array.isArray(detalles)) {
      console.warn('Carrito almacenado no es un array:', detalles);
      return productos;
    }
  } catch (error) {
    console.error('Error al parsear carrito desde localStorage:', error);
    return productos;
  }

  const promises = detalles
    .filter((item) => {
      const id = item.idArticuloManufacturado;
      return id != null && String(id).trim() !== '';
    })
    .map(async (item) => {
      try {
        const productId = String(item.idArticuloManufacturado);
        const response = await getOne({
          endpoint: '/articulos-manufacturados',
          id: productId,
        });
        if (response && typeof response === 'object' && response.id) {
          productos.push(response as ArticuloManufacturado);
        } else {
          console.warn(
            `No se pudo obtener o la respuesta no es válida para el producto con ID: ${item.idArticuloManufacturado}. Respuesta:`,
            response
          );
        }
      } catch (error) {
        console.error(`Error al obtener producto con ID ${item.idArticuloManufacturado}:`, error);
      }
    });

  await Promise.all(promises);

  return productos;
};
