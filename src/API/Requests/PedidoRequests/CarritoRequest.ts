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

  const promises = detalles.map(async (item) => {
    let endpoint = '';
    let id = '';

    if (item.idArticuloManufacturado) {
      endpoint = '/articulos-manufacturados';
      id = String(item.idArticuloManufacturado);
    } else if (item.idArticuloInsumo) {
      endpoint = '/articulos-insumo'; // ajusta si tu endpoint es diferente
      id = String(item.idArticuloInsumo);
    } else if (item.idPromocion) {
      endpoint = '/promociones';
      id = String(item.idPromocion);
    } else {
      console.warn('Item del carrito sin identificador válido:', item);
      return;
    }

    try {
      const response = await getOne({ endpoint, id });
      if (response && typeof response === 'object') {
        productos.push(response as any);
      }
    } catch (error) {
      console.error(`Error al obtener recurso ${endpoint}/${id}:`, error);
    }
  });

  await Promise.all(promises);

  return productos;
};
