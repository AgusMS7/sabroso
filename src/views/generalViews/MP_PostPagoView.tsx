import { useLocation, useNavigate } from 'react-router-dom';
import { Banner } from '../../components/Banner/Banner';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faClock, faFaceDizzy, faXmark, faCog, faCheckCircle, faExclamationTriangle, faTimesCircle } from '@fortawesome/free-solid-svg-icons';
import { useEffect, useState } from 'react';
import axios, { AxiosError } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { Factura, Pedido } from '../../Interfaces/ClientSide/Pedido';
import CartConstants from '../../Utils/Constants/CartConstants';
import { useCart } from '../../context/CarritoProvider';
import { delayedRedirect } from '../../Utils/NavigationUtils';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { useAuth0 } from '@auth0/auth0-react';
export const MP_PostPagoView = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const mpstatus = queryParams.get('status');
  const [status, setStatus] = useState<boolean>(true);

  const { resetCart } = useCart();
  const [timer, setTimer] = useState<number>(15);
  const { getAccessTokenSilently } = useAuth0();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const getBanner = () => {
    return (
      <div className="p-4">
        <ToastAlert />
        {loading ? (
          <Banner
            icon={<FontAwesomeIcon icon={faCog} spin size="lg" className="text-blue-400" />}
            text="Procesando tu pago. Por favor espera..."
            className="bg-blue-500/10 border border-blue-500/30 text-blue-300"
            textClassName="text-xl font-display"
          />
        ) : status ? (
          <Banner
            icon={<FontAwesomeIcon icon={faCheckCircle} size="lg" className="text-green-400" />}
            text={`¡Pago realizado con éxito! Serás redirigido en ${timer} segundos`}
            homeButton
            onHomeClick={() => navigate('/')}
            className="bg-green-500/10 border border-green-500/30 text-green-300"
            textClassName="text-xl font-display"
            buttonClassName="bg-green-500 hover:bg-green-600 text-dark-primary"
          />
        ) : error ? (
          <Banner
            icon={<FontAwesomeIcon icon={faExclamationTriangle} size="lg" className="text-red-400" />}
            text={`Error: ${error}. Serás redirigido en ${timer} segundos`}
            homeButton
            onHomeClick={() => navigate('/')}
            className="bg-red-500/10 border border-red-500/30 text-red-300"
            textClassName="text-xl font-display"
            buttonClassName="bg-red-500 hover:bg-red-600 text-dark-primary"
          />
        ) : (
          <Banner
            icon={<FontAwesomeIcon icon={faTimesCircle} size="lg" className="text-yellow-400" />}
            text={`El pago fue cancelado o rechazado. Serás redirigido en ${timer} segundos`}
            homeButton
            onHomeClick={() => navigate('/')}
            className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-300"
            textClassName="text-xl font-display"
            buttonClassName="bg-yellow-500 hover:bg-yellow-600 text-dark-primary"
          />
        )}
      </div>
    );
  };

  const generarPedido = async () => {
    if (localStorage.getItem('informacionPedido') !== null) {
      let informacionPedidoString = localStorage.getItem('informacionPedido');
      localStorage.removeItem('informacionPedido');

      let factura: Factura = {
        mpPaymentId: Number(queryParams.get('collection_id')),
        mpMerchantOrderId: Number(queryParams.get('merchant_order_id')),
        mpPreferenceId: queryParams.get('preference_id'),
        mpPaymentType: queryParams.get('payment_type'),
        formaPago: CartConstants.MERCADO_PAGO,
      };

      if (informacionPedidoString !== null) {
        let pedido: Pedido = JSON.parse(informacionPedidoString);
        pedido.factura = factura;

        console.log(informacionPedidoString);
        if (mpstatus === 'approved') {
          try {
            const accessToken = await getAccessTokenSilently({
              authorizationParams: {
                // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
              },
              timeoutInSeconds: 10, // Agregar timeout
            });
            const response = await axios.post(`${backend_url}/pedidos`, pedido, {
              headers: { Authorization: 'Bearer ' + accessToken },
            });
            resetCart();
            if (response.status !== 200) {
              notify('Se genero tu pedido, pero algo salio mal. Por favor, contactanos', 'error');
            }else{
              setStatus(true)
            }
          } catch (error: any) { // Tipar el error
            if (error.message === 'Timeout') {
              notify('La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.', 'error');
            } else {
              notify('Error al obtener el token de autenticación.', 'error');
            }
            console.error('Error en getAccessTokenSilently:', error);
          }
        }
      }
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
  return <div>{getBanner()}</div>;
};
