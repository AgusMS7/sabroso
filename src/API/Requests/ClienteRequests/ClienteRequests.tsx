import axios, { AxiosError } from 'axios';
import { backend_url } from '../../../Utils/ConstUtils';
import { notify } from '../../../components/Toast/ToastAlert';

// Función para limitar la frecuencia de llamadas
function throttle<T extends (...args: any[]) => Promise<any>>(
  func: T,
  wait: number = 1000
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
  let lastCall = 0;
  let lastPromise: Promise<any> | null = null;

  return (...args: Parameters<T>): Promise<ReturnType<T>> => {
    const now = Date.now();
    
    if (now - lastCall < wait) {
      return lastPromise as Promise<ReturnType<T>>;
    }

    lastCall = now;
    lastPromise = func(...args);
    return lastPromise as Promise<ReturnType<T>>;
  };
}

// Interfaz para la solicitud de actualización de cliente
interface UpdateClienteProps {
  clienteId: string;
  clienteData: {
    nombre?: string;
    apellido?: string;
    telefono?: string;
    email?: string;
    fechaNacimiento?: Date | string;
  };
  token?: string;
}

// Función para obtener los datos de un cliente por ID
export const getCliente = async (clienteId: string, token?: string) => {
  try {
    if (!clienteId) {
      throw new Error('ID de cliente es requerido');
    }

    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await axios.get(`${backend_url}/clientes/${clienteId}`, { headers });
    
    console.log('Datos del cliente obtenidos:', response.data);
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('Error al obtener datos del cliente:', error);
    
    if (error.response?.status === 404) {
      notify('Cliente no encontrado', 'error');
    } else {
      notify(`Error al obtener cliente: ${error.message}`, 'error');
    }
    
    throw error;
  }
};

// Función para actualizar los datos de un cliente
export const updateCliente = async ({ clienteId, clienteData, token }: UpdateClienteProps) => {
  try {
    if (!clienteId) {
      throw new Error('ID de cliente es requerido para actualizar');
    }
    
    // Asegurar que la fecha de nacimiento se envíe correctamente sin problemas de zona horaria
    if (clienteData.fechaNacimiento) {
      // Si la fecha tiene formato YYYY-MM-DD, aseguramos que se envíe tal cual sin convertir a Date
      if (typeof clienteData.fechaNacimiento === 'string' && 
          clienteData.fechaNacimiento.match(/^\d{4}-\d{2}-\d{2}$/)) {
        // Ya está en el formato correcto, no hacemos nada
      } else if (clienteData.fechaNacimiento instanceof Date) {
        // Si es un objeto Date, lo formateamos a YYYY-MM-DD
        const fecha = clienteData.fechaNacimiento;
        const year = fecha.getFullYear();
        const month = String(fecha.getMonth() + 1).padStart(2, '0');
        const day = String(fecha.getDate()).padStart(2, '0');
        clienteData.fechaNacimiento = `${year}-${month}-${day}`;
      }
    }
    
    console.log(`Actualizando cliente con ID: ${clienteId}`);
    console.log('Datos a actualizar:', clienteData);
    
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await axios.put(
      `${backend_url}/clientes/${clienteId}`,
      clienteData,
      { headers }
    );
    
    console.log('Cliente actualizado correctamente:', response.data);
    notify('Perfil actualizado correctamente', 'success');
    
    return response.data;
  } catch (err) {
    const error = err as AxiosError;
    console.error('Error al actualizar cliente:', error);
      // Intentar extraer un mensaje de error más amigable
    let errorMessage = 'Error desconocido al actualizar perfil';
    
    if (error.response?.data) {
      const responseData = error.response.data as any;
      
      if (typeof responseData === 'string') {
        errorMessage = responseData;
      } else if (responseData && responseData.message) {
        errorMessage = Array.isArray(responseData.message) 
          ? responseData.message.join(', ') 
          : responseData.message;
      } else if (responseData && responseData.error) {
        errorMessage = responseData.error;
      }
    } else {
      errorMessage = error.message;
    }
    
    notify(`Error: ${errorMessage}`, 'error');
    throw error;
  }
};

// Versión con throttle para evitar múltiples llamadas rápidas
export const updateClienteThrottled = throttle(
  updateCliente,
  1000
);
