import axios from 'axios';
import { API_URL } from "../../../Utils/Config";
import { DetalleProducto } from '../../../Interfaces/ABM/DetalleProducto';

export async function getDetalles({ id }: { id: string | number }) {
  try {
    console.log(`Obteniendo detalles para producto ID: ${id}`);
    
    // Usar el endpoint correcto según la documentación de la API
    const response = await axios.get(`${API_URL}/articulos-manufacturados-detalles/by-producto/${id}`);
    
    console.log('Respuesta de detalles obtenida:', response);
    
    // Verificar diferentes posibles formatos de respuesta
    let detalles: any[] = [];
    
    if (response.data && Array.isArray(response.data)) {
      detalles = response.data;
    } else if (response.data && Array.isArray(response.data.content)) {
      detalles = response.data.content;
    } else if (response.data && response.data.data && Array.isArray(response.data.data)) {
      detalles = response.data.data;
    } else {
      console.warn('Formato de respuesta no reconocido:', response.data);
    }
    
    // Asegurarse de que cada detalle tiene la estructura esperada
    const detallesFormateados = detalles.map((detalle: any) => {
      return {
        id: detalle.id,
        idArticuloInsumo: detalle.articuloInsumoId || detalle.idArticuloInsumo,
        idArticuloManufacturado: detalle.articuloManufacturadoId,
        cantidad: detalle.cantidad,
        denominacion: detalle.denominacion || (detalle.articuloInsumo?.denominacion || 'Sin denominación'),
        articuloInsumo: detalle.articuloInsumo || null,
        unidadMedida: detalle.unidadMedida || (detalle.articuloInsumo?.unidadMedida || null),
      } as DetalleProducto;
    });
    
    console.log('Detalles formateados:', detallesFormateados);
    return detallesFormateados;
  } catch (error) {
    console.error('Error al obtener detalles del producto:', error);
    throw error;
  }
}

/**
 * Elimina un detalle de producto (ingrediente) por su ID
 * @param id ID del detalle a eliminar
 * @returns Promise con el resultado de la eliminación
 */
export async function deleteDetalle(id: string | number) {
  try {
    console.log(`Eliminando detalle con ID: ${id}`);
    
    // Llamar al endpoint para eliminar el detalle
    const response = await axios.delete(`${API_URL}/articulos-manufacturados-detalles/${id}`);
    
    console.log('Respuesta de eliminación:', response);
    return response.data;
  } catch (error) {
    console.error('Error al eliminar detalle del producto:', error);
    throw error;
  }
}

/**
 * Crea un nuevo detalle de producto (ingrediente)
 * @param detalle Objeto con la información del detalle a crear
 * @returns Promise con el resultado de la creación
 */
export async function createDetalle(detalle: Partial<DetalleProducto>) {
  try {
    console.log(`Creando nuevo detalle para producto ID: ${detalle.idArticuloManufacturado}`, detalle);
    
    // Llamar al endpoint para crear el detalle
    const response = await axios.post(`${API_URL}/articulos-manufacturados-detalles`, detalle);
    
    console.log('Respuesta de creación de detalle:', response);
    return response.data;
  } catch (error) {
    console.error('Error al crear detalle del producto:', error);
    throw error;
  }
}

/**
 * Elimina todos los detalles de un producto manufacturado
 * @param idProducto ID del artículo manufacturado
 * @returns Promise con el resultado de la eliminación masiva
 */
export async function deleteAllDetalles(idProducto: string | number) {
  try {
    console.log(`Eliminando todos los detalles del producto ID: ${idProducto}`);
    
    // Llamar al endpoint para eliminar todos los detalles del producto
    const response = await axios.delete(`${API_URL}/articulos-manufacturados-detalles/by-producto/${idProducto}`);
    
    console.log('Respuesta de eliminación masiva:', response);
    return response.data;
  } catch (error) {
    console.error('Error al eliminar todos los detalles del producto:', error);
    throw error;
  }
}
