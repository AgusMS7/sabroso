import {
  faCreditCard,
  faFaceSadCry,
  faListCheck,
  faMapMarkerAlt,
  faMinus,
  faMotorcycle,
  faPlus,
  faShoppingCart,
  faTrashCan,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useEffect, useState, useRef } from 'react';
import { Button } from '../../components/Botones/Button';
import { handleChange } from '../../Utils/FormUtils';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Domicilio } from '../../Interfaces/ClientSide/Domicilio';
import { useAuth0 } from '@auth0/auth0-react';
import { getDomicilios } from '../../API/Requests/DomicilioRequests/DomicilioRequests';
import { DomicilioSimpleForm } from '../../components/Formularios/DomicilioSimpleForm';
import { useNavigate } from 'react-router-dom';
import {
  calcularCostoEstimado,
  calcularSubtotal,
  calcularTiempoEspera,
} from '../../Utils/CalculosUtils';
import { useCart } from '../../context/CarritoProvider';
import axios, { AxiosError } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { Wallet } from '@mercadopago/sdk-react';
import CartConstants from '../../Utils/Constants/CartConstants';
import { base_pedido } from '../../Interfaces/ABM/InterfaceDelivery';
import { getProductosDelCarrito } from '../../API/Requests/PedidoRequests/CarritoRequest';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { Pedido } from '../../Interfaces/ClientSide/Pedido';
import { useTheme } from '../../context/ThemeProvider';
import { faFaceSmileWink } from '@fortawesome/free-regular-svg-icons';
import { Banner } from '../../components/Banner/Banner';

// Extender la interfaz ArticuloManufacturado para incluir idArticuloManufacturado
interface CartArticuloManufacturado extends ArticuloManufacturado {
  idArticuloManufacturado?: number | string;
}

export const CarritoView = () => {
  const navigate = useNavigate();
  const { cart, removeFromCart, addToCart, reduceAmountFromCart } = useCart();
  const { user, isAuthenticated, loginWithRedirect } = useAuth0();
  const { isDarkMode } = useTheme();
  const { getAccessTokenSilently } = useAuth0();
  const [domicilios, setDomicilios] = useState<Domicilio[]>([]);
  const [informacionPedido, setInformacionPedido] = useState<Pedido>(base_pedido);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cartItems, setCartItems] = useState<CartArticuloManufacturado[]>([]);

  const savePedidoData = () => {
    informacionPedido.auth0Id = user?.sub;
    if (informacionPedido.tipoEnvio === CartConstants.RETIRO_EN_LOCAL) {
      informacionPedido.idDomicilioEntrega = null;
    }
    informacionPedido.productos = cart;
    informacionPedido.total = calcularCostoEstimado(cart);
    informacionPedido.tiempoEstimadoFinalizacion = calcularTiempoEspera(cartItems);
    informacionPedido.medioDePago = CartConstants.EFECTIVO;
    localStorage.setItem('informacionPedido', JSON.stringify(informacionPedido));
  };
  const getDomiciliosUsuario = async () => {
    try {
      if (!user?.sub) {
        console.error('No hay usuario autenticado');
        return;
      }

      console.log('Obteniendo domicilios para el usuario:', user.sub);
      const accessToken = await getAccessTokenSilently();
      
      // Configurar el token de autenticación en el header
      const response = await axios.get(
        `${backend_url}/domicilios/cliente/auth?auth0Id=${user.sub}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      
      console.log('Respuesta de domicilios:', response.data);
      
      if (response.data && Array.isArray(response.data)) {
        setDomicilios(response.data);
        
        // Si hay domicilios disponibles, seleccionar el primero por defecto
        if (response.data.length > 0) {
          setInformacionPedido(prev => ({
            ...prev,
            idDomicilioEntrega: response.data[0].id
          }));
        } else {
          // Si no hay domicilios, asegurar que el valor sea null
          setInformacionPedido(prev => ({
            ...prev,
            idDomicilioEntrega: null
          }));
        }
      } else {
        setDomicilios([]);
        setInformacionPedido(prev => ({
          ...prev,
          idDomicilioEntrega: null
        }));
      }
    } catch (err) {
      console.error('Error al obtener domicilios:', err);
      const error = err as AxiosError;
      
      // Mostrar información más detallada del error
      if (error.response) {
        console.error('Respuesta del servidor:', error.response.data);
        console.error('Estado:', error.response.status);
        console.error('Headers:', error.response.headers);
        
        // Mostrar mensaje de error más específico
        const errorMessage = typeof error.response.data === 'string' 
          ? error.response.data
          : error.response.data?.message || 'Error al cargar los domicilios';
        
        notify(`Error ${error.response.status}: ${errorMessage}`, 'error');
      } else if (error.request) {
        console.error('No se recibió respuesta:', error.request);
        notify('Error de conexión: No se recibió respuesta del servidor', 'error');
      } else {
        console.error('Error en la configuración de la solicitud:', error.message);
        notify(`Error: ${error.message}`, 'error');
      }
      
      setDomicilios([]);
    }
  };

  const obtenerProductosDelCarrito = async () => {
    try {
      // Limpiar cartItems primero para evitar datos antiguos
      setCartItems([]);
      
      if (cart.length > 0) {
        console.log('Carrito completo:', cart);
        
        // Primero intentamos usar los productos que ya tienen toda la información
        const productosConInfo = cart.filter(item => item.producto && item.producto.denominacion);
        
        if (productosConInfo.length === cart.length) {
          // Si todos los productos ya tienen información completa, los usamos directamente
          console.log('Usando productos con información completa del carrito');
          const productos = productosConInfo.map(item => {
            // Corregir la URL de la imagen si es problemática
            const urlImagenCorregida = 
              item.producto?.urlImagen && 
              typeof item.producto.urlImagen === 'string' && 
              item.producto.urlImagen.includes('placeholder.com')
                ? '/placeholder-food.jpg'
                : item.producto?.urlImagen;
            
            return {
              ...(item.producto as ArticuloManufacturado),
              id: item.idArticuloManufacturado, // Asignar el id para que coincida con el del carrito
              cantidad: item.cantidad,
              idArticuloManufacturado: item.idArticuloManufacturado,
              urlImagen: urlImagenCorregida
            };
          });
          setCartItems(productos as CartArticuloManufacturado[]);
          return;
        }
        
        // Si no todos tienen información, obtenemos lo que falta
        try {
          console.log('Obteniendo detalles de productos faltantes en carrito');
          
          const productosPromises = cart.map(async (item) => {
            // Si ya tenemos el producto completo, lo usamos
            if (item.producto && item.producto.denominacion) {
              console.log(`Usando producto existente: ${item.producto.denominacion}`);
              
              // Corregir la URL de la imagen si es problemática
              const urlImagenCorregida = 
                item.producto.urlImagen && 
                typeof item.producto.urlImagen === 'string' && 
                item.producto.urlImagen.includes('placeholder.com')
                  ? '/placeholder-food.jpg'
                  : item.producto.urlImagen;
              
              return {
                ...item.producto,
                id: item.idArticuloManufacturado, // Asignar el id para que coincida con el del carrito
                cantidad: item.cantidad,
                idArticuloManufacturado: item.idArticuloManufacturado,
                urlImagen: urlImagenCorregida
              };
            }
            
            // Si no, lo buscamos por ID
            if (!item.idArticuloManufacturado) {
              console.error('ID de artículo manufacturado no válido:', item);
              return null;
            }
            
            try {
              const response = await axios.get(
                `${backend_url}/articulos-manufacturados/${item.idArticuloManufacturado}`
              );
              
              console.log(`Producto ${item.idArticuloManufacturado} obtenido de API:`, response.data);
              
              // Combinar datos del producto con la cantidad en el carrito
              return {
                ...response.data,
                id: item.idArticuloManufacturado, // Asignar el id para que coincida con el del carrito
                cantidad: item.cantidad,
                idArticuloManufacturado: item.idArticuloManufacturado,
                // Corregir la URL de la imagen si es problemática
                urlImagen: response.data.urlImagen && typeof response.data.urlImagen === 'string' && response.data.urlImagen.includes('placeholder.com') 
                  ? '/placeholder-food.jpg' 
                  : response.data.urlImagen
              };
            } catch (err) {
              console.error(`Error al obtener producto ${item.idArticuloManufacturado}:`, err);
              return null;
            }
          });
          
          const productosCompletos = (await Promise.all(productosPromises)).filter(p => p !== null);
          console.log('Productos completos obtenidos:', productosCompletos);
          
          if (productosCompletos.length === 0) {
            console.warn('No se pudieron obtener datos de ningún producto');
          }
          
          setCartItems(productosCompletos);
        } catch (error) {
          console.error('Error al obtener detalles de productos:', error);
          notify('Error al cargar detalles de productos', 'error');
        }
      }
    } catch (error) {
      console.error('Error en obtenerProductosDelCarrito:', error);
    }
  };

  const validateStock = async () => {
    if (user?.sub !== undefined) {
      const cancelTokenSource = axios.CancelToken.source();
      if (cart.length > 0) {
        const requestUrl = `${backend_url}/pedidos/validar-stock`;
        
        try {
          // Establecer validated a false al inicio de la validación
          setInformacionPedido((prevInformacionPedido) => ({
            ...prevInformacionPedido,
            validated: false,
          }));
          
          const accessToken = await getAccessTokenSilently();
          const response = await axios.put(requestUrl, cart, {
            cancelToken: cancelTokenSource.token,
            headers: { Authorization: 'Bearer ' + accessToken },
          });
          
          if (response.data) {
            setInformacionPedido((prevInformacionPedido) => ({
              ...prevInformacionPedido,
              validated: true,
            }));
            notify('Stock suficiente para el pedido', 'success');
          } else {
            // Si response.data es falso, el stock no es suficiente
            setInformacionPedido((prevInformacionPedido) => ({
              ...prevInformacionPedido,
              validated: false,
            }));
            notify('No hay stock suficiente para el pedido', 'error');
          }
        } catch (err) {
          console.error('Error en la validación de stock:', err);
          
          // Asegurar que validated sea false en caso de error
          setInformacionPedido((prevInformacionPedido) => ({
            ...prevInformacionPedido,
            validated: false,
          }));
          
          if (axios.isCancel(err)) {
            console.log('Request canceled:', err.message);
          } else {
            notify('Error al validar el stock disponible', 'error');
          }
        }
      }
    }
  };

  const sendUserData = async () => {
    if (user) {
      await getAccessTokenSilently()
        .then(async (accessToken) => {
          await axios.post(
            `${backend_url}/usuarios/post_register_save`,
            {
              auth0Id: user?.sub,
              username: user.name,
              email: user.email,
            },
            { headers: { Authorization: 'Bearer ' + accessToken } }
          );
        })
        .catch((err) => {
          console.error(err);
        });
    }
  };
  const generateLifecycle = () => {
    obtenerProductosDelCarrito();
    
    if (isAuthenticated) {
      savePedidoData();
      getDomiciliosUsuario();
      validateStock();
      sendUserData();
    }
  };
  useEffect(() => {
    console.log('CarritoView: useEffect ejecutándose, cart length:', cart.length);
    generateLifecycle();
    return () => {
      console.log('CarritoView: useEffect cleanup');
    };
  }, [cart.length, user]);

  // Efecto adicional para actualizar cartItems cuando cambie el carrito
  useEffect(() => {
    if (cart.length > 0) {
      console.log('Actualizando cartItems desde el carrito actualizado');
      obtenerProductosDelCarrito();
    }
  }, [cart]);

  useEffect(() => {
    console.log('CarritoView: cartItems actualizados:', cartItems);
  }, [cartItems]);

  return cart.length !== 0 ? (
    <>
      <section className="body-font bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-100">
        <ToastAlert />
        
        {cartItems.length === 0 && cart.length > 0 && (
          <div className="container mx-auto p-4">
            <div className="rounded bg-amber-100 p-4 text-amber-800">
              <p className="font-bold">Cargando productos...</p>
              <p>Espera un momento mientras se obtienen los detalles de tus productos.</p>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isAuthenticated) {
              savePedidoData();
            } else {
              loginWithRedirect({
                appState: {
                  returnTo: `/Carrito`,
                },
                authorizationParams: {
                  screen_hint: 'signup',
                },
              });
              notify('Por favor inicia sesión para finalizar tu pedido', 'info');
            }
          }}
          className="container mx-auto flex flex-wrap px-5 py-10"
          onChange={() => {
            if (isAuthenticated) {
              savePedidoData();
            }
          }}
        >
          <div className="flex w-full flex-col flex-wrap">
            <div className=" md:py-6 md:pr-10">
              <div className="relative flex w-full pb-12 ">
                <div className="absolute inset-0 flex h-full w-10 items-center justify-center">
                  <div className="pointer-events-none h-full w-1 bg-neutral-200" />
                </div>
                <div className="relative z-10 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
                  <FontAwesomeIcon icon={faShoppingCart} />
                </div>
                <div className="flex-grow pl-4 xl:grid xl:grid-cols-6">
                  <div className="flex flex-col xl:col-span-4">
                    <h2 className="title-font md:texl-2xl mb-1 text-xl font-bold tracking-wider text-neutral-900 dark:text-neutral-100 lg:text-3xl ">
                      Tus productos
                    </h2>
                    {cartItems.map((item, index) => (
                      <div
                        className="mb-1 flex flex-col border-b-2 border-neutral-200 py-2 pr-3 dark:border-neutral-500 md:flex-row md:gap-4"
                        key={`cart-item-${item.id}-${index}`}
                      >
                        <img
                          alt={item.denominacion ? item.denominacion.toString() : 'Producto'}
                          className="mx-auto mb-4 h-48 w-full flex-shrink-0 rounded-lg object-cover object-center sm:mb-0 sm:h-60 md:w-72"
                          src={item.urlImagen || '/placeholder-food.jpg'}
                          onError={(e) => {
                            e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2NjYyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE4IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBhbGlnbm1lbnQtYmFzZWxpbmU9Im1pZGRsZSIgZmlsbD0iIzMzMyI+SW1hZ2VuIG5vIGRpc3BvbmlibGU8L3RleHQ+PC9zdmc+';
                          }}
                        />
                        <div className="flex-grow sm:pl-8">
                          <div className="flex h-full flex-col">
                            <div>
                              <h2 className="title-font md:texl-2xl text-xl font-medium text-neutral-900 dark:text-neutral-300">
                                {item.denominacion || 'Producto sin nombre'}
                              </h2>
                              <h3 className="mb-3 text-lg text-amber-500 dark:text-neutral-300 md:text-xl">
                                buen sabor
                              </h3>
                              <p className="mb-4 text-sm font-light text-neutral-500 dark:text-neutral-300">
                                "{item.descripcion || 'Sin descripción'}"
                              </p>
                            </div>
                            <div className="mt-auto">
                              <div className="flex items-center justify-center gap-5 pb-5 sm:justify-start">
                                <Button
                                  content={<FontAwesomeIcon icon={faMinus} size="sm" />}
                                  type="button"
                                  color="negro"
                                  callback={() => {
                                    console.log('Intentando reducir cantidad. Item:', item);
                                    console.log('Carrito actual:', cart);
                                    
                                    // Buscar el item usando idArticuloManufacturado si está disponible
                                    const idToFind = item.idArticuloManufacturado || item.id;
                                    
                                    if (!idToFind) {
                                      console.error('No hay ID válido para buscar en el carrito');
                                      return;
                                    }
                                    
                                    console.log('Buscando producto con ID:', idToFind);
                                    
                                    // Buscar en el carrito usando el idArticuloManufacturado
                                    const cartItem = cart.find(c => 
                                      String(c.idArticuloManufacturado) === String(idToFind)
                                    );
                                    
                                    if (cartItem) {
                                      console.log('Producto encontrado en carrito:', cartItem);
                                      reduceAmountFromCart(cartItem);
                                      validateStock();
                                    } else {
                                      console.error('No se encontró el item en el carrito para reducir cantidad. ID buscado:', idToFind);
                                      // Si no se encuentra, intentamos reducir usando un objeto con el ID correcto
                                      reduceAmountFromCart({
                                        idArticuloManufacturado: idToFind,
                                        cantidad: 1
                                      });
                                      validateStock();
                                    }
                                  }}
                                  textSize="text-sm md:text-lg"
                                />
                                <h5 className="whitespace-nowrap text-base font-bold dark:text-neutral-300 md:text-lg lg:text-2xl">
                                  Cantidad: {item.cantidad || 1}
                                </h5>
                                <Button
                                  content={<FontAwesomeIcon icon={faPlus} size="sm" />}
                                  type="button"
                                  color="negro"
                                  callback={() => {
                                    console.log('Intentando aumentar cantidad. Item:', item);
                                    console.log('Carrito actual:', cart);
                                    
                                    // Buscar el item usando idArticuloManufacturado si está disponible
                                    const idToFind = item.idArticuloManufacturado || item.id;
                                    
                                    if (!idToFind) {
                                      console.error('No hay ID válido para buscar en el carrito');
                                      return;
                                    }
                                    
                                    console.log('Buscando producto con ID:', idToFind);
                                    
                                    // Buscar en el carrito usando el idArticuloManufacturado
                                    const cartItem = cart.find(c => 
                                      String(c.idArticuloManufacturado) === String(idToFind)
                                    );
                                    
                                    if (cartItem) {
                                      console.log('Producto encontrado en carrito:', cartItem);
                                      // Usar el mismo objeto del carrito para mantener consistencia
                                      addToCart(cartItem);
                                      validateStock();
                                    } else {
                                      console.error('No se encontró el item en el carrito para aumentar cantidad. ID buscado:', idToFind);
                                      // Si no existe en el carrito, lo añadimos con el ID correcto
                                      addToCart({
                                        idArticuloManufacturado: idToFind,
                                        cantidad: 1,
                                        producto: item
                                      });
                                      validateStock();
                                    }
                                  }}
                                  textSize="text-sm md:text-lg"
                                />
                              </div>
                              <h5 className="mb-4 whitespace-nowrap text-center text-lg font-bold dark:text-neutral-300 sm:text-start lg:text-2xl">
                                Precio unitario:{' '}
                                <span className="text-green-500">${item.precioVenta || 0}</span>
                              </h5>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-center p-4 md:flex-col md:items-stretch">
                          <Button
                            content={<FontAwesomeIcon icon={faTrashCan} size="lg" />}
                            type="button"
                            color="rojo"
                            callback={() => {
                              console.log('Intentando eliminar producto. Item:', item);
                              console.log('Carrito actual:', cart);
                              
                              // Buscar el item usando idArticuloManufacturado si está disponible
                              const idToFind = item.idArticuloManufacturado || item.id;
                              
                              if (!idToFind) {
                                console.error('No hay ID válido para buscar en el carrito');
                                return;
                              }
                              
                              console.log('Buscando producto con ID:', idToFind);
                              
                              // Buscar en el carrito usando el idArticuloManufacturado
                              const cartItem = cart.find(c => 
                                String(c.idArticuloManufacturado) === String(idToFind)
                              );
                              
                              if (cartItem) {
                                console.log('Producto encontrado en carrito para eliminar:', cartItem);
                                removeFromCart(cartItem);
                                validateStock();
                              } else {
                                console.error('No se encontró el item en el carrito para eliminar. ID buscado:', idToFind);
                                // Si no se encuentra, intentamos eliminar usando un objeto con el ID correcto
                                removeFromCart({
                                  idArticuloManufacturado: idToFind,
                                  cantidad: 1
                                });
                                validateStock();
                              }
                            }}
                            fullsize={true}
                            fullheight={true}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="col-span-2 hidden h-auto max-h-28  bg-neutral-100  px-5 py-5 text-neutral-500 dark:bg-neutral-800 xl:block ">
                    <div className="flex w-full flex-col items-center justify-center">
                      {isDarkMode ? (
                        <img src={'/logoWhite.png'} alt="logo" />
                      ) : (
                        <img src={'/logoBlack.png'} alt="logo" />
                      )}
                    </div>

                    <h2 className="text-center text-4xl text-neutral-900 dark:text-neutral-300">
                      ¡Gracias por elegirnos!
                    </h2>
                  </div>
                </div>
              </div>
              <div className="relative flex w-full pb-12">
                <div className="absolute inset-0 flex h-full w-10 items-center justify-center">
                  <div className="pointer-events-none h-full w-1 bg-neutral-200" />
                </div>
                <div className="relative z-10 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
                  <FontAwesomeIcon icon={faCreditCard} />
                </div>
                <div className="flex-grow pl-4">
                  <h2 className="title-font md:texl-2xl mb-1 text-xl font-bold tracking-wider text-neutral-900 dark:text-neutral-100 lg:text-3xl">
                    Medio de pago
                  </h2>
                  <div className=" flex flex-col gap-3 py-5">
                    <label className="flex items-center gap-3 text-lg dark:text-neutral-300 md:text-xl  lg:text-2xl">
                      <input
                        type="radio"
                        value={CartConstants.EFECTIVO}
                        name="medioDePago"
                        required
                        checked={true}
                        onChange={(e) =>
                          setInformacionPedido((prevInfo) => ({
                            ...prevInfo,
                            medioDePago: CartConstants.EFECTIVO,
                          }))
                        }
                        className="h-4 w-4 border-neutral-300 bg-neutral-100 text-amber-400 focus:rounded-full focus:ring-2 focus:ring-amber-500 dark:border-neutral-600 dark:bg-neutral-700 dark:ring-offset-neutral-800 dark:focus:ring-amber-400"
                      />
                      <p>Efectivo</p>
                    </label>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative flex w-full pb-12">
              <div className="absolute inset-0 flex h-full w-10 items-center justify-center">
                <div className="pointer-events-none h-full w-1 bg-neutral-200" />
              </div>
              <div className="relative z-10 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
                <FontAwesomeIcon icon={faMotorcycle} />
              </div>
              <div className="flex-grow pl-4">
                <h2 className="title-font md:texl-2xl mb-1 text-xl font-bold tracking-wider text-neutral-900 dark:text-neutral-100 lg:text-3xl">
                  ¿Lo retirás o te lo enviamos? <FontAwesomeIcon icon={faFaceSmileWink} />
                </h2>
                <div className=" flex flex-col gap-3 py-4">
                  <label className="flex items-center gap-3 text-lg dark:text-neutral-300 md:text-xl  lg:text-2xl">
                    <input
                      type="radio"
                      value={CartConstants.RETIRO_EN_LOCAL}
                      name="tipoEnvio"
                      defaultChecked
                      required
                      onChange={(e) => handleChange(e, informacionPedido, setInformacionPedido)}
                      className="h-4 w-4 border-neutral-300 bg-neutral-100 text-amber-400 focus:rounded-full focus:ring-2 focus:ring-amber-500 dark:border-neutral-600 dark:bg-neutral-700 dark:ring-offset-neutral-800 dark:focus:ring-amber-400"
                    />
                    <p>Retiro</p>
                  </label>

                  <label className="flex items-center gap-3 text-lg dark:text-neutral-300 md:text-xl  lg:text-2xl">
                    <input
                      type="radio"
                      value={CartConstants.DELIVERY}
                      name="tipoEnvio"
                      required
                      className="h-4 w-4 border-neutral-300 bg-neutral-100 text-amber-400 focus:rounded-full focus:ring-2 focus:ring-amber-500 dark:border-neutral-600 dark:bg-neutral-700 dark:ring-offset-neutral-800 dark:focus:ring-amber-400"
                      onChange={(e) => handleChange(e, informacionPedido, setInformacionPedido)}
                    />
                    <p>Delivery</p>
                  </label>
                </div>
                {informacionPedido.tipoEnvio === CartConstants.DELIVERY && (
                  <div className="flex flex-col gap-3 pt-5">
                    {domicilios.length === 0 ? (
                        <>
                          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 dark:bg-amber-900/20 dark:border-amber-500">
                            <p className="text-amber-800 dark:text-amber-300">
                              <strong>¡Importante!</strong> Aún no tienes domicilios registrados. Por favor, agrega un domicilio para continuar.
                            </p>
                          </div>
                          <div className="mt-4">
                            <DomicilioSimpleForm
                              onSuccess={(nuevoDomicilio) => {
                                // Agregar el nuevo domicilio a la lista y seleccionarlo
                                setDomicilios([...domicilios, nuevoDomicilio]);
                                // Actualizar el domicilio seleccionado en el pedido
                                setInformacionPedido(prev => ({
                                  ...prev,
                                  idDomicilioEntrega: nuevoDomicilio.id
                                }));
                                // Mostrar notificación
                                notify('Domicilio agregado correctamente', 'success');
                              }}
                            />
                          </div>
                        </>
                      ) : (
                        <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-lg p-5">
                          <h3 className="text-lg font-bold mb-4 dark:text-white">Selecciona un domicilio de entrega</h3>
                          <div className="space-y-4">
                            {domicilios.map((domicilio) => (
                              <label
                                key={domicilio.id}
                                className={`block relative border-2 rounded-lg p-3 cursor-pointer transition-all ${
                                  informacionPedido.idDomicilioEntrega === domicilio.id
                                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                                    : 'border-neutral-200 dark:border-neutral-700 hover:border-amber-300 dark:hover:border-amber-700'
                                }`}
                              >
                                <div className="flex items-start">
                                  <input
                                    type="radio"
                                    name="domicilioSeleccionado"
                                    value={domicilio.id?.toString()}
                                    checked={informacionPedido.idDomicilioEntrega === domicilio.id}
                                    onChange={() => {
                                      setInformacionPedido(prev => ({
                                        ...prev,
                                        idDomicilioEntrega: domicilio.id
                                      }));
                                    }}
                                    className="mr-3 mt-1 h-4 w-4 text-amber-500"
                                  />
                                  <div>
                                    <p className="font-medium dark:text-white">
                                      {domicilio.calle} {domicilio.numero}
                                      {domicilio.pisoDpto && `, Piso ${domicilio.pisoDpto}`}
                                      {domicilio.numeroDpto && `, Dpto ${domicilio.numeroDpto}`}
                                    </p>
                                    <p className="text-sm text-neutral-600 dark:text-neutral-400">
                                      {domicilio.localidad} ({domicilio.codigoPostal})
                                    </p>
                                  </div>
                                </div>
                              </label>
                            ))}
                          </div>
                          
                          <div className="mt-4 flex justify-between">
                            <button
                              type="button"
                              onClick={() => setMostrarFormulario(!mostrarFormulario)}
                              className="flex items-center text-amber-500 hover:text-amber-700 font-medium"
                            >
                              <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2" />
                              {mostrarFormulario ? 'Cancelar' : 'Agregar nuevo domicilio'}
                            </button>
                          </div>
                          
                          {mostrarFormulario && (
                            <div className="mt-4">
                              <DomicilioSimpleForm
                                onSuccess={(nuevoDomicilio) => {
                                  // Agregar el nuevo domicilio a la lista y seleccionarlo
                                  setDomicilios([...domicilios, nuevoDomicilio]);
                                  // Actualizar el domicilio seleccionado en el pedido
                                  setInformacionPedido(prev => ({
                                    ...prev,
                                    idDomicilioEntrega: nuevoDomicilio.id
                                  }));
                                  // Ocultar el formulario
                                  setMostrarFormulario(false);
                                  // Mostrar notificación
                                  notify('Domicilio agregado correctamente', 'success');
                                }}
                                onCancel={() => {
                                  // Ocultar el formulario
                                  setMostrarFormulario(false);
                                }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>
            <div className="relative flex w-full pb-12">
              <div className="absolute inset-0 flex h-full w-10 items-center justify-center">
                <div className="pointer-events-none h-full w-1 bg-neutral-200" />
              </div>
              <div className="relative z-10 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
                <FontAwesomeIcon icon={faListCheck} />
              </div>
              <div className="flex-grow pl-4 ">
                <h2 className="title-font md:texl-2xl mb-1 text-xl font-bold tracking-wider text-neutral-900 dark:text-neutral-100 lg:text-3xl ">
                  Resumen
                </h2>
                <div className="w-full ">
                  <h3 className="title-font my-3 text-lg font-medium text-neutral-600 dark:text-neutral-300 md:text-xl lg:text-2xl ">
                    Información del pedido
                  </h3>
                  <div className="flex w-full border-t border-neutral-200 py-2 ">
                    <span className="text-neutral-500 dark:text-neutral-200">
                      Tiempo estimado de entrega
                    </span>
                    <span className="ml-auto text-center text-neutral-900 dark:text-neutral-300">
                      {calcularTiempoEspera(cartItems)} minutos
                    </span>
                  </div>
                  <div className="flex border-t border-neutral-200 py-2">
                    <span className="text-neutral-500 dark:text-neutral-200">Subtotal</span>
                    <span className="ml-auto text-center text-neutral-900 dark:text-neutral-300">
                      ${calcularSubtotal(cartItems, cart)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            {informacionPedido.validated ? (
              <div className="flex w-full flex-col py-2 transition-all duration-300 ease-in-out">
                <Button
                  color="rojo"
                  fullsize={true}
                  type="submit"
                  textSize="text-2xl"
                  content="Confirmar pedido y pagar"
                  callback={() => {
                    // Validar que si es delivery tenga un domicilio seleccionado
                    if (informacionPedido.tipoEnvio === CartConstants.DELIVERY) {
                      if (!informacionPedido.idDomicilioEntrega && domicilios.length > 0) {
                        notify('Por favor, selecciona un domicilio para la entrega', 'warning');
                        return;
                      }
                      
                      if (domicilios.length === 0) {
                        notify('Por favor, agrega un domicilio para continuar', 'warning');
                        // Hacer scroll al formulario de domicilio
                        const formContainer = document.getElementById('form-nuevo-domicilio');
                        if (formContainer) {
                          formContainer.scrollIntoView({ behavior: 'smooth' });
                        }
                        return;
                      }
                    }
                    
                    // Guardar los datos del pedido incluyendo toda la información actualizada
                    savePedidoData();
                    
                    // Ir directo al pago
                    navigate('/PostPayment');
                  }}
                />
              </div>
            ) : (
              <div>
                <Banner
                  color="rose"
                  text="Lo sentimos, pero no tenemos stock suficiente para generar tu pedido. Intenta reducir las cantidades de algunos productos o selecciona otros."
                  icon={<FontAwesomeIcon icon={faFaceSadCry} />}
                />
              </div>
            )}
          </div>
        </form>
      </section>
    </>
  ) : (
    <div className="flex justify-center gap-4 py-5 px-5">
      <ToastAlert />
      <h2 className="flex-auto rounded-md bg-rose-500 p-8 text-center text-4xl text-neutral-100">
        Ups! Aun no has agregado nada
      </h2>
      <Button
        content="Volver al inicio"
        callback={() => navigate('/')}
        textSize="text-2xl xl:text-4xl"
        type="button"
      />
    </div>
  );
};
