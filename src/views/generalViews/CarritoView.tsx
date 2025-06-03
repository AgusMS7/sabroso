import {
  faFaceSadCry,
  faListCheck,
  faMapMarkerAlt,
  faMinus,
  faMotorcycle,
  faPlus,
  faShoppingCart,
  faTrashCan,
  faInfoCircle,
  faUserCircle,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useEffect, useState, useRef } from 'react';
import { Button } from '../../components/Botones/Button';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Domicilio } from '../../Interfaces/ClientSide/Domicilio';
import { useAuth0 } from '@auth0/auth0-react';
import { DomicilioSimpleForm } from '../../components/Formularios/DomicilioSimpleForm';
import { useNavigate } from 'react-router-dom';
import {
  calcularSubtotal,
  calcularTiempoEspera,
} from '../../Utils/CalculosUtils';
import { useCart } from '../../context/CarritoProvider';
import axios from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { Wallet } from '@mercadopago/sdk-react';
import CartConstants from '../../Utils/Constants/CartConstants';
import { base_pedido } from '../../Interfaces/ABM/InterfaceDelivery';
// Importaciones directas para evitar problemas con el archivo index
import { pedidoService as PedidoService } from '../../API/Services/PedidoService';
import { articuloManufacturadoService as ArticuloManufacturadoService } from '../../API/Services/ArticuloManufacturadoService';
import { domicilioService as DomicilioService } from '../../API/Services/DomicilioService';
import { usuarioService as UsuarioService } from '../../API/Services/UsuarioService';
import { AltaPedidoDto } from '../../API/Types/pedido.types';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { Pedido } from '../../Interfaces/ClientSide/Pedido';
import { useTheme } from '../../context/ThemeProvider';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';

// Extender la interfaz ArticuloManufacturado para incluir idArticuloManufacturado
interface CartArticuloManufacturado extends ArticuloManufacturado {
  idArticuloManufacturado?: number | string;
}

export const CarritoView = () => {
  const navigate = useNavigate();
  const { cart, removeFromCart, addToCart, reduceAmountFromCart, resetCart } = useCart();
  const { user, isAuthenticated, loginWithRedirect } = useAuth0();
  const { isDarkMode } = useTheme();
  const [domicilios, setDomicilios] = useState<Domicilio[]>([]);
  const [informacionPedido, setInformacionPedido] = useState<Pedido>(base_pedido);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cartItems, setCartItems] = useState<CartArticuloManufacturado[]>([]);
  const [preferenceId, setPreferenceId] = useState<string | null>(null);
  const [isLoadingMP, setIsLoadingMP] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [stockOk, setStockOk] = useState(true);
  const [productosSinStock, setProductosSinStock] = useState<string[]>([]);
  const initialRender = useRef(true);
  const initialLoadRef = useRef(true);

  const getDomiciliosUsuario = async () => {
    try {
      if (!user?.sub) return;
      
      const domiciliosData = await DomicilioService.getDomiciliosByAuth0Id(user.sub);
      
      if (domiciliosData && Array.isArray(domiciliosData)) {
        setDomicilios(domiciliosData);
        if (domiciliosData.length > 0 && !informacionPedido.idDomicilioEntrega) {
          setInformacionPedido(prev => ({...prev, idDomicilioEntrega: domiciliosData[0].id }));
        }
      } else {
        setDomicilios([]);
        setInformacionPedido(prev => ({...prev, idDomicilioEntrega: null }));
      }
    } catch (err) {
      console.error('Error al obtener domicilios:', err);
      notify('Error al cargar los domicilios', 'error');
      setDomicilios([]);
    }
  };

  const obtenerProductosDelCarrito = async () => {
    if (cart.length === 0) {
      setCartItems([]);
      return;
    }

    // Verificar si los productos en el carrito ya tienen la información completa
    const productosCompletos = cart.every(item => 
      item.producto && 
      item.producto.denominacion && 
      item.producto.precioVenta !== undefined
    );

    if (productosCompletos) {
      // Usar directamente los datos del localStorage ya que están completos
      console.log('Usando datos del carrito de localStorage (productos completos)');
      setCartItems(cart.map(detalleCarrito => ({
        ...(detalleCarrito.producto as ArticuloManufacturado),
        idArticuloManufacturado: String(detalleCarrito.idArticuloManufacturado),
        cantidad: detalleCarrito.cantidad,
        urlImagen: detalleCarrito.producto?.urlImagen?.includes('placeholder.com') 
          ? '/placeholder-food.jpg' 
          : detalleCarrito.producto?.urlImagen
      } as CartArticuloManufacturado)));
      return;
    }

    // Solo intentar obtener del backend si los datos están incompletos Y el usuario está autenticado
    if (!user?.sub) {
      console.warn("Productos incompletos en carrito y usuario no autenticado. No se pueden cargar más detalles.");
      setCartItems([]);
      return;
    }

    try {
      console.log('Intentando obtener productos para user.sub:', user.sub);
      console.log('Carrito actual (localStorage):', JSON.stringify(cart));
      
      // Usar el nuevo servicio para obtener los productos del carrito
      const idsArticulos = cart
        .map(item => item.idArticuloManufacturado)
        .filter(id => id !== null && id !== undefined);

      if (idsArticulos.length === 0) {
        setCartItems([]);
        return;
      }

      console.log('Obteniendo productos por IDs:', idsArticulos);
      const articulosManufacturadoService = ArticuloManufacturadoService.getInstance();
      const productosData = await articulosManufacturadoService.getArticulosCarrito(idsArticulos);
      
      console.log('Productos obtenidos del servicio:', JSON.stringify(productosData));

      const itemsConCantidad = productosData.map(productoApi => {
        const itemEnCarrito = cart.find(c => String(c.idArticuloManufacturado) === String(productoApi.id));
        return {
          ...productoApi,
          idArticuloManufacturado: String(productoApi.id),
          cantidad: itemEnCarrito ? itemEnCarrito.cantidad : 0,
          urlImagen: productoApi.urlImagen && typeof productoApi.urlImagen === 'string' && productoApi.urlImagen.includes('placeholder.com') 
            ? '/placeholder-food.jpg' 
            : productoApi.urlImagen
        };
      });
      console.log('Items con cantidad (antes de filtrar):', JSON.stringify(itemsConCantidad));
      
      const itemsFiltrados = itemsConCantidad.filter(item => item.cantidad > 0);
      console.log('Items finales para setCartItems (después de filtrar):', JSON.stringify(itemsFiltrados));
      setCartItems(itemsFiltrados as CartArticuloManufacturado[]);
    } catch (error) {
      console.error('Error al obtener productos del carrito:', error);
      notify('Error al cargar los productos del carrito', 'error');
      setCartItems([]);
    }
  };
  
  const validateStock = async () => {
    if (cart.length === 0) {
      setStockOk(true);
      setProductosSinStock([]);
      return true;
    }
    try {
      const ids = cart
        .filter(item => item.idArticuloManufacturado != null)
        .map((item) => String(item.idArticuloManufacturado));
      
      if (ids.length === 0 && cart.length > 0) {
        console.error("validateStock: Items en carrito sin idArticuloManufacturado.");
        notify("Error interno: Productos en carrito con información inválida.", "error");
        setStockOk(false);
        return false;
      }
      if (ids.length === 0 && cart.length === 0) {
        setStockOk(true);
        return true;
      }

      const articulosManufacturadoService = ArticuloManufacturadoService.getInstance();
      const stockData = await articulosManufacturadoService.verificarStock(ids);
      
      const problematicos: string[] = [];
      let allInStock = true;
      for (const item of cart) {
        if (item.idArticuloManufacturado == null) continue;
        const idStr = String(item.idArticuloManufacturado);

        if (stockData[idStr] === false) {
          allInStock = false;
          const producto = cartItems.find(p => String(p.idArticuloManufacturado) === idStr);
          if (producto) problematicos.push(producto.denominacion || 'Producto sin nombre especificado');
          else problematicos.push(`ID ${idStr}`); // Fallback si no se encuentra en cartItems
        }
      }
      setStockOk(allInStock);
      setProductosSinStock(problematicos);
      if (!allInStock) {
        notify(`Productos sin stock: ${problematicos.join(', ')}`, 'warning');
      }
      return allInStock;
    } catch (error) {
      console.error("Error al validar stock:", error);
      notify("Error al verificar el stock.", "error");
      setStockOk(false);
      return false;
    }
  };

  const sendUserData = async () => {
    if (isAuthenticated && user?.sub && user?.email) {
      try {
        await UsuarioService.createUsuario({
          auth0Id: user.sub,
          username: user.name || user.nickname || user.email,
          email: user.email,
          role: 'cliente',
        });
      } catch (error) {
        console.error('Error al enviar datos de usuario:', error);
        // UsuarioService ya maneja notificaciones de error, solo logear si es error 400 (usuario ya existe)
        if (error instanceof Error && error.message.includes('400')) {
          console.warn('Usuario posiblemente ya existe');
        }
      }
    }
  };

  useEffect(() => {
    if (isAuthenticated && user?.sub) {
      sendUserData();
      getDomiciliosUsuario();
    }
  }, [isAuthenticated, user?.sub]);

  useEffect(() => {
    if (user?.sub) {
      obtenerProductosDelCarrito();
    } else if (cart.length === 0) {
      setCartItems([]);
    } else if (!user?.sub && cart.length > 0) {
      obtenerProductosDelCarrito();
    }
  }, [cart, user?.sub]);
  
  useEffect(() => {
    if (initialLoadRef.current) {
      const pedidoGuardado = localStorage.getItem('informacionPedido');
      if (pedidoGuardado) {
        try {
          const pedidoParseado = JSON.parse(pedidoGuardado);
          setInformacionPedido(prev => ({ ...base_pedido, ...prev, ...pedidoParseado, auth0Id: user?.sub || pedidoParseado.auth0Id }));
        } catch (e) { console.error("Error al parsear pedido de localStorage", e); }
      }
      initialLoadRef.current = false;
    }
  }, [user?.sub]);

  useEffect(() => {
    if (initialRender.current) {
      initialRender.current = false;
      return;
    }

    const pedidoParaGuardar: Pedido = {
      ...informacionPedido,
      auth0Id: informacionPedido.auth0Id || user?.sub,
      productos: cart.map(detalle => ({ 
        idArticuloManufacturado: String(detalle.idArticuloManufacturado),
        cantidad: detalle.cantidad
      })),
      total: calcularSubtotal(cartItems, cart), 
      tiempoEstimadoFinalizacion: calcularTiempoEspera(cartItems),
    };
    localStorage.setItem('informacionPedido', JSON.stringify(pedidoParaGuardar));

  }, [informacionPedido, cart, cartItems, user?.sub]);

  const handleRemoveFromCart = (id: number | string) => {
    removeFromCart({ idArticuloManufacturado: String(id), cantidad: 0 });
  };
  
  const handleReduceAmountFromCart = (id: number | string) => {
    reduceAmountFromCart({ idArticuloManufacturado: String(id), cantidad: 1 });
  };

  const handleAddToCart = (item: CartArticuloManufacturado) => {
    if (!item.idArticuloManufacturado) {
      notify("Error: ID de producto no encontrado.", "error");
      return;
    }
    addToCart({
      idArticuloManufacturado: String(item.idArticuloManufacturado),
      cantidad: 1,
      producto: item 
    });
  };

  const handleCrearPedido = async () => {
    if (!isAuthenticated || !user?.sub) {
      notify('Debes iniciar sesión para realizar un pedido.', 'info');
      loginWithRedirect({
        appState: { returnTo: window.location.pathname },
      });
      return;
    }
    if (cart.length === 0) {
      notify('Tu carrito está vacío.', 'warning');
      return;
    }

    // const stockValido = await validateStock(); // Comentamos la validación de stock
    // if (!stockValido) {
    //   notify(
    //     `Los siguientes productos no tienen stock suficiente: ${productosSinStock.join(
    //       ', '
    //     )}. Por favor, ajusta tu pedido.`,
    //     'error',
    //     8000
    //   );
    //   return;
    // }

    if (informacionPedido.tipoEnvio === CartConstants.DELIVERY && !informacionPedido.idDomicilioEntrega) {
      notify('Por favor, selecciona un domicilio de entrega.', 'warning');
      setMostrarFormulario(true); // O la lógica que tengas para mostrar el selector de domicilio
      return;
    }

    setIsSubmittingOrder(true);

    const pedidoDto: AltaPedidoDto = {
      clienteData: {
        nombre: user.given_name || user.name || 'Cliente',
        apellido: user.family_name || '',
        telefono: '', // Podrías pedirlo en el formulario
        email: user.email,
        auth0Id: user.sub,
      },
      domicilioData: informacionPedido.tipoEnvio === CartConstants.DELIVERY && informacionPedido.idDomicilioEntrega
        ? {
            // Necesitarías obtener los datos del domicilio seleccionado
            calle: '',
            numero: 0,
            codigoPostal: '',
            localidad: '',
          }
        : {
            calle: 'Retiro en local',
            numero: 0,
            codigoPostal: '',
            localidad: '',
          },
      pedidoData: {
        tipoEnvio: informacionPedido.tipoEnvio === CartConstants.DELIVERY ? 'DELIVERY' : 'RETIRO_EN_LOCAL',
        formaPago: 'EFECTIVO',
        detalles: cart.map(item => ({
          cantidad: item.cantidad,
          articuloManufacturadoId: String(item.idArticuloManufacturado),
          subTotal: (item.producto?.precioVenta || 0) * item.cantidad,
        })),
      },
    };

    console.log('Enviando Pedido DTO al backend:', pedidoDto); // <--- NUEVO CONSOLE.LOG

    try {
      const nuevoPedidoResponse = await PedidoService.createPedidoCompleto(pedidoDto); 
      notify('Pedido creado exitosamente!', 'success');
      resetCart(); // Limpiar carrito
      // Guardar el ID del pedido o la información necesaria para la siguiente vista
      if (nuevoPedidoResponse && nuevoPedidoResponse.id) { 
            localStorage.setItem('ultimoPedidoId', nuevoPedidoResponse.id);
        }
      navigate('/TuPedido'); // O a donde quieras redirigir después de un pedido exitoso
    } catch (error) {
      console.error('Error al crear el pedido:', error);
      notify('Hubo un error al procesar tu pedido. Por favor, inténtalo de nuevo.', 'error');
    }

    setIsSubmittingOrder(false);
  };

  const handleMercadoPago = async () => {
    if (!isAuthenticated) {
      loginWithRedirect({ appState: { returnTo: '/Carrito' } });
      return;
    }
    if (cart.length === 0) {
      notify('Tu carrito está vacío', 'error');
      return;
    }
    const stockValido = await validateStock();
    if (!stockValido) return;

    if (informacionPedido.tipoEnvio === CartConstants.DELIVERY && !informacionPedido.idDomicilioEntrega) {
      notify('Selecciona o agrega un domicilio para el envío', 'warning');
      return;
    }
    setIsLoadingMP(true);
    try {
      const pedidoDtoParaMP = {
        auth0Id: user?.sub,
        idDomicilioEntrega: informacionPedido.tipoEnvio === CartConstants.DELIVERY ? informacionPedido.idDomicilioEntrega : null,
        tipoEnvio: informacionPedido.tipoEnvio,
        formaPago: CartConstants.MERCADO_PAGO,
        medioDePago: CartConstants.MERCADO_PAGO,
        productos: cart.map(item => ({
          idArticuloManufacturado: String(item.idArticuloManufacturado),
          cantidad: item.cantidad,
        })),
        total: calcularSubtotal(cartItems, cart),
        tiempoEstimadoFinalizacion: calcularTiempoEspera(cartItems),
      };

      const response = await axios.post(
        `${backend_url}/pedidos/create-preference`,
        pedidoDtoParaMP
      );
      if (response.data.preferenceId) {
        setPreferenceId(response.data.preferenceId);
        setInformacionPedido(prev => ({...prev, medioDePago: CartConstants.MERCADO_PAGO}));
      } else {
        notify('No se pudo obtener la preferencia de MP', 'error');
      }
    } catch (error) {
      console.error('Error al crear preferencia MP:', error);
      notify('Error al iniciar pago con Mercado Pago', 'error');
    } finally {
      setIsLoadingMP(false);
    }
  };

  const totalCalculado = calcularSubtotal(cartItems, cart);
  const tiempoEstimado = calcularTiempoEspera(cartItems);

  if (cart.length > 0 && cartItems.length === 0 && !initialRender.current) {
    return (
      <div className="bg-dark-primary min-h-screen flex flex-col items-center justify-center text-center p-8">
        <div className="animate-pulse flex flex-col items-center">
          <FontAwesomeIcon icon={faShoppingCart} className="text-accent-cyan text-6xl mb-6" />
          <p className="text-text-dark-secondary text-xl">Actualizando tu nave de compras...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-dark-primary min-h-screen py-8 px-4 md:px-6 lg:px-8 font-body text-text-dark-primary ${isDarkMode ? 'dark' : ''}`}>
      <div className="container mx-auto max-w-6xl">
        <ToastAlert />
        <header className="mb-10 text-center">
          <h1 className="text-4xl md:text-5xl font-display text-accent-cyan mb-3 flex items-center justify-center">
            <FontAwesomeIcon icon={faShoppingCart} className="mr-4" />
            Tu Carrito CyberChic
          </h1>
          <p className="text-lg text-text-dark-secondary">
            Revisa tus productos y prepárate para una experiencia de otro nivel.
          </p>
        </header>

        {cart.length === 0 ? (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-12 text-center flex flex-col items-center">
            <FontAwesomeIcon icon={faFaceSadCry} className="text-6xl text-accent-magenta mb-6" />
            <h2 className="text-3xl font-display text-text-dark-primary mb-3">Tu Carrito está Vacío</h2>
            <p className="text-text-dark-secondary mb-8 max-w-md">
              Parece que aún no has agregado ningún manjar futurista a tu pedido. 
              ¡Explora nuestro menú y añade algo delicioso!
            </p>
            <Button
              type="button"
              content="Explorar Menú Intergaláctico"
              callback={() => navigate('/productos')}
              className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all text-lg"
              title="Ver productos"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-border-dark-subtle">
                <h2 className="text-2xl font-display text-accent-magenta">Artículos en tu Pedido</h2>
                <Button 
                  type="button"
                  content={<><FontAwesomeIcon icon={faTrashCan} className="mr-2"/>Limpiar Carrito</>}
                  callback={() => {
                    resetCart();
                    setProductosSinStock([]);
                    setStockOk(true);
                  }}
                  className="text-sm text-white bg-red-600 hover:bg-red-700 hover:text-white font-semibold py-2 px-4 rounded-md border border-red-500 hover:border-red-600 transition-colors shadow-md"
                  title="Vaciar todo el carrito"
                />
              </div>
              {cartItems.map((item) => (
                <div
                  key={String(item.idArticuloManufacturado)}
                  className="flex items-center bg-dark-surface p-4 rounded-xl shadow-md hover:shadow-card-dark transition-shadow duration-300"
                >
                  <img
                    src={item.urlImagen || "/burga.jpg"}
                    alt={item.denominacion || 'Imagen de producto'}
                    className="w-24 h-24 md:w-28 md:h-28 object-cover rounded-lg mr-4 border-2 border-accent-cyan/50"
                    onError={(e) => (e.currentTarget.src = '/burga.jpg')}
                  />
                  <div className="flex-grow">
                    <h3 className="text-lg md:text-xl font-semibold text-text-dark-primary mb-1">{item.denominacion}</h3>
                    <p className="text-sm text-text-dark-secondary mb-2">
                      Tiempo estimado: {item.tiempoEstimadoCocina || 'N/A'} min.
                    </p>
                    <div className="flex items-center space-x-3 my-2">
                      <Button
                        type="button"
                        callback={() => handleReduceAmountFromCart(item.idArticuloManufacturado!)}
                        content={<FontAwesomeIcon icon={faMinus} />}
                        className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-md aspect-square disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                        title={`Quitar uno de ${item.denominacion}`}
                        disabled={(cart.find(p => String(p.idArticuloManufacturado) === String(item.idArticuloManufacturado))?.cantidad || 0) <= 1}
                      />
                      <span className="text-lg font-semibold text-accent-cyan w-8 text-center">
                        {cart.find(p => String(p.idArticuloManufacturado) === String(item.idArticuloManufacturado))?.cantidad || 0}
                      </span>
                      <Button
                        type="button"
                        callback={() => handleAddToCart(item)}
                        content={<FontAwesomeIcon icon={faPlus} />}
                        className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-md aspect-square shadow-md"
                        title={`Agregar uno de ${item.denominacion}`}
                      />
                    </div>
                  </div>
                  <div className="text-right ml-4 flex flex-col items-end justify-between h-full">
                    <p className="text-xl md:text-2xl font-bold text-accent-cyan">
                      ${((item.precioVenta || 0) * (cart.find(p => String(p.idArticuloManufacturado) === String(item.idArticuloManufacturado))?.cantidad || 0)).toFixed(2)}
                    </p>
                    <Button
                      type="button"
                      callback={() => handleRemoveFromCart(item.idArticuloManufacturado!)}
                      content={<FontAwesomeIcon icon={faTrashCan} className="text-sm" />}
                      className="text-white hover:text-red-400 bg-gray-700 hover:bg-red-600 p-1.5 rounded-md transition-colors shadow-md"
                      title={`Eliminar ${item.denominacion} del carrito`}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-8 bg-dark-surface p-6 rounded-xl shadow-card-dark">
                <h2 className="text-2xl font-display text-accent-cyan border-b border-border-dark-subtle pb-3 mb-5 flex items-center">
                  <FontAwesomeIcon icon={faListCheck} className="mr-3" />
                  Resumen Cyber-Pedido
                </h2>
                <div className="space-y-3 text-md mb-6">
                  <div className="flex justify-between">
                    <span className="text-text-dark-secondary">Subtotal:</span>
                    <span className="font-semibold text-text-dark-primary">${calcularSubtotal(cartItems, cart).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg border-t border-border-dark-subtle pt-3">
                    <span className="text-text-dark-secondary font-semibold">Total Estimado:</span>
                    <span className="font-bold text-accent-magenta text-xl">${totalCalculado.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-text-dark-secondary">Tiempo Espera Estimado:</span>
                    <span className="font-semibold text-text-dark-primary">{tiempoEstimado > 0 ? `${tiempoEstimado} min.` : 'N/A'}</span>
                  </div>
                </div>
                
                {!stockOk && productosSinStock.length > 0 && (
                  <div className="mb-4 p-3 bg-accent-magenta/10 border border-accent-magenta/30 rounded-lg text-sm text-accent-magenta">
                    <p className="font-semibold mb-1 flex items-center"><FontAwesomeIcon icon={faInfoCircle} className="mr-2"/>¡Atención!</p>
                    <ul className="list-disc list-inside pl-5 text-xs">
                      {productosSinStock.map(nombre => <li key={nombre}>{nombre} sin stock</li>)}
                    </ul>
                    <p className="mt-2 text-xs">Ajusta tu pedido o consulta disponibilidad.</p>
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-text-dark-primary mb-2.5">Modo de Entrega NeoWave</h3>
                  <div className="flex space-x-3">
                    <Button
                      type="button"
                      content={<div className="flex items-center"><FontAwesomeIcon icon={faMotorcycle} className="mr-2" /> Delivery</div>}
                      callback={() => setInformacionPedido(prev => ({ ...prev, tipoEnvio: CartConstants.DELIVERY }))}
                      className={`w-full py-2.5 px-4 rounded-lg font-semibold transition-all duration-300 shadow-md ${informacionPedido.tipoEnvio === CartConstants.DELIVERY ? 'bg-accent-cyan text-black shadow-lg ring-2 ring-accent-cyan-hover' : 'bg-gray-700 hover:bg-gray-600 text-white border border-gray-600 hover:border-accent-cyan/50'}`}
                      title="Envío a domicilio"
                    />
                    <Button
                      type="button"
                      content={<div className="flex items-center"><FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2" /> Retiro</div>}
                      callback={() => setInformacionPedido(prev => ({ ...prev, tipoEnvio: CartConstants.RETIRO_EN_LOCAL, idDomicilioEntrega: null }))}
                      className={`w-full py-2.5 px-4 rounded-lg font-semibold transition-all duration-300 shadow-md ${informacionPedido.tipoEnvio === CartConstants.RETIRO_EN_LOCAL ? 'bg-accent-cyan text-black shadow-lg ring-2 ring-accent-cyan-hover' : 'bg-gray-700 hover:bg-gray-600 text-white border border-gray-600 hover:border-accent-cyan/50'}`}
                      title="Retiro en local"
                    />
                  </div>
                </div>

                {informacionPedido.tipoEnvio === CartConstants.DELIVERY && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-text-dark-primary mb-2.5">Destino de Entrega Quantum</h3>
                    {isAuthenticated ? (
                      <>
                        {domicilios.length > 0 && !mostrarFormulario && (
                          <select
                            value={informacionPedido.idDomicilioEntrega != null ? String(informacionPedido.idDomicilioEntrega) : ''} 
                            onChange={(e) => {
                              const selectedId = e.target.value;
                              setInformacionPedido(prev => ({...prev, idDomicilioEntrega: selectedId === "nuevo" ? null : Number(selectedId) }));
                              if (selectedId === "nuevo") setMostrarFormulario(true);
                              else setMostrarFormulario(false);
                            }}
                            className="w-full px-4 py-3 bg-gray-800 text-white border-2 border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300 shadow-md appearance-none pr-8 bg-no-repeat bg-right hover:bg-gray-700"
                            style={{ backgroundImage: `url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22/%3E%3C/svg%3E')`, backgroundSize: '0.8em', backgroundPosition: 'right 0.75rem center'}}
                          >
                            <option value="" disabled className="text-gray-400 bg-gray-800">Selecciona tu base...</option>
                            {domicilios.map((dom) => (
                              <option key={dom.id} value={dom.id!.toString()} className="text-white bg-gray-800">
                                {`${dom.calle} ${dom.numero}, ${dom.localidad}`}
                              </option>
                            ))}
                            <option value="nuevo" className="font-semibold text-accent-cyan bg-gray-800">
                              + Agregar nueva dirección CyberPunk
                            </option>
                          </select>
                        )}
                        {(domicilios.length === 0 || mostrarFormulario) && (
                          <div className={`mt-3 ${domicilios.length > 0 && mostrarFormulario ? 'border-t border-border-dark-subtle pt-4' : ''}`}>
                            <DomicilioSimpleForm
                              onSuccess={(nuevoDomicilio: Domicilio) => {
                                setDomicilios(prev => [...prev, nuevoDomicilio]);
                                setInformacionPedido(prev => ({ ...prev, idDomicilioEntrega: nuevoDomicilio.id }));
                                setMostrarFormulario(false);
                              }}
                              onCancel={() => setMostrarFormulario(false)}
                            />
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="mt-3 p-4 bg-dark-input/30 rounded-lg text-center">
                        <p className="text-text-dark-secondary mb-3 text-sm">
                          <FontAwesomeIcon icon={faUserCircle} className="mr-2 text-accent-cyan"/>
                          Inicia sesión o regístrate para gestionar tus direcciones.
                        </p>
                        <Button 
                          type="button"
                          content="Iniciar Sesión / Registrarse"
                          callback={() => loginWithRedirect({ appState: { returnTo: '/Carrito' } })}
                          className="bg-accent-magenta hover:bg-accent-magenta-hover text-white font-semibold py-2 px-4 rounded-lg text-sm shadow-md"
                        />
                      </div>
                    )}
                  </div>
                )}
                
                <div className="mt-8 space-y-4">
                  {preferenceId ? (
                     <div className="bg-dark-input p-4 rounded-lg shadow-inner">
                        <p className="text-center text-text-dark-secondary mb-3 text-sm">
                            Tu pago con Mercado Pago está listo. Haz clic abajo para completar.
                        </p>
                        <Wallet initialization={{ preferenceId: preferenceId, redirectMode: 'self' }} customization={{ texts:{ valueProp: 'smart_option'}}} />
                        <Button
                            type="button"
                            content="Cancelar Pago MP y Volver"
                            callback={() => setPreferenceId(null)}
                            className="w-full mt-3 bg-dark-hover hover:bg-dark-input text-text-dark-secondary font-medium py-2.5 px-4 rounded-lg transition-colors"
                        />
                    </div>
                  ) : (
                    <>
                      <Button
                        type="button"
                        content={isLoadingMP ? <span className="flex items-center justify-center"><FontAwesomeIcon icon={faSpinner} className="animate-spin mr-2" /> Conectando...</span> : 'Pagar con Mercado Pago'}
                        callback={handleMercadoPago}
                        className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-sky-500/50 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all text-lg flex items-center justify-center disabled:cursor-not-allowed"
                        title="Pagar usando Mercado Pago"
                        disabled={isLoadingMP || isSubmittingOrder || !stockOk || cartItems.length === 0}
                      />
                      <Button
                        type="button"
                        content={isSubmittingOrder ? <span className="flex items-center justify-center"><FontAwesomeIcon icon={faSpinner} className="animate-spin mr-2" /> Procesando...</span> : 'Confirmar Pedido (Efectivo)'}
                        callback={handleCrearPedido}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all text-lg flex items-center justify-center disabled:cursor-not-allowed"
                        title="Confirmar el pedido y pagar en efectivo"
                        disabled={isLoadingMP || isSubmittingOrder || !stockOk || cartItems.length === 0}
                      />
                    </>
                  )}
                </div>
                {!isAuthenticated && cart.length > 0 && (
                    <p className="mt-6 text-xs text-center text-text-dark-tertiary">
                        <FontAwesomeIcon icon={faUserCircle} className="mr-1 text-accent-cyan"/>
                        Para completar tu pedido, <button onClick={() => loginWithRedirect({ appState: { returnTo: '/Carrito' } })} className="underline hover:text-accent-cyan">inicia sesión</button> o <button onClick={() => loginWithRedirect({ authorizationParams: { screen_hint: 'signup'} as any, appState: { returnTo: '/Carrito' }})} className="underline hover:text-accent-cyan">regístrate</button>.
                    </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
