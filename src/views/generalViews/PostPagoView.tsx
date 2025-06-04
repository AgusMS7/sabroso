import { useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner/Banner';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faFaceDizzy, faWarning, faCheckCircle, faTimesCircle, faHourglassHalf } from '@fortawesome/free-solid-svg-icons';
import { useEffect, useState } from 'react';
import axios, { AxiosError } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { Factura, Pedido } from '../../Interfaces/ClientSide/Pedido';
import CartConstants from '../../Utils/Constants/CartConstants';
import { useCart } from '../../context/CarritoProvider';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { delayedRedirect } from '../../Utils/NavigationUtils';
import { useAuth0 } from '@auth0/auth0-react';
import { Button } from '../../components/Botones/Button';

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
      
      const accessToken = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
        },
        timeoutInSeconds: 10, // Agregar timeout
      });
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
          icon={<FontAwesomeIcon icon={faWarning} size="lg" className="text-yellow-400"/>}
          text="Procesando tu pedido. Por favor espera..."
          className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-300"
          textClassName="text-xl font-display"
        />
      ) : error ? (
        error === 'Debes seleccionar un domicilio para la entrega' ? (
          <div className="bg-dark-surface rounded-lg shadow-card-dark p-6 max-w-2xl mx-auto">
            <div className="flex items-center text-accent-magenta mb-4">
              <FontAwesomeIcon icon={faFaceDizzy} size="lg" className="mr-3" />
              <h2 className="text-xl font-display text-text-dark-primary">Error: {error}</h2>
            </div>
            <p className="mb-6 text-text-dark-secondary">
              Para completar tu pedido con entrega a domicilio, es necesario seleccionar una dirección de entrega. Por favor, vuelve al carrito para seleccionar o añadir un domicilio.
            </p>
            <div className="flex justify-center">
              <Button
                type="button"
                callback={() => navigate('/carrito')}
                content="Volver al Carrito"
                className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md transition-all"
              />
            </div>
          </div>
        ) : (
          <Banner
            icon={<FontAwesomeIcon icon={faTimesCircle} size="lg" className="text-red-400" />}
            text={`Error: ${error}. Serás redirigido en ${timer} segundos`}
            className="bg-red-500/10 border border-red-500/30 text-red-300"
            textClassName="text-xl font-display"
            buttonClassName="bg-red-500 hover:bg-red-600 text-dark-primary"
            homeButton
            onHomeClick={() => navigate('/')}
          />
        )
      ) : (
        <Banner 
          icon={<FontAwesomeIcon icon={faCheckCircle} className="text-green-400" />}
          text="¡Pedido Confirmado con Éxito!"
          className="bg-green-500/10 border border-green-500/30 text-green-300"
          textClassName="text-2xl font-display"
          buttonClassName="bg-green-500 hover:bg-green-600 text-dark-primary"
          homeButton
          onHomeClick={() => navigate('/')}
        />
      )}
    </div>
  );
};
