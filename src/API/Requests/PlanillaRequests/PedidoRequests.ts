import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { PedidoStatus } from '../../../Utils/PlanillaUtils';
import { notify } from '../../../components/Toast/ToastAlert';

export const anularPedido = async (id?: number) => {
  const cancelToken = axios.CancelToken.source();

  try {
    if (id == undefined) {
      throw Error('Invalid id');
    }
    const response = await axios.put(
      backend_url + '/pedidos/cambiar-estado',
      { cancelToken: cancelToken.token },
      {
        params: {
          id: id,
          estado: PedidoStatus.CANCELADO,
        }
      }
    );
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    notify(error.message, 'error');
  }
  return () => cancelToken.cancel();
};

export const getPedidos = async (estado: string | null) => {
  try {
    const response = await axios.get(`${backend_url}/pedidos`, {
      params: {
        estado: estado,
      }
    });
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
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
