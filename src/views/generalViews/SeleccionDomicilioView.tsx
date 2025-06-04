import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { getDomicilios } from '../../API/Requests/DomicilioRequests/DomicilioRequests';
import { notify } from '../../components/Toast/ToastAlert';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHome, faMapMarkerAlt, faPlus } from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../components/Botones/Button';
import { Domicilio } from '../../Interfaces/ClientSide/Domicilio';

const SeleccionDomicilioView: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, loginWithRedirect, getAccessTokenSilently } = useAuth0();
  
  const [domicilios, setDomicilios] = useState<Domicilio[]>([]);
  const [selectedDomicilioId, setSelectedDomicilioId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
    // Cargar los domicilios del usuario
  useEffect(() => {
    if (!isAuthenticated) {
      loginWithRedirect({
        appState: {
          returnTo: '/seleccion-domicilio',
        },
      });
      return;
    }
    
    const fetchDomicilios = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const accessToken = await getAccessTokenSilently({
          authorizationParams: {
            // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
          },
          timeoutInSeconds: 10, // Agregar timeout
        });
        const response = await getDomicilios(user?.sub!);
        
        if (response.data && Array.isArray(response.data) && response.data.length > 0) {
          setDomicilios(response.data);
          
          // Si hay un domicilio en informacionPedido, seleccionarlo
          const pedidoInfo = localStorage.getItem('informacionPedido');
          if (pedidoInfo) {
            const pedido = JSON.parse(pedidoInfo);
            if (pedido.idDomicilioEntrega) {
              // Verificar que el domicilio existe en la lista actualizada
              const domicilioExiste = response.data.some(
                (domicilio: Domicilio) => domicilio.id?.toString() === pedido.idDomicilioEntrega
              );
              
              if (domicilioExiste) {
                setSelectedDomicilioId(pedido.idDomicilioEntrega);
              } else {
                // Si no existe, seleccionar el primero
                setSelectedDomicilioId(response.data[0].id?.toString() || null);
              }
            } else {
              // Si no hay domicilio en el pedido, seleccionar el primero
              setSelectedDomicilioId(response.data[0].id?.toString() || null);
            }
          } else {
            // Si no hay información de pedido, seleccionar el primero
            setSelectedDomicilioId(response.data[0].id?.toString() || null);
          }
        } else {
          setDomicilios([]);
          setSelectedDomicilioId(null);
        }
      } catch (err) {
        console.error('Error al cargar domicilios:', err);
        setError('No pudimos cargar tus domicilios. Por favor, intenta nuevamente.');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDomicilios();
  }, [isAuthenticated, user, getAccessTokenSilently, loginWithRedirect]);
  
  // Manejar la selección de domicilio
  const handleDomicilioChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDomicilioId(event.target.value);
  };
  // Manejar la continuación al pago
  const handleContinuarPago = () => {
    // Verificar si hay domicilios para seleccionar
    if (domicilios.length === 0) {
      notify('Debes agregar al menos un domicilio para continuar', 'warning');
      return;
    }
    
    // Verificar si se ha seleccionado un domicilio
    if (!selectedDomicilioId) {
      notify('Por favor, selecciona un domicilio para la entrega', 'warning');
      return;
    }
    
    // Recuperar información del pedido del localStorage
    const pedidoInfo = localStorage.getItem('informacionPedido');
    if (!pedidoInfo) {
      notify('No se encontró información del pedido', 'error');
      navigate('/carrito');
      return;
    }
    
    try {
      // Actualizar la información del pedido con el domicilio seleccionado
      const pedido = JSON.parse(pedidoInfo);
      
      // Buscar el domicilio seleccionado para obtener toda su información
      const domicilioSeleccionado = domicilios.find(d => d.id?.toString() === selectedDomicilioId);
      
      if (!domicilioSeleccionado) {
        notify('El domicilio seleccionado no se encuentra en la lista', 'error');
        return;
      }
      
      // Guardar el ID del domicilio en el pedido
      pedido.idDomicilioEntrega = selectedDomicilioId;
      
      // También podemos guardar información adicional del domicilio (no necesario pero útil)
      pedido.domicilioEntrega = {
        id: domicilioSeleccionado.id,
        calle: domicilioSeleccionado.calle,
        numero: domicilioSeleccionado.numero,
        localidad: domicilioSeleccionado.localidad,
        codigoPostal: domicilioSeleccionado.codigoPostal,
        pisoDpto: domicilioSeleccionado.pisoDpto,
        numeroDpto: domicilioSeleccionado.numeroDpto
      };
      
      localStorage.setItem('informacionPedido', JSON.stringify(pedido));
      
      // Mostrar notificación de éxito
      notify('Domicilio seleccionado correctamente', 'success');
      
      // Continuar al pago
      navigate('/PostPayment');
    } catch (error) {
      console.error('Error al procesar la información del domicilio:', error);
      notify('Ocurrió un error al seleccionar el domicilio', 'error');
    }
  };
  
  // Mostrar pantalla de carga mientras se obtienen los datos
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-100 dark:bg-neutral-900">
        <div className="w-16 h-16 border-t-4 border-amber-500 border-solid rounded-full animate-spin"></div>
      </div>
    );
  }
  
  return (
    <div className="bg-neutral-100 dark:bg-neutral-900 min-h-screen py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-xl overflow-hidden">
          <div className="bg-amber-500 p-6 text-white">
            <h1 className="text-2xl md:text-3xl font-bold flex items-center">
              <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-3" />
              Selecciona el domicilio de entrega
            </h1>
            <p className="mt-2 opacity-90">Elige dónde quieres recibir tu pedido o agrega un nuevo domicilio</p>
          </div>
          
          <div className="p-6">
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 dark:bg-red-900/30 dark:border-red-500">
                <p className="text-red-700 dark:text-red-400">{error}</p>
              </div>
            )}
            
            {domicilios.length === 0 ? (
              <div className="text-center py-10">
                <FontAwesomeIcon icon={faHome} className="text-4xl text-amber-500 mb-4" />
                <h2 className="text-xl font-medium mb-2 dark:text-white">No tienes domicilios registrados</h2>
                <p className="text-neutral-600 dark:text-neutral-400 mb-6">
                  Para continuar con tu pedido, necesitas agregar al menos un domicilio de entrega
                </p>
                <Button
                  color="rojo"
                  content="Agregar nuevo domicilio"
                  callback={() => navigate('/NuevoDomicilio')}
                  type="button"
                  textSize="text-lg"
                />
              </div>
            ) : (
              <>
                <div className="space-y-6 mb-8">
                  <h2 className="text-xl font-medium dark:text-white">Tus domicilios</h2>
                  
                  <div className="space-y-4">                    {domicilios.map((domicilio) => (
                      <label
                        key={domicilio.id}
                        className={`block relative border-2 rounded-lg p-4 cursor-pointer transition-all ${
                          selectedDomicilioId === domicilio.id?.toString()
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                            : 'border-neutral-200 dark:border-neutral-700 hover:border-amber-300 dark:hover:border-amber-700'
                        }`}
                      >
                        <div className="flex items-start">
                          <input
                            type="radio"
                            name="domicilio"
                            value={domicilio.id?.toString()}
                            checked={selectedDomicilioId === domicilio.id?.toString()}
                            onChange={handleDomicilioChange}
                            className="mr-4 mt-1 h-5 w-5 text-amber-500 border-neutral-300 focus:ring-amber-500"
                          />
                          <div className="flex-grow">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium text-lg dark:text-white">
                                  {domicilio.calle} {domicilio.numero}
                                  {domicilio.pisoDpto && `, Piso ${domicilio.pisoDpto}`}
                                  {domicilio.numeroDpto && `, Dpto ${domicilio.numeroDpto}`}
                                </p>
                                <p className="text-neutral-600 dark:text-neutral-400">
                                  {domicilio.localidad} ({domicilio.codigoPostal})
                                </p>
                              </div>
                              {selectedDomicilioId === domicilio.id?.toString() && (
                                <span className="inline-flex items-center justify-center bg-amber-500 text-white w-6 h-6 rounded-full">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-4 border-t border-neutral-200 dark:border-neutral-700 pt-6">
                  <Button
                    color="amarillo"
                    content={
                      <span className="flex items-center">
                        <FontAwesomeIcon icon={faPlus} className="mr-2" />
                        Agregar otro domicilio
                      </span>
                    }
                    callback={() => navigate('/NuevoDomicilio')}
                    type="button"
                  />
                  <Button
                    color="verde"
                    content="Continuar al pago"
                    callback={handleContinuarPago}
                    type="button"
                    textSize="text-lg"
                  />
                </div>
              </>
            )}
          </div>
        </div>
        
        <div className="mt-6 text-center">
          <button
            onClick={() => navigate('/carrito')}
            className="text-amber-600 dark:text-amber-400 font-medium hover:underline"
          >
            Volver al carrito
          </button>
        </div>
      </div>
    </div>
  );
};

export default SeleccionDomicilioView;
