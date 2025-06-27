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
import { ArticuloManufacturadoService } from '../../API/Services/ArticuloManufacturadoService';
import { domicilioService as DomicilioService } from '../../API/Services/DomicilioService';
import { usuarioService as UsuarioService } from '../../API/Services/UsuarioService';
import { AltaPedidoDto } from '../../API/Types/pedido.types';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { Pedido } from '../../Interfaces/ClientSide/Pedido';
import { useTheme } from '../../context/ThemeProvider';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';

// Nuevos servicios implementados
import { BusinessHoursValidator } from '../../Utils/BusinessHours/BusinessHoursValidator';
import { StockValidationService } from '../../Services/StockValidationService';
import { StockNotificationService } from '../../Services/StockNotificationService';
import { DeliveryTimeCalculator } from '../../Services/DeliveryTimeCalculator';
import { QueueService } from '../../Services/QueueService';

// Extender la interfaz ArticuloManufacturado para incluir idArticuloManufacturado
interface CartArticuloManufacturado extends ArticuloManufacturado {
  idArticuloManufacturado?: number | string;
  esPromocion?: boolean;
  esDescuentoPromocion?: boolean;
  promocion?: any;
  precioUnitario?: number;
}

// Interfaz específica para items del carrito que incluye promociones
interface CartItemWithPromotion {
  idArticuloManufacturado: string;
  cantidad: number;
  producto?: ArticuloManufacturado;
  esPromocion?: boolean;
  promocion?: any;
  precioUnitario?: number;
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
  const [queueInfo, setQueueInfo] = useState<any>(null);
  const [showQueueInfo, setShowQueueInfo] = useState(false);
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

    console.log('🛒 Procesando carrito:', cart);

    try {
      const itemsCompletos: CartArticuloManufacturado[] = [];

      // Separar promociones, descuentos y productos normales
      const promociones = cart.filter(item => 
        String(item.idArticuloManufacturado).startsWith('promo-')
      );
      
          const descuentos = cart.filter(item =>
      String(item.idArticuloManufacturado).startsWith('descuento-promo-') ||
      String(item.idArticuloManufacturado).startsWith('descuento-')
    );
      
      const productosNormales = cart.filter(item => 
        !String(item.idArticuloManufacturado).startsWith('promo-') &&
        !String(item.idArticuloManufacturado).startsWith('descuento-promo-') &&
        !String(item.idArticuloManufacturado).startsWith('descuento-')
      );

      console.log('🎉 Promociones encontradas:', promociones.length);
      console.log('💸 Descuentos encontrados:', descuentos.length);
      console.log('📦 Productos normales encontrados:', productosNormales.length);

      // Procesar promociones
      promociones.forEach(promocionItem => {
        const promocionData = (promocionItem as any).promocion;
        if (promocionData) {
          const itemPromocion: CartArticuloManufacturado = {
            id: promocionData.id,
            idArticuloManufacturado: String(promocionItem.idArticuloManufacturado),
            denominacion: promocionData.denominacion || 'Promoción',
            descripcion: promocionData.descripcion || '',
            precioVenta: promocionData.precioPromocional || 0,
            urlImagen: promocionData.urlImagen || '/burga.jpg',
            tiempoEstimadoCocina: 15, // Tiempo estimado para promociones
            cantidad: promocionItem.cantidad,
            esPromocion: true,
            promocion: promocionData,
            precioUnitario: promocionData.precioPromocional || 0,
            // Propiedades requeridas por ArticuloManufacturado pero no relevantes para promociones
            fechaAlta: '',
            fechaBaja: '',
            activo: true,
            categoria: null,
            detalles: [],
            imagenes: []
          };
          itemsCompletos.push(itemPromocion);
          console.log('✅ Promoción procesada:', itemPromocion.denominacion);
        }
      });

      // Procesar descuentos
      descuentos.forEach(descuentoItem => {
        const descuentoData = (descuentoItem as any).producto;
        if (descuentoData) {
          const itemDescuento: CartArticuloManufacturado = {
            id: descuentoData.id,
            idArticuloManufacturado: String(descuentoItem.idArticuloManufacturado),
            denominacion: descuentoData.denominacion || 'Descuento',
            descripcion: descuentoData.descripcion || '',
            precioVenta: descuentoData.precioVenta || 0, // Ya es negativo
            urlImagen: descuentoData.urlImagen || '/discount-icon.png',
            tiempoEstimadoCocina: 0, // Los descuentos no tienen tiempo de cocina
            cantidad: descuentoItem.cantidad,
            esPromocion: false,
            promocion: (descuentoItem as any).promocion,
            precioUnitario: descuentoData.precioVenta || 0,
            // Propiedades requeridas por ArticuloManufacturado pero no relevantes para descuentos
            fechaAlta: '',
            fechaBaja: '',
            activo: true,
            categoria: null,
            detalles: [],
            imagenes: []
          };
          itemsCompletos.push(itemDescuento);
          console.log('✅ Descuento procesado:', itemDescuento.denominacion);
        }
      });

      // Procesar productos normales
      if (productosNormales.length > 0) {
        // Verificar si ya tienen información completa
        const productosCompletos = productosNormales.every(item => 
          item.producto && 
          item.producto.denominacion && 
          item.producto.precioVenta !== undefined
        );

        if (productosCompletos) {
          // Usar datos del localStorage
          productosNormales.forEach(detalleCarrito => {
            if (detalleCarrito.producto) {
              const itemProducto: CartArticuloManufacturado = {
                ...(detalleCarrito.producto as ArticuloManufacturado),
                idArticuloManufacturado: String(detalleCarrito.idArticuloManufacturado),
                cantidad: detalleCarrito.cantidad,
                urlImagen: detalleCarrito.producto?.urlImagen?.includes('placeholder.com') 
                  ? '/placeholder-food.jpg' 
                  : detalleCarrito.producto?.urlImagen,
                esPromocion: false
              };
              itemsCompletos.push(itemProducto);
              console.log('✅ Producto desde localStorage:', itemProducto.denominacion);
            }
          });
        } else if (user?.sub) {
          // Obtener del backend solo productos normales
          const idsProductos = productosNormales
            .map(item => item.idArticuloManufacturado)
            .filter(id => id !== null && id !== undefined);

          if (idsProductos.length > 0) {
            const articulosManufacturadoService = ArticuloManufacturadoService.getInstance();
            const productosData = await articulosManufacturadoService.getArticulosCarrito(idsProductos);

            productosData.forEach(productoApi => {
              const itemEnCarrito = productosNormales.find(c => 
                String(c.idArticuloManufacturado) === String(productoApi.id)
              );
              
              if (itemEnCarrito && itemEnCarrito.cantidad > 0) {
                const itemProducto: CartArticuloManufacturado = {
                  ...productoApi,
                  idArticuloManufacturado: String(productoApi.id),
                  cantidad: itemEnCarrito.cantidad,
                  urlImagen: productoApi.urlImagen?.includes('placeholder.com') 
                    ? '/placeholder-food.jpg' 
                    : productoApi.urlImagen,
                  esPromocion: false
                };
                itemsCompletos.push(itemProducto);
                console.log('✅ Producto desde backend:', itemProducto.denominacion);
              }
            });
          }
        }
      }

      console.log('🎯 Items totales procesados:', itemsCompletos.length);
      setCartItems(itemsCompletos);

    } catch (error) {
      console.error('❌ Error al obtener productos del carrito:', error);
      notify('Error al cargar los productos del carrito', 'error');
      setCartItems([]);
    }
  };
  
  // Nueva validación de stock mejorada
  const validateStock = async () => {
    if (cart.length === 0) {
      setStockOk(true);
      setProductosSinStock([]);
      return true;
    }

    try {
      // Convertir carrito a formato para validación - excluir descuentos
      const products = cart
        .filter(item => 
          item.idArticuloManufacturado != null &&
          !String(item.idArticuloManufacturado).startsWith('descuento-promo-') &&
          !String(item.idArticuloManufacturado).startsWith('descuento-')
        )
        .map(item => ({
          idArticuloManufacturado: String(item.idArticuloManufacturado),
          cantidad: item.cantidad
        }));

      if (products.length === 0) {
        console.error("validateStock: Items en carrito sin idArticuloManufacturado.");
        notify("Error interno: Productos en carrito con información inválida.", "error");
        setStockOk(false);
        return false;
      }

      // Usar el nuevo servicio de validación de stock
      const stockValidationService = StockValidationService.getInstance();
      const validation = await stockValidationService.validateStock(products);

      // Procesar resultados
      const problematicos: string[] = [];
      
      if (!validation.isValid) {
        // Productos sin stock suficiente
        validation.errors.forEach(error => {
          problematicos.push(error.productName);
          
          // Mostrar detalles de ingredientes faltantes
          if (error.missingIngredients.length > 0) {
            const missingDetails = error.missingIngredients
              .map(ing => `${ing.ingredientName}: falta ${ing.deficit} ${ing.unit}`)
              .join(', ');
          }
        });
      }

      // Mostrar advertencias de stock bajo
      if (validation.warnings.length > 0) {
        validation.warnings.forEach(warning => {
          const lowStockDetails = warning.lowStockIngredients
            .map(ing => `${ing.ingredientName}`)
            .join(', ');
          notify(`⚠️ Stock bajo para ${warning.productName}: ${lowStockDetails}`, 'info', 6000);
        });
      }

      setStockOk(validation.isValid);
      setProductosSinStock(problematicos);

      if (!validation.isValid) {
        notify(`Productos sin stock suficiente: ${problematicos.join(', ')}`, 'error', 8000);
      }

      return validation.isValid;
    } catch (error) {
      console.error("❌ Error al validar stock:", error);
      notify("Error al verificar disponibilidad de productos.", "error");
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

          // 1. Validar horarios de negocio
    const businessHoursValidation = BusinessHoursValidator.canPlaceOrder();
    if (!businessHoursValidation.isOpen) {
      notify(businessHoursValidation.message, 'warning', 8000);
      const schedule = BusinessHoursValidator.getBusinessSchedule();
      notify(`Horarios de atención: ${schedule.join(' | ')}`, 'info', 10000);
      return;
    }
    console.log('✅ Horarios validados:', businessHoursValidation.message);

    // 2. Validar stock de productos
    console.log('📦 Validando stock de productos...');
    const stockValido = await validateStock();
    if (!stockValido) {
      notify(
        `Los siguientes productos no tienen stock suficiente: ${productosSinStock.join(
          ', '
        )}. Por favor, ajusta tu pedido.`,
        'error',
        10000
      );
      return;
    }
    console.log('✅ Stock validado correctamente');

    // 3. Validar que todos los productos tengan ingredientes - excluir descuentos
    console.log('🧄 Validando ingredientes de productos...');
    const stockValidationService = StockValidationService.getInstance();
    const productosParaValidacion = cart.filter(item => 
      !String(item.idArticuloManufacturado).startsWith('descuento-promo-') &&
      !String(item.idArticuloManufacturado).startsWith('descuento-')
    );
    
    for (const item of productosParaValidacion) {
      const productValidation = await stockValidationService.validateProductHasIngredients(
        String(item.idArticuloManufacturado)
      );
      
      if (!productValidation.isValid) {
        const product = cartItems.find(p => String(p.idArticuloManufacturado) === String(item.idArticuloManufacturado));
        notify(`${product?.denominacion || 'Producto'}: ${productValidation.message}`, 'error', 8000);
        return;
      }
    }
    console.log('✅ Ingredientes de productos validados');

    // 4. Calcular tiempo estimado de entrega usando datos reales del backend
    console.log('⏱️ Calculando tiempo estimado de entrega con datos reales...');
    const deliveryCalculator = DeliveryTimeCalculator.getInstance();
    const orderItems = cartItems.map(item => ({
      product: item,
      quantity: cart.find(c => String(c.idArticuloManufacturado) === String(item.idArticuloManufacturado))?.cantidad || 1
    }));
    
    // Intentar usar pronóstico del backend primero
    let deliveryEstimate;
    try {
      deliveryEstimate = await deliveryCalculator.getBackendForecast(
        orderItems,
        informacionPedido.tipoEnvio === CartConstants.DELIVERY ? 'delivery' : 'pickup'
      );
      console.log('✅ Usando pronóstico del backend');
    } catch (error) {
      console.warn('⚠️ Error con pronóstico del backend, usando cálculo local:', error);
      deliveryEstimate = await deliveryCalculator.calculateDeliveryTime(
        orderItems,
        informacionPedido.tipoEnvio === CartConstants.DELIVERY ? 'delivery' : 'pickup'
      );
    }
    
    console.log('✅ Tiempo estimado calculado:', {
      minutos: deliveryEstimate.estimatedMinutes,
      hora_estimada: deliveryEstimate.estimatedTime,
      complejidad: deliveryEstimate.complexity,
      factores: deliveryEstimate.factors.length
    });

    if (informacionPedido.tipoEnvio === CartConstants.DELIVERY && !informacionPedido.idDomicilioEntrega) {
      notify('Por favor, selecciona un domicilio de entrega.', 'warning');
      setMostrarFormulario(true);
      return;
    }

    setIsSubmittingOrder(true);

    // Crear pedido - El stock NO se descuenta aquí, solo se valida
    // El cajero lo confirmará y ahí se descontará el stock una sola vez
    
    // Estructura correcta según el backend AltaPedidoDto
    const pedidoDto = {
      auth0Id: user?.sub || '',
      tipoEnvio: informacionPedido.tipoEnvio === CartConstants.DELIVERY ? 'DELIVERY' : 'TAKE_AWAY',
      idDomicilioEntrega: informacionPedido.tipoEnvio === CartConstants.DELIVERY ? informacionPedido.idDomicilioEntrega : null,
      tiempoEstimadoFinalizacion: deliveryEstimate.estimatedMinutes,
      factura: {
        formaPago: 'EFECTIVO'
      },
      productos: cart
        .filter(item => 
          !String(item.idArticuloManufacturado).startsWith('descuento-promo-') &&
          !String(item.idArticuloManufacturado).startsWith('descuento-')
        )
        .map(item => ({
          idArticuloManufacturado: String(item.idArticuloManufacturado),
          cantidad: item.cantidad
        }))
    };

          // Enviando pedido al backend

    try {
      const nuevoPedidoResponse = await PedidoService.createPedidoCompleto(pedidoDto); 
      
      // Notificación de éxito con información detallada
      notify('¡Pedido creado exitosamente!', 'success', 6000);
      notify(`Tiempo estimado: ${deliveryEstimate.estimatedTime} (${deliveryEstimate.estimatedMinutes} min)`, 'info', 8000);
      
      // Mostrar factores de tiempo si están disponibles
      if (deliveryEstimate.factors.length > 0) {
        const timeFactors = deliveryEstimate.factors
          .map(f => `${f.name}: ${f.impact > 0 ? '+' : ''}${Math.round(f.impact)} min`)
          .join(' | ');
        console.log('📊 Factores de tiempo aplicados:', timeFactors);
      }
      
      resetCart(); // Limpiar carrito
      
      // Guardar información del pedido para la siguiente vista
      if (nuevoPedidoResponse && nuevoPedidoResponse.id) { 
        localStorage.setItem('ultimoPedidoId', nuevoPedidoResponse.id);
        localStorage.setItem('ultimoPedidoTiempo', JSON.stringify({
          minutos: deliveryEstimate.estimatedMinutes,
          hora: deliveryEstimate.estimatedTime,
          fecha: deliveryEstimate.estimatedDateTime.toISOString(),
          complejidad: deliveryEstimate.complexity
        }));
      }
      
      navigate('/TuPedido');
    } catch (error) {
      console.error('❌ Error al crear el pedido:', error);
      notify('Hubo un error al procesar tu pedido. Por favor, inténtalo de nuevo.', 'error');
    }

    setIsSubmittingOrder(false);
  };

  // Obtener información de la cola de pedidos
  const loadQueueInfo = async () => {
    try {
      const queueService = QueueService.getInstance();
      const dashboardStats = await queueService.getDashboardStats();
      setQueueInfo(dashboardStats);
    } catch (error) {
      console.error('Error cargando información de cola:', error);
    }
  };

  // Cargar información de cola cuando el usuario está en el carrito
  useEffect(() => {
    if (cart.length > 0) {
      loadQueueInfo();
      // Actualizar cada 30 segundos
      const interval = setInterval(loadQueueInfo, 30000);
      return () => clearInterval(interval);
    }
  }, [cart.length]);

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
        productos: cart
          .filter(item => 
            !String(item.idArticuloManufacturado).startsWith('descuento-promo-') &&
            !String(item.idArticuloManufacturado).startsWith('descuento-')
          )
          .map(item => ({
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
              className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg transition-all text-lg"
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
                  className="text-sm text-white bg-red-600 hover:bg-red-700 hover:text-white font-semibold py-2 px-4 rounded-md hover:border-red-600 transition-colors"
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
                        className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-md aspect-square disabled:opacity-50 disabled:cursor-not-allowed"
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
                        className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-md aspect-square"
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
                      className="text-white hover:text-red-400 bg-gray-700 hover:bg-red-600 p-1.5 rounded-md transition-colors"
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
                    <span className="text-text-dark-secondary font-semibold">Total:</span>
                    <span className="font-bold text-accent-magenta text-xl">${totalCalculado.toFixed(2)}</span>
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
                  <h3 className="text-lg font-semibold text-text-dark-primary mb-2.5">Modo de Entrega</h3>
                  <div className="flex space-x-3">
                    <Button
                      type="button"
                      content={
                        <div className="flex items-center justify-center">
                          <FontAwesomeIcon 
                            icon={faMotorcycle} 
                            className={`mr-2 transition-all duration-300 ${
                              informacionPedido.tipoEnvio === 'DELIVERY' ? 'text-blue-600' : 'text-gray-500'
                            }`} 
                          />
                          <span className={`font-medium ${informacionPedido.tipoEnvio === 'DELIVERY' ? 'text-blue-600' : 'text-gray-500'}`}>
                            Delivery
                          </span>
                        </div>
                      }
                      callback={() => setInformacionPedido(prev => ({ ...prev, tipoEnvio: 'DELIVERY' }))}
                      className={`w-full py-3 px-4 rounded-lg font-medium transition-all duration-300 ${
                        informacionPedido.tipoEnvio === 'DELIVERY' 
                          ? 'bg-gray-900 text-white border border-gray-700' 
                          : 'bg-white text-blue-600 border border-gray-300 hover:bg-gray-50'
                      }`}
                      title="Envío a domicilio"
                    />
                    <Button
                      type="button"
                      content={
                        <div className="flex items-center justify-center">
                          <FontAwesomeIcon 
                            icon={faMapMarkerAlt} 
                            className={`mr-2 transition-all duration-300 ${
                              informacionPedido.tipoEnvio === 'TAKE_AWAY' ?  'text-blue-600' :'text-gray-500'
                            }`} 
                          />
                          <span className={`font-medium ${informacionPedido.tipoEnvio === 'TAKE_AWAY' ? 'text-blue-600' : 'text-gray-500'}`}>
                            Retiro
                          </span>
                        </div>
                      }
                      callback={() => setInformacionPedido(prev => ({ ...prev, tipoEnvio: 'TAKE_AWAY', idDomicilioEntrega: null }))}
                      className={`w-full py-3 px-4 rounded-lg font-medium transition-all duration-300 ${
                        informacionPedido.tipoEnvio === 'TAKE_AWAY' 
                          ? 'bg-gray-900 text-white border border-gray-700' 
                          : 'bg-white text-blue-600 border border-gray-300 hover:bg-gray-50'
                      }`}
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
                          className="bg-accent-magenta hover:bg-accent-magenta-hover text-white font-semibold py-2 px-4 rounded-lg text-sm"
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
                        className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-sky-500/50 text-white font-bold py-3 px-6 rounded-lg transition-all text-lg flex items-center justify-center disabled:cursor-not-allowed"
                        title="Pagar usando Mercado Pago"
                        disabled={isLoadingMP || isSubmittingOrder || !stockOk || cartItems.length === 0}
                      />
                      <Button
                        type="button"
                        content={isSubmittingOrder ? <span className="flex items-center justify-center"><FontAwesomeIcon icon={faSpinner} className="animate-spin mr-2" /> Procesando...</span> : 'Confirmar Pedido (Efectivo)'}
                        callback={handleCrearPedido}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-600 disabled:hover:bg-gray-600 disabled:opacity-60 disabled:text-gray-300 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 text-lg flex items-center justify-center disabled:cursor-not-allowed disabled:shadow-none"
                        title="Confirmar el pedido y pagar en efectivo"
                        disabled={isLoadingMP || isSubmittingOrder || !stockOk || cartItems.length === 0 || informacionPedido.tipoEnvio === "DELIVERY"}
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
