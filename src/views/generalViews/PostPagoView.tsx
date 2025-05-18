import { useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner/Banner';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faFaceDizzy, faWarning } from '@fortawesome/free-solid-svg-icons';
import { useEffect, useState } from 'react';
import axios, { AxiosError } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { Factura, Pedido } from '../../Interfaces/ClientSide/Pedido';
import CartConstants from '../../Utils/Constants/CartConstants';
import { useCart } from '../../context/CarritoProvider';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { delayedRedirect } from '../../Utils/NavigationUtils';
import { useAuth0 } from '@auth0/auth0-react';

export const PostPagoView = () => {
  const navigate = useNavigate();
  const { resetCart } = useCart();
  const [status, setStatus] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [timer, setTimer] = useState<number>(15);
  const { getAccessTokenSilently } = useAuth0();

  const generarPedido = async () => {
    setLoading(true);
    
    try {
      if (localStorage.getItem('informacionPedido') === null) {
        setError('No se encontró información del pedido');
        setLoading(false);
        return;
      }
      
      const informacionPedidoString = localStorage.getItem('informacionPedido');
      localStorage.removeItem('informacionPedido');

      console.log('Información del pedido:', informacionPedidoString);
      
      if (!informacionPedidoString) {
        setError('La información del pedido está vacía');
        setLoading(false);
        return;
      }
      
      // Parsear el pedido desde localStorage
      const pedidoOriginal: Pedido = JSON.parse(informacionPedidoString);
      
      // Mostrar todos los datos originales para diagnóstico
      console.log('Pedido Original completo:', pedidoOriginal);
      console.log('Productos en el pedido original:', pedidoOriginal.productos);
      
      // Verificar si el pedido tiene un domicilio seleccionado cuando es entrega a domicilio
      if (pedidoOriginal.tipoEnvio === CartConstants.DELIVERY && !pedidoOriginal.idDomicilioEntrega) {
        setError('Debes seleccionar un domicilio para la entrega');
        setLoading(false);
        
        // Para mejorar la experiencia, guardamos de nuevo la información del pedido para que
        // se mantenga al redirigir al carrito
        localStorage.setItem('informacionPedido', JSON.stringify(pedidoOriginal));
        
        // No hacemos redirección automática, en su lugar añadimos un botón para volver al carrito
        return;
      }
      
      // Crear un nuevo objeto para el backend
      const pedido = {
        auth0Id: pedidoOriginal.auth0Id,
        tipoEnvio: pedidoOriginal.tipoEnvio,
        idDomicilioEntrega: pedidoOriginal.idDomicilioEntrega ? 
          String(pedidoOriginal.idDomicilioEntrega) : null,
        tiempoEstimadoFinalizacion: pedidoOriginal.tiempoEstimadoFinalizacion,
        productos: pedidoOriginal.productos?.map(producto => ({
          // Asegurarnos de que el ID sea un string para mantener el UUID completo
          idArticuloManufacturado: String(producto.idArticuloManufacturado),
          cantidad: producto.cantidad
        })),
        factura: {
          formaPago: CartConstants.EFECTIVO,
          total: pedidoOriginal.total || 0
        }
      };
      
      // Mostrar estructura final del pedido
      console.log('Enviando pedido al servidor (estructura final):', JSON.stringify(pedido, null, 2));
      
      const accessToken = await getAccessTokenSilently();
      const response = await axios.post(`${backend_url}/pedidos/alta`, pedido, {
        headers: {
          Authorization: 'Bearer ' + accessToken,
        },
      });
      
      console.log('Respuesta del servidor:', response.data);
      
      // Limpiar el carrito después de crear el pedido exitosamente
      resetCart();
      setStatus(true);
      notify('Pedido creado exitosamente', 'success');
    } catch (err) {
      console.error('Error al generar pedido:', err);
      const error = err as AxiosError;
      const errorMessage = error.response?.data as string || 'Error al crear el pedido';
      setError(errorMessage);
      notify(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generarPedido();
    
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    
    const timeout = delayedRedirect(() => navigate('/'), 15000);
    
    return () => {
      clearInterval(interval);
      clearInterval(timeout);
    };
  }, []);
  
  return (
    <div className="p-4">
      <ToastAlert />
      
      {loading ? (
        <Banner
          color="amber"
          icon={<FontAwesomeIcon icon={faWarning} size="lg" />}
          text="Procesando tu pedido. Por favor espera..."
        />
      ) : error ? (
        error === 'Debes seleccionar un domicilio para la entrega' ? (
          <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-lg p-6 max-w-2xl mx-auto">
            <div className="flex items-center text-rose-600 dark:text-rose-400 mb-4">
              <FontAwesomeIcon icon={faFaceDizzy} size="lg" className="mr-3" />
              <h2 className="text-xl font-bold">Error: {error}</h2>
            </div>
            <p className="mb-6 text-neutral-700 dark:text-neutral-300">
              Para completar tu pedido con entrega a domicilio, es necesario seleccionar una dirección de entrega. Por favor, vuelve al carrito para seleccionar o añadir un domicilio.
            </p>
            <div className="flex justify-center">
              <button
                onClick={() => navigate('/carrito')}
                className="bg-amber-500 hover:bg-amber-600 text-white py-3 px-6 rounded-lg shadow-md transition-all transform hover:scale-105 focus:outline-none"
              >
                Volver al carrito
              </button>
            </div>
          </div>
        ) : (
          <Banner
            color="rose"
            icon={<FontAwesomeIcon icon={faFaceDizzy} size="lg" />}
            text={`Error: ${error}. Serás redirigido en ${timer} segundos`}
            homeButton={true}
          />
        )
      ) : (
        <Banner
          color="green"
          icon={<FontAwesomeIcon icon={faCheck} size="lg" />}
          text={`¡Pedido realizado con éxito! Recuerda abonar al recibirlo. Serás redirigido en ${timer} segundos`}
          homeButton={true}
        />
      )}
    </div>
  );
};
