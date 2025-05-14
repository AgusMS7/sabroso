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
        <Banner
          color="rose"
          icon={<FontAwesomeIcon icon={faFaceDizzy} size="lg" />}
          text={`Error: ${error}. Serás redirigido en ${timer} segundos`}
          homeButton={true}
        />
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
