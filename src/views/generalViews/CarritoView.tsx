import {
  faFaceSadCry,
  faListCheck,
  faMapMarkerAlt,
  faMinus,
  faMotorcycle,
  faPlus,
  faShoppingCart,
  faTrashCan,
  faBroom,
  faInfoCircle,
  faUserCircle,
  faTag,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useEffect, useState, useRef } from 'react';
import { Button } from '../../components/Botones/Button';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Domicilio } from '../../Interfaces/ClientSide/Domicilio';
import { useAuth0Enhanced } from '../../components/Auth0/Auth0ProviderWithNavigate';
import { DomicilioSimpleForm } from '../../components/Formularios/DomicilioSimpleForm';
import { useNavigate } from 'react-router-dom';
import { calcularSubtotal, calcularTiempoEspera } from '../../Utils/CalculosUtils';
import { useCart } from '../../context/CarritoProvider';
import { mercadoPagoService } from '../../API/Services/MercadoPagoService';
import { apiService } from '../../API/Services/ApiService';
import { Wallet } from '@mercadopago/sdk-react';
import CartConstants from '../../Utils/Constants/CartConstants';
import { base_pedido } from '../../Interfaces/ABM/InterfaceDelivery';
// Importaciones directas para evitar problemas con el archivo index
import { ArticuloManufacturadoService } from '../../API/Services/ArticuloManufacturadoService';
import { domicilioService as DomicilioService } from '../../API/Services/DomicilioService';
import { usuarioService as UsuarioService } from '../../API/Services/UsuarioService';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { Pedido } from '../../Interfaces/ClientSide/Pedido';
import { useTheme } from '../../context/ThemeProvider';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import { CarritoUnificadoService } from '../../Services/CarritoUnificadoService';

// Nuevos servicios implementados
import { BusinessHoursValidator } from '../../Utils/BusinessHours/BusinessHoursValidator';
import { StockValidationService } from '../../Services/StockValidationService';
import { DeliveryTimeCalculator } from '../../Services/DeliveryTimeCalculator';
import { QueueService } from '../../Services/QueueService';
import { IdValidationUtils } from '../../Utils/IdValidationUtils';
import { ValidacionCarritoModal } from '../../components/Modal/ValidacionCarritoModal';

// Extender la interfaz ArticuloManufacturado para incluir idArticuloManufacturado
interface CartArticuloManufacturado extends ArticuloManufacturado {
  idArticuloManufacturado?: number | string;
  esPromocion?: boolean;
  esDescuentoPromocion?: boolean;
  promocion?: any;
  precioUnitario?: number;
  // Campos para insumos vendibles
  idArticuloInsumo?: string;
  esInsumo?: boolean;
  cantidad: number; // asegurar existencia para cálculos locales
}

// Interfaz específica para items del carrito que incluye promociones

export const CarritoView = () => {
  const navigate = useNavigate();
  const { cart, removeFromCart, addToCart, reduceAmountFromCart, resetCart } = useCart();
  const { user, isAuthenticated, loginWithRedirect, getAccessTokenSilently } = useAuth0Enhanced();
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
  const [validacionCarrito, setValidacionCarrito] = useState<any | null>(null);
  const [advertenciasCarrito, setAdvertenciasCarrito] = useState<string[]>([]);
  const [erroresCarrito, setErroresCarrito] = useState<string[]>([]);
  // const [queueInfo, setQueueInfo] = useState<any>(null); // reservado para futura UI
  const initialRender = useRef(true);
  const initialLoadRef = useRef(true);

  const getDomiciliosUsuario = async () => {
    try {
      if (!user?.sub) return;

      const domiciliosData = await DomicilioService.getDomiciliosByAuth0Id(user.sub);

      if (domiciliosData && Array.isArray(domiciliosData)) {
        // Mantener los IDs como strings (UUIDs) - NO convertir a números
        const adaptados = domiciliosData.map((d: any) => ({
          ...d,
          id: d.id, // Mantener como string UUID
        })).filter(d => d.id && d.id !== '0' && d.id !== 'null'); // Filtrar domicilios con ID válido
        
        console.log('🏠 Domicilios adaptados:', adaptados);
        setDomicilios(adaptados as any);
        
        if (adaptados.length > 0 && !informacionPedido.idDomicilioEntrega) {
          const firstId = adaptados[0]?.id;
          console.log('🏠 Estableciendo primer domicilio:', firstId);
          setInformacionPedido((prev) => ({ ...prev, idDomicilioEntrega: firstId } as any));
        } else if (adaptados.length === 0) {
          console.log('🏠 No hay domicilios válidos, limpiando selección');
          setInformacionPedido((prev) => ({ ...prev, idDomicilioEntrega: null }));
        }
      } else {
        console.log('🏠 No hay datos de domicilios');
        setDomicilios([]);
        setInformacionPedido((prev) => ({ ...prev, idDomicilioEntrega: null }));
      }
    } catch (err) {
      console.error('Error al obtener domicilios:', err);
      notify('Error al cargar los domicilios', 'error');
      setDomicilios([]);
    }
  };

  const obtenerProductosDelCarrito = async () => {
    try {
      const itemsCompletos: CartArticuloManufacturado[] = [];

      // Separar promociones, insumos y productos manufacturados
  const promociones = cart.filter(
        (item) =>
          (item as any).tipo === 'PROMOCION' ||
          (item as any).esPromocion === true ||
          (item as any).idPromocion
      );
      const insumos = cart.filter(
        (item) => (item as any).tipo === 'INSUMO' || (item as any).idArticuloInsumo
      );
      const productosNormales = cart.filter(
        (item) =>
          (item as any).tipo !== 'PROMOCION' &&
          !(item as any).esPromocion &&
          !(item as any).idPromocion &&
          (item as any).tipo !== 'INSUMO' &&
          !(item as any).idArticuloInsumo
      );

      console.log('🎉 Promociones encontradas:', promociones.length);
      console.log('🧪 Insumos encontrados:', insumos.length);
      console.log('📦 Productos manufacturados encontrados:', productosNormales.length);

      // Procesar promociones
  promociones.forEach((promocionItem: any) => {
        const promocionData = (promocionItem as any).promocion;
        const itemId = (promocionItem as any).idPromocion || promocionData?.id;

        if (promocionData && itemId) {
          const precioPromocion = (promocionItem as any).precioUnitario ||
                                  promocionData.precio ||
                                  promocionData.precioPromocional ||
                                  promocionData.precioVenta || 0;

          const itemPromocion: CartArticuloManufacturado = {
            id: itemId,
            idArticuloManufacturado: `promo-${itemId}`,
            denominacion: promocionData.denominacion || 'Promoción',
            descripcion: promocionData.descripcion || '',
            precioVenta: precioPromocion,
            urlImagen: promocionData.urlImagen || '/burga.jpg',
            tiempoEstimadoCocina: 15,
            cantidad: promocionItem.cantidad,
            esPromocion: true,
            promocion: promocionData,
            precioUnitario: precioPromocion,
            // Campos no aplicables rellenos
            fechaAlta: new Date(),
            fechaBaja: new Date(),
            activo: true,
            categoria: null as any,
            detalles: [],
            imagenes: [],
            esInsumo: false,
          } as any;
          itemsCompletos.push(itemPromocion);
          console.log('✅ Promoción procesada:', itemPromocion.denominacion);
        }
      });

      // Procesar productos normales
      if (productosNormales.length > 0) {
        // Verificar si ya tienen información completa
        const productosCompletos = productosNormales.every(
          (item) =>
            item.producto && 
            item.producto.denominacion && 
            item.producto.precioVenta !== undefined
        );

        if (productosCompletos) {
          // Usar datos del localStorage
          productosNormales.forEach((detalleCarrito) => {
            if (detalleCarrito.producto) {
              const prod = detalleCarrito.producto as ArticuloManufacturado;
              const itemProducto: CartArticuloManufacturado = {
                ...prod,
                idArticuloManufacturado: String(detalleCarrito.idArticuloManufacturado),
                cantidad: detalleCarrito.cantidad,
                esPromocion: false,
                esInsumo: false,
                precioUnitario: prod.precioVenta,
              } as any;
              if (itemProducto.urlImagen?.includes('placeholder.com')) {
                (itemProducto as any).urlImagen = '/placeholder-food.jpg';
              }
              itemsCompletos.push(itemProducto);
            }
          });
        } else {
          // Filtrar IDs válidos usando las utilidades
          const idsProductos = IdValidationUtils.filterValidUUIDs(
            productosNormales.map((item) => item.idArticuloManufacturado)
          );

          console.log('🔍 IDs procesados:', {
            total: productosNormales.length,
            validos: idsProductos.length,
            ids: idsProductos,
            rechazados: productosNormales.length - idsProductos.length
          });

          // Si hay productos con IDs inválidos, notificar y removerlos del carrito
          if (productosNormales.length > idsProductos.length) {
            const productosInvalidos = productosNormales.filter(
              item => !IdValidationUtils.isValidProductId(item.idArticuloManufacturado)
            );
            
            console.warn('⚠️ Removiendo productos con IDs inválidos del carrito:', productosInvalidos);
            
            // Remover productos inválidos del carrito
            productosInvalidos.forEach(producto => {
              removeFromCart({ idArticuloManufacturado: producto.idArticuloManufacturado } as any);
            });
            
            notify(
              `Se removieron ${productosInvalidos.length} producto(s) con datos corruptos del carrito`,
              'warning'
            );
          }

          if (idsProductos.length > 0) {
            try {
              const articulosManufacturadoService = ArticuloManufacturadoService.getInstance();
              const productosData = await articulosManufacturadoService.getArticulosCarrito(
                idsProductos
              );

              // Verificar qué productos se obtuvieron exitosamente
              const idsObtenidos = productosData.map((p) => String(p.id));
              const idsNoEncontrados = idsProductos.filter(
                (id) => !idsObtenidos.includes(String(id))
              );

              if (idsNoEncontrados.length > 0) {
                console.warn(
                  '⚠️ Productos no encontrados en backend, removiendo del carrito:',
                  idsNoEncontrados
                );
                // Remover productos que no existen del carrito
                idsNoEncontrados.forEach((idInexistente) => {
                  removeFromCart({ idArticuloManufacturado: idInexistente } as any);
                });
              }

              productosData.forEach((productoApi) => {
                const itemEnCarrito = productosNormales.find(
                  (c) => String(c.idArticuloManufacturado) === String(productoApi.id)
                );

                if (itemEnCarrito && itemEnCarrito.cantidad > 0) {
                  const itemProducto: CartArticuloManufacturado = {
                    ...productoApi,
                    idArticuloManufacturado: String(productoApi.id),
                    cantidad: itemEnCarrito.cantidad,
                    esPromocion: false,
                    esInsumo: false,
                    precioUnitario: productoApi.precioVenta,
                  } as any;
                  if (itemProducto.urlImagen?.includes('placeholder.com')) {
                    (itemProducto as any).urlImagen = '/placeholder-food.jpg';
                  }
                  itemsCompletos.push(itemProducto);
                  console.log('✅ Producto desde backend:', itemProducto.denominacion);
                }
              });
            } catch (backendError) {
              console.error('❌ Error al obtener productos del backend:', backendError);
              // En caso de error, mantener productos que ya están en localStorage
            }
          }
        }
      }

      // Procesar insumos vendibles (se hace después para no interferir con lógica existente)
      if (insumos.length > 0) {
        insumos.forEach((insumoItem: any) => {
          const insumoData = insumoItem.insumo || insumoItem; // Puede venir como insumo o directamente con los campos
          const idInsumo = String(insumoItem.idArticuloInsumo || insumoData.id);

          if (!idInsumo) {
            console.warn('⚠️ Insumo en carrito sin ID válido, se omite:', insumoItem);
            return;
          }

          const precio =
            insumoItem.precioUnitario ||
            insumoData.precioVenta ||
            insumoData.precio ||
            0;

            const itemInsumo: CartArticuloManufacturado = {
              // Campos obligatorios de ArticuloManufacturado con valores neutros/no aplicables
              id: idInsumo,
              idArticuloManufacturado: undefined, // No aplica, se deja undefined para distinguir
              idArticuloInsumo: idInsumo,
              denominacion: insumoData.denominacion || 'Insumo',
              descripcion: insumoData.descripcion || 'Insumo disponible',
              precioVenta: precio,
              urlImagen: insumoData.urlImagen || '/ingredient.png',
              tiempoEstimadoCocina: 0,
              cantidad: insumoItem.cantidad || 1,
              esPromocion: false,
              esInsumo: true,
              precioUnitario: precio,
              // Propiedades no relevantes pero requeridas por el tipo
              fechaAlta: new Date(),
              fechaBaja: new Date(),
              activo: true,
              categoria: null,
              detalles: [],
              imagenes: [],
            } as any;

            itemsCompletos.push(itemInsumo);
            console.log('🧪 Insumo procesado:', itemInsumo.denominacion);
        });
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
      notify('No hay productos en el carrito para validar', 'info');
      return true;
    }

    try {
      console.log('🔍 Validando stock de productos en carrito...');

      // Preparar datos para validación según formato del backend
      const productos = cart.map(item => {
        if (item.tipo === 'ARTICULO' && item.idArticuloManufacturado) {
          return {
            idArticuloManufacturado: item.idArticuloManufacturado,
            cantidad: item.cantidad
          };
        } else if (item.tipo === 'INSUMO' && item.idArticuloInsumo) {
          return {
            idArticuloInsumo: item.idArticuloInsumo,
            cantidad: item.cantidad
          };
        } else if (item.tipo === 'PROMOCION' && item.idPromocion) {
          return {
            idPromocion: item.idPromocion,
            cantidad: item.cantidad
          };
        }
        return null;
      }).filter(Boolean);

      if (productos.length === 0) {
        notify('No hay productos válidos para validar stock', 'warning');
        setStockOk(true);
        return true;
      }

      // Hacer la llamada al endpoint de validación usando ApiService
      const validacionResult = await apiService.post('pedidos/validar-stock', { productos });

      if (!validacionResult) {
        throw new Error('No se recibió respuesta del servidor');
      }

      console.log('📦 Resultado de validación:', validacionResult);

      if (validacionResult.esValido) {
        setStockOk(true);
        setProductosSinStock([]);

        if (validacionResult.advertencias && validacionResult.advertencias.length > 0) {
          const advertenciasTexto = validacionResult.advertencias.map((adv: any) =>
            `${adv.nombreProducto}: ${adv.mensaje}`
          ).join('\n');
          notify(`Stock disponible pero con advertencias:\n${advertenciasTexto}`, 'warning');
        } else {
          notify('✅ Stock validado correctamente. Todos los productos están disponibles.', 'success');
        }

        return true;
      } else {
        // Hay productos sin stock
        const errores = validacionResult.errores || [];
        const productosSinStock = errores.map((error: any) => error.idProducto || error.nombreProducto);

        setStockOk(false);
        setProductosSinStock(productosSinStock);

        const erroresTexto = errores.map((error: any) =>
          `${error.nombreProducto}: ${error.mensaje}`
        ).join('\n');

        notify(`❌ Productos sin stock suficiente:\n${erroresTexto}`, 'error');
        return false;
      }

    } catch (error) {
      console.error('❌ Error al validar stock:', error);
      notify('Error al verificar disponibilidad de productos. Por favor intenta nuevamente.', 'error');
      setStockOk(false);
      return false;
    }
  };

  // Validación de ingredientes solo para artículos manufacturados individuales
  // validateIngredients removido (no usado)

  const sendUserData = async () => {
    if (isAuthenticated && user?.sub && user?.email) {
      try {
        // Verificar si el usuario ya existe antes de intentar crear
        const exists = await UsuarioService.verificarUsuarioExiste(user.sub);
        if (!exists) {
          await UsuarioService.createUsuario({
            auth0Id: user.sub,
            username: user.name || user.nickname || user.email,
            email: user.email,
            role: 'cliente',
          });
          console.log('✅ Usuario creado exitosamente');
        } else {
          console.log('ℹ️ Usuario ya existe, no se necesita crear');
        }
      } catch (error) {
        console.error('Error al enviar datos de usuario:', error);
        // No mostrar error al usuario para no interferir con el flujo del carrito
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
          setInformacionPedido((prev) => ({
            ...base_pedido,
            ...prev,
            ...pedidoParseado,
            auth0Id: user?.sub || pedidoParseado.auth0Id,
          }));
        } catch (e) {
          console.error('Error al parsear pedido de localStorage', e);
        }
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
      productos: cart.map((detalle) => ({
        idArticuloManufacturado: detalle.tipo === 'ARTICULO' ? String(detalle.idArticuloManufacturado) : undefined,
        idArticuloInsumo: detalle.tipo === 'INSUMO' ? String(detalle.idArticuloInsumo) : undefined,
        idPromocion: detalle.tipo === 'PROMOCION' ? String(detalle.idPromocion) : undefined,
        cantidad: detalle.cantidad,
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
      notify('Error: ID de producto no encontrado.', 'error');
      return;
    }
    addToCart({
      idArticuloManufacturado: String(item.idArticuloManufacturado),
      cantidad: 1,
      producto: item,
    });
  };

  // Función auxiliar para transformar items del carrito al formato del carrito unificado
  const transformCartToUnifiedFormat = (cartItems: any[]) => {
    const validItems: any[] = [];
    
    cartItems.forEach((item) => {
      // Excluir descuentos que no son productos reales
      if (String(item.idArticuloManufacturado).startsWith('descuento-promo-') ||
          String(item.idArticuloManufacturado).startsWith('descuento-')) {
        return;
      }

      // Determinar el tipo de producto y crear el item en formato unificado
      let itemData: any = null;

      if (item.tipo === 'PROMOCION' && item.idPromocion) {
        // Es una promoción - usar información detallada del localStorage
        if (IdValidationUtils.isValidProductId(item.idPromocion)) {
          itemData = {
            tipo: 'PROMOCION',
            idProducto: item.idPromocion,
            cantidad: item.cantidad || 1,
            precioUnitario: item.precioUnitario || item.precio || 0,
            observaciones: item.observaciones || null,
            // Agregar información de detalles si está disponible
            detallesPromocion: item.detallesPromocion || item.promocion?.detalles || []
          };
          console.log('🔍 Promoción con detalles:', {
            id: item.idPromocion,
            detalles: itemData.detallesPromocion.length,
            articulos: itemData.detallesPromocion.map((d: any) => ({
              id: d.articuloId,
              nombre: d.articulo,
              cantidad: d.cantidad,
              tipo: d.tipo
            }))
          });
        } else {
          console.warn('⚠️ Promoción con ID inválido encontrada:', item);
        }
      } else if (item.tipo === 'INSUMO' && item.idArticuloInsumo) {
        // Es un insumo
        if (IdValidationUtils.isValidProductId(item.idArticuloInsumo)) {
          itemData = {
            tipo: 'ARTICULO_INSUMO',
            idProducto: item.idArticuloInsumo,
            cantidad: item.cantidad || 1,
            precioUnitario: item.precioUnitario || 0,
            observaciones: item.observaciones || null
          };
        } else {
          console.warn('⚠️ Insumo con ID inválido encontrado:', item);
        }
      } else if ((item.tipo === 'ARTICULO' || !item.tipo) && item.idArticuloManufacturado) {
        // Es un artículo manufacturado
        if (IdValidationUtils.isValidProductId(item.idArticuloManufacturado)) {
          itemData = {
            tipo: 'ARTICULO_MANUFACTURADO',
            idProducto: item.idArticuloManufacturado,
            cantidad: item.cantidad || 1,
            precioUnitario: item.precioUnitario || 0,
            observaciones: item.observaciones || null
          };
        } else {
          console.warn('⚠️ Artículo manufacturado con ID inválido encontrado:', item);
        }
      } else {
        console.warn('⚠️ Item del carrito no reconocido:', item);
      }

      if (itemData) {
        validItems.push(itemData);
        console.log('✅ Item transformado para carrito unificado:', itemData);
      }
    });

    return validItems;
  };

  // Nueva validación unificada de carrito (manufacturados, insumos, promociones)
  const validarCarritoUnificadoBackend = async (silent: boolean = false) => {
    try {
      console.log('🔍 [validarCarritoUnificadoBackend] Iniciando validación, silent:', silent);
      const itemsCarritoUnificado = transformCartToUnifiedFormat(cart);
      console.log('🔍 Items transformados para validación:', itemsCarritoUnificado);
      if (itemsCarritoUnificado.length === 0) {
        console.log('🔍 Carrito vacío, retornando true');
        setValidacionCarrito(null);
        setAdvertenciasCarrito([]);
        setErroresCarrito([]);
        return true;
      }
      console.log('🔍 Obteniendo token para validación...');
      const token = isAuthenticated ? await getAccessTokenSilently().catch(e => {
        console.error('❌ Error obteniendo token, continuando sin token:', e);
        return undefined;
      }) : undefined;
      console.log('🔍 Token obtenido:', !!token);
      
      const carritoPayload = { items: itemsCarritoUnificado, observacionesGenerales: 'validacion previa' };
      console.log('🔍 Enviando payload de validación:', carritoPayload);
      
      const result = await CarritoUnificadoService.validarCarrito(carritoPayload as any, token);
      console.log('🔍 Resultado de validación:', result);
      
      setValidacionCarrito(result);
      setAdvertenciasCarrito(result.advertencias || []);
      setErroresCarrito(result.errores || []);
      setStockOk(result.esValido);
      if (!silent) {
        if (!result.esValido) {
          notify('Algunos productos no tienen stock suficiente', 'error');
        } else if (result.advertencias?.length) {
          notify('Carrito válido con advertencias de stock mínimo', 'warning');
        } else {
          notify('Carrito válido', 'success');
        }
      }
      console.log('🔍 Validación completada, resultado:', result.esValido);
      return result.esValido;
    } catch (e) {
      console.error('❌ Error validando carrito unificado', e);
      if (!silent) notify('Error validando carrito', 'error');
      return false;
    }
  };

  // Revalidar automáticamente al cambiar el carrito (modo silencioso para no saturar toasts)
  useEffect(() => {
    if (cart.length > 0) {
      validarCarritoUnificadoBackend(true);
    } else {
      setValidacionCarrito(null);
      setAdvertenciasCarrito([]);
      setErroresCarrito([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart]);

  // Debug: Log del estado de validación cuando cambia
  useEffect(() => {
    const domicilioValido = informacionPedido.idDomicilioEntrega && 
                           (typeof informacionPedido.idDomicilioEntrega === 'string' ? 
                            (informacionPedido.idDomicilioEntrega as string).length > 0 : 
                            (informacionPedido.idDomicilioEntrega as number) > 0);
    console.log('🔍 [DEBUG] Estado de validación actualizado:', {
      validacionCarrito,
      erroresCarrito,
      advertenciasCarrito,
      esValido: validacionCarrito?.esValido,
      domicilio: informacionPedido.idDomicilioEntrega,
      domicilioValido,
      tipoEnvio: informacionPedido.tipoEnvio,
      domiciliosDisponibles: domicilios.length
    });
  }, [validacionCarrito, erroresCarrito, advertenciasCarrito, informacionPedido.idDomicilioEntrega, informacionPedido.tipoEnvio, domicilios.length]);

  const handleCrearPedido = async () => {
    console.log('🟢 [handleCrearPedido] Iniciado');
    console.log('🟢 Estado inicial:', {
      isAuthenticated,
      userSub: user?.sub,
      cartLength: cart.length,
      cartItemsLength: cartItems.length,
      validacionCarrito,
      erroresCarrito,
      informacionPedido,
      stockOk
    });
    if ((validacionCarrito && !validacionCarrito.esValido) || erroresCarrito.length > 0) {
      console.warn('⛔ Bloqueado por validación previa', { validacionCarrito, erroresCarrito });
    }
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
  notify(businessHoursValidation.message, 'warning');
      const schedule = BusinessHoursValidator.getBusinessSchedule();
  notify(`Horarios de atención: ${schedule.join(' | ')}`, 'info');
      return;
    }
    console.log('✅ Horarios validados:', businessHoursValidation.message);

    // 2. Validar stock de productos (unificada)
    console.log('📦 Validando stock de productos (unificado)...');
    const carritoValido = await validarCarritoUnificadoBackend();
    console.log('📦 Resultado validación carrito:', carritoValido);
    if (!carritoValido) {
      console.warn('⛔ Carrito inválido en revalidación, se aborta creación');
      return;
    }
    console.log('✅ Stock validado correctamente');    // 3. Validar que todos los productos tengan ingredientes - excluir descuentos
    console.log('🧄 Validando ingredientes de productos...');
    const stockValidationService = StockValidationService.getInstance();
    const productosParaValidacion = cart.filter(
      (item) =>
        IdValidationUtils.isValidProductId(item.idArticuloManufacturado) && // Usar utilidades de validación
        !String(item.idArticuloManufacturado).startsWith('descuento-promo-') &&
        !String(item.idArticuloManufacturado).startsWith('descuento-')
    );

    console.log('🔍 Productos filtrados para validación:', {
      total: cart.length,
      paraValidacion: productosParaValidacion.length,
      ids: productosParaValidacion.map(p => p.idArticuloManufacturado)
    });

    for (const item of productosParaValidacion) {
      const idProducto = String(item.idArticuloManufacturado);
      
      // Validación adicional redundante (por si acaso)
      if (!IdValidationUtils.isValidProductId(idProducto)) {
        console.error('❌ ID de producto inválido encontrado en validación:', { 
          item, 
          idProducto: IdValidationUtils.sanitizeIdForLog(idProducto) 
        });
        notify(
          'Se encontró un producto con ID inválido en el carrito. Por favor, refresca la página.',
          'error'
        );
        return;
      }

      const productValidation = await stockValidationService.validateProductHasIngredients(idProducto);

      if (!productValidation.isValid) {
        const product = cartItems.find(
          (p) => String(p.idArticuloManufacturado) === idProducto
        );
        notify(
          `${product?.denominacion || 'Producto'}: ${productValidation.message}`,
          'error'
        );
        return;
      }
    }
    console.log('✅ Ingredientes de productos validados');

    // 4. Calcular tiempo estimado de entrega usando datos reales del backend
    console.log('⏱️ Calculando tiempo estimado de entrega con datos reales...');
    const deliveryCalculator = DeliveryTimeCalculator.getInstance();
    const orderItems = cartItems.map((item) => ({
      product: item,
      quantity:
        cart.find((c) => String(c.idArticuloManufacturado) === String(item.idArticuloManufacturado))
          ?.cantidad || 1,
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

    console.log('��� Tiempo estimado calculado:', {
      minutos: deliveryEstimate.estimatedMinutes,
      hora_estimada: deliveryEstimate.estimatedTime,
      complejidad: deliveryEstimate.complexity,
      factores: deliveryEstimate.factors.length,
    });

    if (
      informacionPedido.tipoEnvio === CartConstants.DELIVERY &&
      !informacionPedido.idDomicilioEntrega
    ) {
      notify('Por favor, selecciona un domicilio de entrega.', 'warning');
      setMostrarFormulario(true);
      return;
    }

    setIsSubmittingOrder(true);

    // Crear pedido - El stock NO se descuenta aquí, solo se valida
    // El cajero lo confirmará y ahí se descontará el stock una sola vez
    
    // Obtener información detallada de promociones desde localStorage
    console.log('🎯 Obteniendo información detallada de promociones...');
    const promocionesData = localStorage.getItem('promociones');
    let promocionesInfo: any = {};
    
    if (promocionesData) {
      try {
        promocionesInfo = JSON.parse(promocionesData);
        console.log('🎯 Promociones disponibles:', Object.keys(promocionesInfo));
      } catch (error) {
        console.warn('⚠️ Error al parsear promociones del localStorage:', error);
      }
    }

    // Enriquecer items del carrito con información detallada de promociones
    console.log('🔍 Enriqueciendo items del carrito con detalles de promociones...');
    const cartItemsEnriquecidos = cart.map((item: any) => {
      if (item.tipo === 'PROMOCION' && item.idPromocion && promocionesInfo[item.idPromocion]) {
        const promoInfo = promocionesInfo[item.idPromocion];
        console.log(`🎯 Enriqueciendo promoción ${item.idPromocion}:`, {
          nombre: promoInfo.nombre,
          detalles: promoInfo.detalles?.length || 0,
          articulos: promoInfo.detalles?.map((d: any) => ({
            id: d.articuloId,
            nombre: d.articulo,
            cantidad: d.cantidad
          })) || []
        });
        
        return {
          ...item,
          detallesPromocion: promoInfo.detalles || [],
          promocion: promoInfo
        };
      }
      return item;
    });

    console.log('✅ Items del carrito enriquecidos:', cartItemsEnriquecidos.length);
    
    // Transformar items del carrito usando la función auxiliar con datos enriquecidos
    const itemsCarritoUnificado = transformCartToUnifiedFormat(cartItemsEnriquecidos);
    
    if (itemsCarritoUnificado.length === 0) {
      notify('No hay productos válidos en el carrito para procesar', 'error');
      setIsSubmittingOrder(false);
      return;
    }

    console.log('🔄 Items transformados para carrito unificado:', itemsCarritoUnificado);

    // Crear carrito unificado
    const carritoUnificado = {
      items: itemsCarritoUnificado,
      observaciones: 'Pedido desde cliente web'
    };

    // Estructura para el endpoint /alta-desde-carrito
    const altaPedidoDto = {
      auth0Id: user?.sub || '',
      tipoEnvio: (informacionPedido.tipoEnvio === CartConstants.DELIVERY ? 'DELIVERY' : 'TAKE_AWAY') as 'DELIVERY' | 'TAKE_AWAY',
      idDomicilioEntrega:
        informacionPedido.tipoEnvio === CartConstants.DELIVERY
          ? informacionPedido.idDomicilioEntrega // Ya es string UUID
          : undefined, // Use undefined en lugar de null
      tiempoEstimadoFinalizacion: deliveryEstimate.estimatedMinutes,
      factura: {
        formaPago: 'EFECTIVO', // Por defecto, se puede cambiar después
        datosAdicionales: {}
      },
      carrito: carritoUnificado,
    };

    // Enviando pedido al backend usando el nuevo endpoint de carrito unificado
    try {
      console.log('📤 Enviando pedido usando carrito unificado:', altaPedidoDto);
      // Verificar sucursal en localStorage
      const sucursalActivaRaw = localStorage.getItem('sucursalActiva');
      if (!sucursalActivaRaw) {
        console.warn('⚠️ No hay sucursalActiva en localStorage: se aborta envío');
        notify('No hay sucursal seleccionada. Selecciona una sucursal antes de confirmar.', 'warning');
        setIsSubmittingOrder(false);
        return;
      }
      try { const parsedSucursal = JSON.parse(sucursalActivaRaw); console.log('🏪 Sucursal activa para pedido:', parsedSucursal); } catch {}

      console.log('🔐 Obteniendo token Auth0 (si autenticado)...');
      const token = isAuthenticated ? await getAccessTokenSilently().catch(e => { console.error('❌ Error obteniendo token:', e); return undefined; }) : undefined;
      console.log('🔐 Token listo? ', !!token);

      const nuevoPedidoResponse = await CarritoUnificadoService.crearPedidoDesdeCarrito(altaPedidoDto as any, token);

      // Notificación de éxito con información detallada
      notify('¡Pedido creado exitosamente!', 'success');
      notify(
        `Tiempo estimado: ${deliveryEstimate.estimatedTime} (${deliveryEstimate.estimatedMinutes} min)`,
        'info'
      );

      // Mostrar factores de tiempo si están disponibles
      if (deliveryEstimate.factors.length > 0) {
        const timeFactors = deliveryEstimate.factors
          .map((f) => `${f.name}: ${f.impact > 0 ? '+' : ''}${Math.round(f.impact)} min`)
          .join(' | ');
        console.log('�� Factores de tiempo aplicados:', timeFactors);
      }

      resetCart(); // Limpiar carrito

      // Guardar información del pedido para la siguiente vista
      if (nuevoPedidoResponse && nuevoPedidoResponse.id) {
        localStorage.setItem('ultimoPedidoId', nuevoPedidoResponse.id);
        localStorage.setItem(
          'ultimoPedidoTiempo',
          JSON.stringify({
            minutos: deliveryEstimate.estimatedMinutes,
            hora: deliveryEstimate.estimatedTime,
            fecha: deliveryEstimate.estimatedDateTime.toISOString(),
            complejidad: deliveryEstimate.complexity,
          })
        );
      }

      navigate('/TuPedido');
    } catch (error) {
      console.error('❌ Error al crear el pedido:', error);
      notify('Hubo un error al procesar tu pedido. Por favor, inténtalo de nuevo.', 'error');
    }

    setIsSubmittingOrder(false);
  console.log('🟢 [handleCrearPedido] Finalizado');
  };

  // Diagnóstico de por qué el botón puede estar deshabilitado
  const razonesDeshabilitadoConfirmar = () => {
    const razones: string[] = [];
    if (isLoadingMP) razones.push('mercadoPagoCargando');
    if (isSubmittingOrder) razones.push('enviandoPedido');
    if (cartItems.length === 0) razones.push('sinItems');
    if (informacionPedido.tipoEnvio === 'DELIVERY') razones.push('deliveryNoEfectivo');
    if (validacionCarrito && !validacionCarrito.esValido) {
      razones.push('validacionCarritoInvalida');
      console.log('🔍 [DEBUG] Validación carrito inválida:', {
        validacionCarrito,
        errores: validacionCarrito.errores,
        advertencias: validacionCarrito.advertencias
      });
    }
    if (erroresCarrito.length > 0) {
      razones.push('erroresCarrito');
      console.log('🔍 [DEBUG] Errores en carrito:', erroresCarrito);
    }
    return razones;
  };

  // Obtener información de la cola de pedidos
  const loadQueueInfo = async () => {
    try {
      const queueService = QueueService.getInstance();
      const token = isAuthenticated ? await getAccessTokenSilently() : undefined;
  await queueService.getDashboardStats(token); // ignorado por ahora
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

    if (
      informacionPedido.tipoEnvio === CartConstants.DELIVERY &&
      !informacionPedido.idDomicilioEntrega
    ) {
      notify('Selecciona o agrega un domicilio para el envío', 'warning');
      return;
    }
    setIsLoadingMP(true);
    try {
      const montoTotal = calcularSubtotal(cartItems, cart);

      console.log('💰 Monto total calculado para MP:', montoTotal);
      console.log('🛒 Items en carrito:', cartItems.length);
      console.log('📦 Detalle del carrito:', cart.length);

      if (montoTotal <= 0) {
        console.error('❌ Monto total es 0 o negativo:', montoTotal);
        notify('Error: El monto total debe ser mayor a 0', 'error');
        return;
      }

      const pedidoDtoParaMP = {
        montoTotal,
        tipoEnvio: informacionPedido.tipoEnvio,
        formaPago: CartConstants.MERCADO_PAGO,
        medioDePago: CartConstants.MERCADO_PAGO,
        idDomicilioEntrega:
          informacionPedido.tipoEnvio === CartConstants.DELIVERY
            ? informacionPedido.idDomicilioEntrega
            : null,
        productos: cart
          .filter(
            (item) =>
              !String(item.idArticuloManufacturado).startsWith('descuento-promo-') &&
              !String(item.idArticuloManufacturado).startsWith('descuento-')
          )
          .map((item) => ({
            idArticuloManufacturado: String(item.idArticuloManufacturado),
            cantidad: item.cantidad,
          })),
        tiempoEstimadoFinalizacion: calcularTiempoEspera(cartItems),
      };

      console.log('📤 Enviando request a MercadoPago:', pedidoDtoParaMP);

  const pedidoDtoParaMPClean = { ...pedidoDtoParaMP, tipoEnvio: pedidoDtoParaMP.tipoEnvio || 'TAKE_AWAY' } as any;
  const response = await mercadoPagoService.createPreference(pedidoDtoParaMPClean);

      if (response.preferenceId) {
        setPreferenceId(response.preferenceId);
        setInformacionPedido((prev) => ({ ...prev, medioDePago: CartConstants.MERCADO_PAGO }));
        console.log('✅ Preferencia de MP creada exitosamente:', response.preferenceId);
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

  // Nueva función para crear pedido con Mercado Pago y DELIVERY
  const handleCrearPedidoMercadoPagoDelivery = async () => {
    console.log('🟢 [handleCrearPedidoMercadoPagoDelivery] Iniciado');
    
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

    // Validar que el tipo de envío sea DELIVERY
    if (informacionPedido.tipoEnvio !== 'DELIVERY') {
      notify('Este botón es solo para pedidos con delivery.', 'warning');
      return;
    }

    // Validar que tenga domicilio seleccionado
    if (!informacionPedido.idDomicilioEntrega) {
      notify('Por favor, selecciona un domicilio de entrega.', 'warning');
      setMostrarFormulario(true);
      return;
    }

    // Validar que el domicilio sea válido (string UUID)
    const domicilioValido = informacionPedido.idDomicilioEntrega && 
                           typeof informacionPedido.idDomicilioEntrega === 'string' && 
                           (informacionPedido.idDomicilioEntrega as string).length > 0;
    
    if (!domicilioValido) {
      notify('El domicilio seleccionado no es válido. Por favor, selecciona otro domicilio.', 'warning');
      return;
    }

    console.log('🏠 Validación de domicilio:', {
      idDomicilioEntrega: informacionPedido.idDomicilioEntrega,
      tipo: typeof informacionPedido.idDomicilioEntrega,
      esValido: domicilioValido
    });

    // 1. Validar horarios de negocio
    const businessHoursValidation = BusinessHoursValidator.canPlaceOrder();
    if (!businessHoursValidation.isOpen) {
      notify(businessHoursValidation.message, 'warning');
      const schedule = BusinessHoursValidator.getBusinessSchedule();
      notify(`Horarios de atención: ${schedule.join(' | ')}`, 'info');
      return;
    }
    console.log('✅ Horarios validados:', businessHoursValidation.message);

    // 2. Validar stock de productos (unificada)
    console.log('📦 Validando stock de productos (unificado)...');
    const carritoValido = await validarCarritoUnificadoBackend();
    console.log('📦 Resultado validación carrito:', carritoValido);
    if (!carritoValido) {
      console.warn('⛔ Carrito inválido en revalidación, se aborta creación');
      return;
    }
    console.log('✅ Stock validado correctamente');

    setIsSubmittingOrder(true);

    try {
      // Obtener información detallada de promociones desde localStorage
      console.log('🎯 Obteniendo información detallada de promociones...');
      const promocionesData = localStorage.getItem('promociones');
      let promocionesInfo: any = {};
      
      if (promocionesData) {
        try {
          promocionesInfo = JSON.parse(promocionesData);
          console.log('🎯 Promociones disponibles:', Object.keys(promocionesInfo));
        } catch (error) {
          console.warn('⚠️ Error al parsear promociones del localStorage:', error);
        }
      }

      // Enriquecer items del carrito con información detallada de promociones
      console.log('🔍 Enriqueciendo items del carrito con detalles de promociones...');
      const cartItemsEnriquecidos = cart.map((item: any) => {
        if (item.tipo === 'PROMOCION' && item.idPromocion && promocionesInfo[item.idPromocion]) {
          const promoInfo = promocionesInfo[item.idPromocion];
          console.log(`🎯 Enriqueciendo promoción ${item.idPromocion}:`, {
            nombre: promoInfo.nombre,
            detalles: promoInfo.detalles?.length || 0,
            articulos: promoInfo.detalles?.map((d: any) => ({
              id: d.articuloId,
              nombre: d.articulo,
              cantidad: d.cantidad
            })) || []
          });
          
          return {
            ...item,
            detallesPromocion: promoInfo.detalles || [],
            promocion: promoInfo
          };
        }
        return item;
      });

      console.log('✅ Items del carrito enriquecidos:', cartItemsEnriquecidos.length);
      
      // Transformar items del carrito usando la función auxiliar con datos enriquecidos
      const itemsCarritoUnificado = transformCartToUnifiedFormat(cartItemsEnriquecidos);
      
      if (itemsCarritoUnificado.length === 0) {
        notify('No hay productos válidos en el carrito para procesar', 'error');
        setIsSubmittingOrder(false);
        return;
      }

      console.log('🔄 Items transformados para carrito unificado:', itemsCarritoUnificado);

      // Crear carrito unificado
      const carritoUnificado = {
        items: itemsCarritoUnificado,
        observaciones: 'Pedido desde cliente web con Mercado Pago'
      };

      // Calcular tiempo estimado de entrega
      console.log('⏱️ Calculando tiempo estimado de entrega...');
      const deliveryCalculator = DeliveryTimeCalculator.getInstance();
      const orderItems = cartItems.map((item) => ({
        product: item,
        quantity:
          cart.find((c) => String(c.idArticuloManufacturado) === String(item.idArticuloManufacturado))
            ?.cantidad || 1,
      }));

      let deliveryEstimate;
      try {
        deliveryEstimate = await deliveryCalculator.getBackendForecast(
          orderItems,
          'delivery'
        );
        console.log('✅ Usando pronóstico del backend');
      } catch (error) {
        console.warn('⚠️ Error con pronóstico del backend, usando cálculo local:', error);
        deliveryEstimate = await deliveryCalculator.calculateDeliveryTime(
          orderItems,
          'delivery'
        );
      }

      // Estructura para el endpoint /alta-desde-carrito con Mercado Pago
      const altaPedidoDto = {
        auth0Id: user?.sub || '',
        tipoEnvio: 'DELIVERY' as 'DELIVERY',
        idDomicilioEntrega: informacionPedido.idDomicilioEntrega, // Ya es string UUID
        tiempoEstimadoFinalizacion: deliveryEstimate.estimatedMinutes,
        factura: {
          formaPago: 'MERCADO_PAGO',
          datosAdicionales: {
            mpPaymentId: 'MP_HARDCODED_' + Date.now(), // Hardcodeado para testing
            mpStatus: 'approved', // Hardcodeado para testing
            mpTransactionId: 'TXN_' + Math.random().toString(36).substr(2, 9), // Hardcodeado para testing
            mpAmount: totalCalculado, // Monto total hardcodeado
            mpCurrency: 'ARS', // Moneda hardcodeada
            mpDescription: 'Pedido con Mercado Pago - Delivery', // Descripción hardcodeada
            mpMerchantOrderId: 'MO_' + Math.random().toString(36).substring(2, 10), // Hardcodeado requerido
            mpPreferenceId: 'PREF_' + Math.random().toString(36).substring(2, 12), // Hardcodeado requerido
            mpPaymentType: 'credit_card' // Hardcodeado requerido
          }
        },
        carrito: carritoUnificado,
      };

      console.log('🏠 Domicilio seleccionado para envío:', {
        idDomicilioEntrega: informacionPedido.idDomicilioEntrega,
        tipo: typeof informacionPedido.idDomicilioEntrega,
        domiciliosDisponibles: domicilios.length
      });

      console.log('📤 Enviando pedido con Mercado Pago y DELIVERY:', altaPedidoDto);

      // Verificar sucursal en localStorage
      const sucursalActivaRaw = localStorage.getItem('sucursalActiva');
      if (!sucursalActivaRaw) {
        console.warn('⚠️ No hay sucursalActiva en localStorage: se aborta envío');
        notify('No hay sucursal seleccionada. Selecciona una sucursal antes de confirmar.', 'warning');
        setIsSubmittingOrder(false);
        return;
      }

      console.log('🔐 Obteniendo token Auth0...');
      const token = isAuthenticated ? await getAccessTokenSilently().catch(e => { 
        console.error('❌ Error obteniendo token:', e); 
        return undefined; 
      }) : undefined;
      console.log('🔐 Token listo? ', !!token);

      // Enviar pedido al backend usando el nuevo endpoint específico para Mercado Pago + DELIVERY
      // NOTA: Los datos de Mercado Pago están hardcodeados para testing
      console.log('🚀 Enviando pedido al backend con datos hardcodeados de MP usando endpoint específico...');
      const nuevoPedidoResponse = await CarritoUnificadoService.crearPedidoMercadoPagoDelivery(altaPedidoDto as any, token);

      // Notificación de éxito
      notify('¡Pedido creado exitosamente con Mercado Pago!', 'success');
      notify(
        `Tiempo estimado de entrega: ${deliveryEstimate.estimatedTime} (${deliveryEstimate.estimatedMinutes} min)`,
        'info'
      );

      resetCart(); // Limpiar carrito

      // Guardar información del pedido para la siguiente vista
      if (nuevoPedidoResponse && nuevoPedidoResponse.id) {
        localStorage.setItem('ultimoPedidoId', nuevoPedidoResponse.id);
        localStorage.setItem(
          'ultimoPedidoTiempo',
          JSON.stringify({
            minutos: deliveryEstimate.estimatedMinutes,
            hora: deliveryEstimate.estimatedTime,
            fecha: deliveryEstimate.estimatedDateTime.toISOString(),
            complejidad: deliveryEstimate.complexity,
          })
        );
      }

      navigate('/TuPedido');
    } catch (error: any) {
      console.error('❌ Error al crear el pedido con Mercado Pago:', error);
      
      // Manejo específico de errores
      if (error.response?.status === 500) {
        const errorMessage = error.response?.data?.message || error.message;
        console.error('❌ Error 500 del servidor:', errorMessage);
        notify(`Error del servidor: ${errorMessage}`, 'error');
      } else if (error.response?.status === 400) {
        const errorMessage = error.response?.data?.message || error.message;
        console.error('❌ Error 400 - Datos inválidos:', errorMessage);
        notify(`Datos inválidos: ${errorMessage}`, 'error');
      } else {
        notify('Hubo un error al procesar tu pedido con Mercado Pago. Por favor, inténtalo de nuevo.', 'error');
      }
    }

    setIsSubmittingOrder(false);
    console.log('🟢 [handleCrearPedidoMercadoPagoDelivery] Finalizado');
  };

  const totalCalculado = calcularSubtotal(cartItems, cart);
  // const tiempoEstimado = calcularTiempoEspera(cartItems); // no usado actualmente

  if (cart.length > 0 && cartItems.length === 0 && !initialRender.current) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-dark-primary p-8 text-center">
        <div className="flex animate-pulse flex-col items-center">
          <FontAwesomeIcon icon={faShoppingCart} className="mb-6 text-6xl text-accent-cyan" />
          <p className="text-xl text-text-dark-secondary">Actualizando tu nave de compras...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`font-body min-h-screen bg-dark-primary px-4 py-8 text-text-dark-primary md:px-6 lg:px-8 ${
        isDarkMode ? 'dark' : ''
      }`}
    >
      <div className="container mx-auto max-w-6xl">
        <ToastAlert />
        <header className="mb-10 text-center">
          <h1 className="mb-3 flex items-center justify-center font-display text-4xl text-accent-cyan md:text-5xl">
            <FontAwesomeIcon icon={faShoppingCart} className="mr-4" />
            Tu Carrito CyberChic
          </h1>
          <p className="text-lg text-text-dark-secondary">
            Revisa tus productos y prepárate para una experiencia de otro nivel.
          </p>
        </header>

        {cart.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl bg-dark-surface p-12 text-center shadow-card-dark">
            <FontAwesomeIcon icon={faFaceSadCry} className="mb-6 text-6xl text-accent-magenta" />
            <h2 className="mb-3 font-display text-3xl text-text-dark-primary">
              Tu Carrito está Vacío
            </h2>
            <p className="mb-8 max-w-md text-text-dark-secondary">
              Parece que a��n no has agregado ningún manjar futurista a tu pedido. ¡Explora nuestro
              men�� y añade algo delicioso!
            </p>
            <Button
              type="button"
              content="Explorar Menú Intergaláctico"
              callback={() => navigate('/productos')}
              className="rounded-lg bg-accent-cyan px-6 py-3 text-lg font-semibold text-dark-primary transition-all hover:bg-accent-cyan-hover"
              title="Ver productos"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between border-b border-border-dark-subtle pb-2">
                <h2 className="font-display text-2xl text-accent-magenta">
                  Artículos en tu Pedido
                </h2>
                <Button
                  type="button"
                  content={
                    <>
                      <FontAwesomeIcon icon={faBroom} className="mr-0" />
                      <span className="sr-only">Limpiar Carrito</span>
                    </>
                  }
                  callback={() => {
                    resetCart();
                    setProductosSinStock([]);
                    setStockOk(true);
                  }}
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-red-600 hover:bg-red-700 hover:text-white"
                  title="Vaciar todo el carrito"
                />
              </div>
              {/* Renderizar todos los items (productos y promociones) */}
              {cartItems.map((item: any, index: number) => {
                const isPromocion = item.esPromocion || item.idPromocion;
                const isInsumo = item.esInsumo || item.idArticuloInsumo;
                const itemCartData = cart.find(
                  (p) => {
                    if (isPromocion) {
                      return String(p.idPromocion) === String(item.idPromocion || (item.promocion && item.promocion.id)) ||
                             String(p.idArticuloManufacturado) === String(item.idArticuloManufacturado);
                    } else if (isInsumo) {
                      return String((p as any).idArticuloInsumo) === String(item.idArticuloInsumo);
                    } else {
                      return String(p.idArticuloManufacturado) === String(item.idArticuloManufacturado);
                    }
                  }
                );

                const cantidad = itemCartData?.cantidad || item.cantidad || 0;
                // Buscar detalle validación para badges
                const detalleValidacion = validacionCarrito?.itemsDetalle?.find((d: any) => {
                  if (isPromocion) return d.tipo === 'PROMOCION' && d.idProducto === (item.idPromocion || item.promocion?.id);
                  if (isInsumo) return d.tipo === 'ARTICULO_INSUMO' && d.idProducto === item.idArticuloInsumo;
                  return d.tipo === 'ARTICULO_MANUFACTURADO' && d.idProducto === String(item.idArticuloManufacturado);
                });
                const tieneErroresItem = detalleValidacion?.errores?.length > 0;
                const tieneAdvertenciasItem = !tieneErroresItem && detalleValidacion?.advertencias?.length > 0;

                const keyBase = isPromocion
                  ? `promo-${item.idPromocion || item.promocion?.id || item.id || index}`
                  : isInsumo
                    ? `insumo-${item.idArticuloInsumo}`
                    : `prod-${item.idArticuloManufacturado}`;

                return (
                  <div
                    key={keyBase}
                    className={`flex items-center rounded-xl p-4 shadow-md transition-shadow duration-300 hover:shadow-card-dark ${
                      isPromocion
                        ? 'border border-green-500/30 bg-gradient-to-r from-green-500/10 to-emerald-500/10'
                        : isInsumo
                          ? 'border border-blue-500/30 bg-gradient-to-r from-blue-500/10 to-cyan-500/10'
                          : 'bg-dark-surface'
                    }`}
                  >
                    <div className={`relative mr-4 h-24 w-24 md:h-28 md:w-28`}>
                      <img
                        src={item.urlImagen || '/burga.jpg'}
                        alt={item.denominacion || (isPromocion ? 'Promoción' : 'Imagen de producto')}
                        className={`h-full w-full rounded-lg object-cover ${
                          isPromocion
                            ? 'border-2 border-green-500/50'
                            : 'border-2 border-accent-cyan/50'
                        }`}
                        onError={(e) => (e.currentTarget.src = '/burga.jpg')}
                      />
                      {tieneErroresItem && (
                        <div className="absolute left-1 top-1 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                          STOCK
                        </div>
                      )}
                      {!tieneErroresItem && tieneAdvertenciasItem && (
                        <div className="absolute left-1 top-1 rounded bg-yellow-500 px-1.5 py-0.5 text-[10px] font-bold text-gray-900 shadow">
                          MIN
                        </div>
                      )}
                      {isPromocion && (
                        <div className="absolute -right-2 -top-2 rounded-full bg-green-500 px-2 py-1 text-xs font-bold text-white">
                          🎉 PROMO
                        </div>
                      )}
                      {!isPromocion && isInsumo && (
                        <div className="absolute -right-2 -top-2 rounded-full bg-blue-500 px-2 py-1 text-xs font-bold text-white">
                          🧪 INSUMO
                        </div>
                      )}
                    </div>
                    <div className="flex-grow">
                      <h3 className={`mb-1 text-lg font-semibold md:text-xl ${
                        isPromocion ? 'text-text-dark-primary flex items-center' : 'text-text-dark-primary'
                      }`}>
                        {isPromocion && <FontAwesomeIcon icon={faTag} className="mr-2 text-green-400" />}
                        {item.denominacion || (isInsumo ? 'Insumo' : 'Producto')}
                      </h3>
                      {isPromocion && item.promocion?.detalles && (
                        <p className="mb-2 text-xs text-text-dark-secondary">
                          Incluye:{' '}
                          {item.promocion.detalles
                            .map((d: any) => `${d.cantidad}x ${d.articulo}`)
                            .join(', ')}
                        </p>
                      )}
                      {!isPromocion && !isInsumo && (
                        <p className="mb-2 text-sm text-text-dark-secondary">
                          Tiempo estimado: {item.tiempoEstimadoCocina || 'N/A'} min.
                        </p>
                      )}
                      {isInsumo && (
                        <p className="mb-2 text-xs text-text-dark-secondary">Insumo disponible</p>
                      )}
                      <div className="my-2 flex items-center space-x-3">
                        <Button
                          type="button"
                          callback={() => {
                            if (isPromocion) {
                              const promoId = itemCartData?.idPromocion || item.idPromocion || item.promocion?.id;
                              if (!promoId) return console.error('No promoId para reducir');
                              reduceAmountFromCart({
                                tipo: 'PROMOCION',
                                idPromocion: promoId,
                                cantidad: 1,
                              } as any);
                            } else if (isInsumo) {
                              const insumoId = itemCartData?.idArticuloInsumo || item.idArticuloInsumo;
                              if (!insumoId) return console.error('No insumoId para reducir');
                              reduceAmountFromCart({ tipo: 'INSUMO', idArticuloInsumo: insumoId, cantidad: 1 } as any);
                            } else {
                              const artId = itemCartData?.idArticuloManufacturado || item.idArticuloManufacturado;
                              if (!artId) return console.error('No idArticuloManufacturado para reducir');
                              handleReduceAmountFromCart(String(artId));
                            }
                          }}
                          content={<FontAwesomeIcon icon={faMinus} />}
                          className="aspect-square rounded-md bg-red-600 p-2 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                          title={`Quitar uno de ${item.denominacion}`}
                          disabled={cantidad <= 1}
                        />
                        <span className={`w-8 text-center text-lg font-semibold ${
                          isPromocion ? 'text-green-400' : 'text-accent-cyan'
                        }`}>
                          {cantidad}
                        </span>
                        <Button
                          type="button"
                          callback={() => {
                            if (isPromocion) {
                              const promoId = itemCartData?.idPromocion || item.idPromocion || item.promocion?.id;
                              if (!promoId) return console.error('No promoId para agregar');
                              addToCart({
                                tipo: 'PROMOCION',
                                idPromocion: promoId,
                                cantidad: 1,
                                esPromocion: true,
                                promocion: item.promocion || itemCartData?.promocion,
                                precio: item.promocion?.precio || (itemCartData as any)?.precio || (item as any).precio || (item as any).precioUnitario,
                                precioUnitario: item.promocion?.precio || (itemCartData as any)?.precioUnitario || (item as any).precioUnitario,
                              } as any);
                            } else if (isInsumo) {
                              const insumoId = itemCartData?.idArticuloInsumo || item.idArticuloInsumo;
                              if (!insumoId) return console.error('No insumoId para agregar');
                              addToCart({ tipo: 'INSUMO', idArticuloInsumo: insumoId, cantidad: 1, insumo: item.insumo || item, precioUnitario: item.precioVenta || (item.insumo && item.insumo.precioVenta) } as any);
                            } else {
                              const artId = itemCartData?.idArticuloManufacturado || item.idArticuloManufacturado;
                              if (!artId) return console.error('No idArticuloManufacturado para agregar');
                              handleAddToCart({ ...item, idArticuloManufacturado: artId });
                            }
                          }}
                          content={<FontAwesomeIcon icon={faPlus} />}
                          className="aspect-square rounded-md bg-green-600 p-2 text-white hover:bg-green-700"
                          title={`Agregar uno de ${item.denominacion}`}
                        />
                      </div>
                    </div>
                    <div className="ml-4 flex h-full flex-col items-end justify-between text-right">
                      {(() => {
                        // Fallback robusto para asegurar precio correcto en UI
                        const unitPrice = isPromocion
                          ? (Number((item as any).precio) || Number((itemCartData as any)?.precio) || Number((item.promocion as any)?.precio) || Number((item as any).precioUnitario) || Number((itemCartData as any)?.precioUnitario) || 0)
                          : isInsumo
                            ? (Number((item as any).precioUnitario) || Number(item.insumo?.precioVenta) || Number((item as any).precio) || Number((itemCartData as any)?.precio) || 0)
                            : (Number((item as any).precioVenta) || Number((item as any).precio) || Number((itemCartData as any)?.precio) || Number(item.producto?.precioVenta) || 0);
                        return (
                          <p className={`text-xl font-bold md:text-2xl ${
                            isPromocion ? 'text-green-400' : 'text-accent-cyan'
                          }`}>
                            ${ (unitPrice * cantidad).toFixed(2) }
                          </p>
                        );
                      })()}
                      <Button
                        type="button"
                        callback={() => {
                          if (isPromocion) {
                            const promoId = itemCartData?.idPromocion || item.idPromocion || item.promocion?.id;
                            if (!promoId) return console.error('No promoId para eliminar');
                            removeFromCart({ tipo: 'PROMOCION', idPromocion: promoId } as any);
                          } else if (isInsumo) {
                            const insumoId = itemCartData?.idArticuloInsumo || item.idArticuloInsumo;
                            if (!insumoId) return console.error('No insumoId para eliminar');
                            removeFromCart({ tipo: 'INSUMO', idArticuloInsumo: insumoId } as any);
                          } else {
                            const artId = itemCartData?.idArticuloManufacturado || item.idArticuloManufacturado;
                            if (!artId) return console.error('No idArticuloManufacturado para eliminar');
                            handleRemoveFromCart(String(artId));
                          }
                        }}
                        content={<FontAwesomeIcon icon={faTrashCan} className="text-sm" />}
                        className="rounded-md bg-gray-700 p-1.5 text-white transition-colors hover:bg-red-600 hover:text-red-400"
                        title={`Eliminar ${item.denominacion} del carrito`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-8 rounded-xl bg-dark-surface p-6 shadow-card-dark">
                <h2 className="mb-5 flex items-center border-b border-border-dark-subtle pb-3 font-display text-2xl text-accent-cyan">
                  <FontAwesomeIcon icon={faListCheck} className="mr-3" />
                  Resumen Cyber-Pedido
                </h2>
                <div className="text-md mb-6 space-y-3">
                  <div className="flex justify-between">
                    <span className="text-text-dark-secondary">Subtotal:</span>
                    <span className="font-semibold text-text-dark-primary">
                      ${calcularSubtotal(cartItems, cart).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border-dark-subtle pt-3 text-lg">
                    <span className="font-semibold text-text-dark-secondary">Total:</span>
                    <span className="text-xl font-bold text-accent-magenta">
                      ${totalCalculado.toFixed(2)}
                    </span>
                  </div>
                </div>

                {validacionCarrito && (
                  <div className="mb-4 space-y-3">
                    {erroresCarrito.length > 0 && (
                      <div className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                        <p className="mb-1 font-semibold">Errores de Stock</p>
                        <ul className="list-inside list-disc space-y-1">
                          {erroresCarrito.map((e, i) => (
                            <li key={i}>{e}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {erroresCarrito.length === 0 && advertenciasCarrito.length > 0 && (
                      <div className="rounded-md border border-yellow-500/40 bg-yellow-500/10 p-3 text-xs text-yellow-300">
                        <p className="mb-1 font-semibold">Advertencias</p>
                        <ul className="list-inside list-disc space-y-1">
                          {advertenciasCarrito.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                        <p className="mt-1 opacity-70">Puedes continuar; el stock quedará debajo del mínimo.</p>
                      </div>
                    )}
                    {/* Botón para modal de detalle completo */}
                    <ValidacionCarritoModal validacion={validacionCarrito} />
                  </div>
                )}

                {/* Debug: Mostrar estado de validación */}
                {process.env.NODE_ENV === 'development' && false && (
                  <div className="mb-4 rounded-md border border-blue-500/40 bg-blue-500/10 p-3 text-xs text-blue-300">
                    <p className="mb-1 font-semibold">🔍 Debug - Estado de Validación</p>
                    <div className="space-y-1">
                      <p>• Validación válida: {validacionCarrito?.esValido ? '✅' : '❌'}</p>
                      <p>• Errores: {erroresCarrito.length}</p>
                      <p>• Advertencias: {advertenciasCarrito.length}</p>
                      <p>• Domicilio ID: {informacionPedido.idDomicilioEntrega || 'null'}</p>
                      <p>• Domicilio válido: {(informacionPedido.idDomicilioEntrega && typeof informacionPedido.idDomicilioEntrega === 'string' && (informacionPedido.idDomicilioEntrega as string).length > 0) ? '✅' : '❌'}</p>
                      <p>• Domicilios disponibles: {domicilios.length}</p>
                      <p>• Tipo envío: {informacionPedido.tipoEnvio}</p>
                      {erroresCarrito.length > 0 && (
                        <div className="mt-2">
                          <p className="font-semibold">Errores específicos:</p>
                          <ul className="list-inside list-disc">
                            {erroresCarrito.map((e, i) => (
                              <li key={i}>{e}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {!stockOk && productosSinStock.length > 0 && (
                  <div className="mb-4 rounded-lg border border-accent-magenta/30 bg-accent-magenta/10 p-3 text-sm text-accent-magenta">
                    <p className="mb-1 flex items-center font-semibold">
                      <FontAwesomeIcon icon={faInfoCircle} className="mr-2" />
                      ��Atención!
                    </p>
                    <ul className="list-inside list-disc pl-5 text-xs">
                      {productosSinStock.map((nombre) => (
                        <li key={nombre}>{nombre} sin stock</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs">Ajusta tu pedido o consulta disponibilidad.</p>
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="mb-2.5 text-lg font-semibold text-text-dark-primary">
                    Modo de Entrega
                  </h3>
                  <div className="flex space-x-3">
                    <Button
                      type="button"
                      content={
                        <div className="flex items-center justify-center">
                          <FontAwesomeIcon
                            icon={faMotorcycle}
                            className={`mr-2 transition-all duration-300 ${
                              informacionPedido.tipoEnvio === 'DELIVERY'
                                ? 'text-blue-600'
                                : 'text-gray-500'
                            }`}
                          />
                          <span
                            className={`font-medium ${
                              informacionPedido.tipoEnvio === 'DELIVERY'
                                ? 'text-blue-600'
                                : 'text-gray-500'
                            }`}
                          >
                            Delivery
                          </span>
                        </div>
                      }
                      callback={() =>
                        setInformacionPedido((prev) => ({ ...prev, tipoEnvio: 'DELIVERY' }))
                      }
                      className={`w-full rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                        informacionPedido.tipoEnvio === 'DELIVERY'
                          ? 'border border-gray-700 bg-gray-900 text-white'
                          : 'border border-gray-300 bg-white text-blue-600 hover:bg-gray-50'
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
                              informacionPedido.tipoEnvio === 'TAKE_AWAY'
                                ? 'text-blue-600'
                                : 'text-gray-500'
                            }`}
                          />
                          <span
                            className={`font-medium ${
                              informacionPedido.tipoEnvio === 'TAKE_AWAY'
                                ? 'text-blue-600'
                                : 'text-gray-500'
                            }`}
                          >
                            Retiro
                          </span>
                        </div>
                      }
                      callback={() =>
                        setInformacionPedido((prev) => ({
                          ...prev,
                          tipoEnvio: 'TAKE_AWAY',
                          idDomicilioEntrega: null,
                        }))
                      }
                      className={`w-full rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                        informacionPedido.tipoEnvio === 'TAKE_AWAY'
                          ? 'border border-gray-700 bg-gray-900 text-white'
                          : 'border border-gray-300 bg-white text-blue-600 hover:bg-gray-50'
                      }`}
                      title="Retiro en local"
                    />
                  </div>
                </div>

                {informacionPedido.tipoEnvio === CartConstants.DELIVERY && (
                  <div className="mb-6">
                    <h3 className="mb-2.5 text-lg font-semibold text-text-dark-primary">
                      Destino de Entrega Quantum
                    </h3>
                    {isAuthenticated ? (
                      <>
                        {domicilios.length > 0 && !mostrarFormulario && (
                          <select
                            value={
                              informacionPedido.idDomicilioEntrega != null
                                ? informacionPedido.idDomicilioEntrega
                                : ''
                            }
                            onChange={(e) => {
                              const selectedId = e.target.value;
                              console.log('🏠 Domicilio seleccionado:', selectedId);
                              
                              if (selectedId === 'nuevo') {
                                setInformacionPedido((prev) => ({
                                  ...prev,
                                  idDomicilioEntrega: null,
                                }));
                                setMostrarFormulario(true);
                              } else if (selectedId === '') {
                                setInformacionPedido((prev) => ({
                                  ...prev,
                                  idDomicilioEntrega: null,
                                }));
                                setMostrarFormulario(false);
                              } else {
                                // Validar que sea un UUID válido (string con longitud > 0)
                                if (selectedId && selectedId.length > 0) {
                                  console.log('🏠 Estableciendo domicilio válido:', selectedId);
                                  setInformacionPedido((prev) => ({
                                    ...prev,
                                    idDomicilioEntrega: selectedId as string,
                                  }));
                                } else {
                                  console.warn('🏠 ID de domicilio inválido:', selectedId);
                                  setInformacionPedido((prev) => ({
                                    ...prev,
                                    idDomicilioEntrega: null,
                                  }));
                                }
                                setMostrarFormulario(false);
                              }
                            }}
                            className="w-full appearance-none rounded-lg border-2 border-gray-600 bg-gray-800 bg-right bg-no-repeat px-4 py-3 pr-8 text-white shadow-md transition-colors duration-300 hover:bg-gray-700 focus:border-accent-cyan focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                            style={{
                              backgroundImage: `url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22/%3E%3C/svg%3E')`,
                              backgroundSize: '0.8em',
                              backgroundPosition: 'right 0.75rem center',
                            }}
                          >
                            <option value="" disabled className="bg-gray-800 text-gray-400">
                              Selecciona tu base...
                            </option>
                            {domicilios.map((dom, index) => (
                              <option
                                key={`domicilio-${dom.id || index}`}
                                value={dom.id!.toString()}
                                className="bg-gray-800 text-white"
                              >
                                {`${dom.calle} ${dom.numero}, ${dom.localidad}`}
                              </option>
                            ))}
                            <option
                              value="nuevo"
                              className="bg-gray-800 font-semibold text-accent-cyan"
                            >
                              + Agregar nueva dirección CyberPunk
                            </option>
                          </select>
                        )}
                        {(domicilios.length === 0 || mostrarFormulario) && (
                          <div
                            className={`mt-3 ${
                              domicilios.length > 0 && mostrarFormulario
                                ? 'border-t border-border-dark-subtle pt-4'
                                : ''
                            }`}
                          >
                            <DomicilioSimpleForm
                              onSuccess={(nuevoDomicilio: Domicilio) => {
                                setDomicilios((prev) => [...prev, nuevoDomicilio]);
                                setInformacionPedido((prev) => ({
                                  ...prev,
                                  idDomicilioEntrega: nuevoDomicilio.id as string,
                                }));
                                setMostrarFormulario(false);
                              }}
                              onCancel={() => setMostrarFormulario(false)}
                            />
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="bg-dark-input/30 mt-3 rounded-lg p-4 text-center">
                        <p className="mb-3 text-sm text-text-dark-secondary">
                          <FontAwesomeIcon icon={faUserCircle} className="mr-2 text-accent-cyan" />
                          Inicia sesión o regístrate para gestionar tus direcciones.
                        </p>
                        <Button
                          type="button"
                          content="Iniciar Sesión / Registrarse"
                          callback={() => loginWithRedirect({ appState: { returnTo: '/Carrito' } })}
                          className="rounded-lg bg-accent-magenta px-4 py-2 text-sm font-semibold text-white hover:bg-accent-magenta-hover"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-8 space-y-4">
                  {preferenceId ? (
                    <div className="bg-dark-input rounded-lg p-4 shadow-inner">
                      <p className="mb-3 text-center text-sm text-text-dark-secondary">
                        Tu pago con Mercado Pago está listo. Haz clic abajo para completar.
                      </p>
                      <Wallet
                        initialization={{ preferenceId: preferenceId, redirectMode: 'blank' }}
                        customization={{ texts: { valueProp: 'smart_option' } }}
                      />
                      <Button
                        type="button"
                        content="Cancelar Pago MP y Volver"
                        callback={() => setPreferenceId(null)}
                        className="bg-dark-hover hover:bg-dark-input mt-3 w-full rounded-lg px-4 py-2.5 font-medium text-text-dark-secondary transition-colors"
                      />
                    </div>
                  ) : (
                    <>
                      <Button
                        type="button"
                        content={
                          isLoadingMP ? (
                            <span className="flex items-center justify-center">
                              <FontAwesomeIcon icon={faSpinner} className="mr-2 animate-spin" />{' '}
                              Conectando...
                            </span>
                          ) : (
                            'Pagar con Mercado Pago'
                          )
                        }
                        callback={handleMercadoPago}
                        className="flex w-full items-center justify-center rounded-lg bg-sky-500 px-6 py-3 text-lg font-bold text-white transition-all hover:bg-sky-600 disabled:cursor-not-allowed disabled:bg-sky-500/50"
                        title="Pagar usando Mercado Pago"
                        disabled={
                          isLoadingMP ||
                          isSubmittingOrder ||
                          cartItems.length === 0 ||
                          (validacionCarrito && !validacionCarrito.esValido) ||
                          erroresCarrito.length > 0
                        }
                      />
                      
                      {/* Nuevo botón para Mercado Pago con DELIVERY */}
                      {informacionPedido.tipoEnvio === 'DELIVERY' && (
                        <Button
                          type="button"
                          content={
                            isSubmittingOrder ? (
                              <span className="flex items-center justify-center">
                                <FontAwesomeIcon icon={faSpinner} className="mr-2 animate-spin" />{' '}
                                Procesando...
                              </span>
                            ) : (
                              'Confirmar Pedido (Mercado Pago + Delivery)'
                            )
                          }
                          callback={handleCrearPedidoMercadoPagoDelivery}
                          className="flex w-full items-center justify-center rounded-lg bg-purple-600 px-6 py-3 text-lg font-bold text-white transition-all duration-300 hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-gray-600 disabled:text-gray-300 disabled:opacity-60 disabled:shadow-none disabled:hover:bg-gray-600"
                          title="Confirmar pedido con Mercado Pago y envío a domicilio"
                          disabled={
                            isLoadingMP ||
                            isSubmittingOrder ||
                            cartItems.length === 0 ||
                            !informacionPedido.idDomicilioEntrega ||
                            (validacionCarrito && !validacionCarrito.esValido) ||
                            erroresCarrito.length > 0
                          }
                        />
                      )}
                      
                      <Button
                        type="button"
                        content={
                          isSubmittingOrder ? (
                            <span className="flex items-center justify-center">
                              <FontAwesomeIcon icon={faSpinner} className="mr-2 animate-spin" />{' '}
                              Procesando...
                            </span>
                          ) : (
                            'Confirmar Pedido (Efectivo)'
                          )
                        }
                        callback={handleCrearPedido}
                        className="flex w-full items-center justify-center rounded-lg bg-emerald-500 px-6 py-3 text-lg font-bold text-white transition-all duration-300 hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-gray-600 disabled:text-gray-300 disabled:opacity-60 disabled:shadow-none disabled:hover:bg-gray-600"
                        title={(() => {
                          const r = razonesDeshabilitadoConfirmar();
                          if (!r.length) return 'Confirmar el pedido y pagar en efectivo';
                          return 'No disponible: ' + r.join(', ');
                        })()}
                        disabled={
                          isLoadingMP ||
                          isSubmittingOrder ||
                          cartItems.length === 0 ||
                          informacionPedido.tipoEnvio === 'DELIVERY' ||
                          (validacionCarrito && !validacionCarrito.esValido) ||
                          erroresCarrito.length > 0
                        }
                      />
                    </>
                  )}
                </div>
                {!isAuthenticated && cart.length > 0 && (
                  <p className="text-text-dark-tertiary mt-6 text-center text-xs">
                    <FontAwesomeIcon icon={faUserCircle} className="mr-1 text-accent-cyan" />
                    Para completar tu pedido,{' '}
                    <button
                      onClick={() => loginWithRedirect({ appState: { returnTo: '/Carrito' } })}
                      className="underline hover:text-accent-cyan"
                    >
                      inicia sesión
                    </button>{' '}
                    o{' '}
                    <button
                      onClick={() =>
                        loginWithRedirect({
                          authorizationParams: { screen_hint: 'signup' } as any,
                          appState: { returnTo: '/Carrito' },
                        })
                      }
                      className="underline hover:text-accent-cyan"
                    >
                      regístrate
                    </button>
                    .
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
