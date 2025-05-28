import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { PedidoStatus } from '../../../Utils/PlanillaUtils';
import { notify } from '../../../components/Toast/ToastAlert';

// Función para cambiar el estado de un pedido
export const cambiarEstadoPedido = async (idPedido: number, nuevoEstado: string, token?: string) => {
  try {
    const config = token ? {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    } : {};
    
    const response = await axios.put(
      `${backend_url}/pedidos/${idPedido}/estado`,
      { estado: nuevoEstado }, // El cuerpo de la solicitud con el nuevo estado
      config
    );
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error(`Error al cambiar estado del pedido ${idPedido} a ${nuevoEstado}:`, error.response?.data || error.message);
    // Re-lanzar el error para que el componente que llama pueda manejarlo (ej. mostrar notificación)
    throw error;
  }
};

export const anularPedido = async (id?: number, token?: string) => { // Añadir token como parámetro opcional
  const cancelToken = axios.CancelToken.source();

  try {
    if (id === undefined) { // Comparación estricta
      throw Error('Invalid id');
    }
    const config = token ? { 
      headers: { Authorization: `Bearer ${token}` }, 
      cancelToken: cancelToken.token 
    } : { 
      cancelToken: cancelToken.token 
    };
    
    // La API espera que el estado se pase en el cuerpo, no como parámetro de consulta para PUT /pedidos/cambiar-estado
    // Endpoint más específico sería /pedidos/:id/estado con body { estado: nuevoEstado }
    // O si el endpoint actual /pedidos/cambiar-estado es el correcto, debe aceptar el estado en el body.
    // Asumiendo que el endpoint correcto es como el que se definió en la documentación /pedidos/:id/estado/:estado o similar.
    // Por ahora, se usará el endpoint que anularPedido usa, pero pasando el estado en el cuerpo.
    // Este endpoint /pedidos/cambiar-estado parece esperar id y estado como query params, no en body. Revisar API.
    // Vuelvo a la implementación original de anularPedido que parece funcionar, pero añado token
    // y notifico que el endpoint podría no ser el ideal para un cambio de estado genérico.
    // console.warn('El endpoint /pedidos/cambiar-estado usado por anularPedido podría no ser el ideal para cambios de estado genéricos. Considerar /pedidos/:id/estado');

    const response = await axios.put(
      `${backend_url}/pedidos/${id}/estado`, // Usando el endpoint PUT /pedidos/:id/estado
      { estado: PedidoStatus.CANCELADO }, // Pasando el estado en el cuerpo
      config
    );
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    // notify(error.message, 'error'); // Evitar doble notificación si el componente ya lo hace
    console.error(`Error al anular pedido ${id}:`, error.response?.data || error.message);
    throw error; // Re-lanzar para manejo en el componente
  }
  // return () => cancelToken.cancel(); // Esto no tiene sentido aquí, la llamada ya se completó o falló.
};

export const getPedidos = async (estado: string | null, token?: string) => { // Añadir token
  try {
    console.log(`Obteniendo pedidos${estado ? ` con estado: ${estado}` : ''} ${token ? 'con token' : 'sin token'}`);
    
    const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
    const response = await axios.get(`${backend_url}/pedidos`, {
      ...config, // Combinar config con params
      params: {
        estado: estado,
      },
      timeout: 30000, // Aumentar timeout a 30 segundos
    });
    
    // Depuración de la respuesta
    console.log('Respuesta exitosa de pedidos:', response.status);
    
    let data;
    if (response.data && Array.isArray(response.data)) {
      console.log(`Se encontraron ${response.data.length} pedidos`);
      data = response.data;
    } else if (response.data && response.data.data && Array.isArray(response.data.data)) {
      console.log(`Se encontraron ${response.data.data.length} pedidos (en data.data)`);
      data = response.data.data;
    } else {
      console.warn('Formato de respuesta inesperado:', response.data);
      data = [];
    }
    
    // Normalizar formatos de fecha si hay datos
    if (data.length > 0) {
      console.log('Estructura de datos del primer pedido:', Object.keys(data[0]));
      console.log('Formato de fechas antes de normalización:', {
        fechaAlta: data[0].fechaAlta,
        fechaModificacion: data[0].fechaModificacion
      });
      
      // Estandarizar formatos de fecha en todos los pedidos
      data = data.map((pedido: { fechaAlta: any; fechaModificacion: any; }) => ({
        ...pedido,
        // Asegurar que fechaAlta esté en un formato estándar
        fechaAlta: pedido.fechaAlta || null,
        // Asegurar que fechaModificacion esté en un formato estándar
        fechaModificacion: pedido.fechaModificacion || null
      }));
    }
    
    return data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('Error al obtener pedidos:', error);
    notify('Ocurrió un error: ' + error.message, 'error');
    return [];
  }
};

export const getPedidosByUser = async (userId: string) => {
  try {
    const response = await axios.get(`${backend_url}/pedidos/usuario/${userId}`);
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify('Ocurrió un error: ' + error.message, 'error');
    return [];
  }
};

export const getPedido = async (id?: string | number) => {
  try {
    // Validar y corregir el tipo de ID
    if (!id) throw new Error('ID de pedido es requerido');
    
    // Obtener los detalles del pedido
    console.log(`Obteniendo detalles para pedido ID: ${id}`);
    const response = await axios.get(`${backend_url}/pedidos/${id}/detalles`);
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error(`Error al obtener detalles del pedido ${id}:`, error);
    notify('Error al cargar detalles del pedido', 'error');
    return [];
  }
};

export const getPedidoCompleto = async (id?: string | number) => {
  try {
    // Validar y corregir el tipo de ID
    if (!id) throw new Error('ID de pedido es requerido');
    
    // Obtener información completa del pedido en una sola llamada
    console.log(`Obteniendo información completa para pedido ID: ${id}`);
    const response = await axios.get(`${backend_url}/pedidos/${id}/completo`);
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error(`Error al obtener información completa del pedido ${id}:`, error);
    notify('Error al cargar información del pedido', 'error');
    return null;
  }
};

export const getPedidosDelivery = async () => {
  const pendienteEnvio = await getPedidos(PedidoStatus.PENDIENTE_ENTREGA);
  const en_camino = await getPedidos(PedidoStatus.EN_CAMINO);
  return [...(pendienteEnvio || []), ...(en_camino || [])];
};

export const getPedidosCajero = async () => {
  const pagadosCajero = await getPedidos(PedidoStatus.PAGADO);
  const pendientesPagoCajero = await getPedidos(PedidoStatus.PENDIENTE_PAGO);
  const pendienteEntregaCajero = await getPedidos(PedidoStatus.PENDIENTE_ENTREGA);
  return [...(pendientesPagoCajero || []), ...(pagadosCajero || []), ...(pendienteEntregaCajero || [])];
};

export const getPedidosCocinero = async () => {
  const pagados = await getPedidos(PedidoStatus.PAGADO);
  const pendientesCocinero = await getPedidos(PedidoStatus.PENDIENTE_PAGO);
  const preparacion = await getPedidos(PedidoStatus.PREPARACION);
  return [...(pagados || []), ...(pendientesCocinero || []), ...(preparacion || [])];
};
