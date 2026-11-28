import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';
import { getPedidoCompleto } from '../../API/Requests/PlanillaRequests/PedidoRequests';
import { DetalleProducto } from '../../Interfaces/ABM/DetalleProducto';
import { PedidoCompleto } from '../../Interfaces/ClientSide/PedidoCompleto';
import CartConstants from '../../Utils/Constants/CartConstants';
import { getDetalles as getDetallesProducto } from '../../API/Requests/ProductoRequests/DetalleProductoRequests';
import { formatearFecha } from '../../Utils/DateUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faUserCircle, faMapMarkedAlt, faClipboardList, faBoxOpen, faTruck, faCheckCircle, faTimesCircle, faHourglassHalf, faQuestionCircle, faShoppingBag, faUtensils } from '@fortawesome/free-solid-svg-icons';

export const DetallePedidoView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pedidoCompleto, setPedidoCompleto] = useState<PedidoCompleto | null>(null);
  const [detallesProducto, setDetalleProducto] = useState<DetalleProducto[][]>([]);
  const [loading, setLoading] = useState(true);

  const getRegisterData = async () => {
    if (!id) {
      notify('ID de pedido no disponible', 'error');
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Llamada única al nuevo endpoint para obtener todos los datos del pedido
      const pedidoData = await getPedidoCompleto(id);
      
      if (!pedidoData) {
        throw new Error('No se pudo obtener la información del pedido');
      }
      
      // Adaptación de la estructura API a la estructura PedidoCompleto
      const pedidoAdaptado: PedidoCompleto = {
        ...pedidoData,
        fechaAlta: pedidoData.fechaPedido || pedidoData.fechaAlta,
        detalles: pedidoData.detalles || [],
        // Asegurar consistencia en tipos de datos para evitar problemas de renderizado
        total: typeof pedidoData.total === 'string' ? parseFloat(pedidoData.total) : (typeof pedidoData.total === 'number' ? pedidoData.total : 0),
        totalCosto: typeof pedidoData.totalCosto === 'string' ? parseFloat(pedidoData.totalCosto) : (typeof pedidoData.totalCosto === 'number' ? pedidoData.totalCosto : 0),
        // El domicilio ya debería venir completo desde el backend
        domicilioEntrega: pedidoData.domicilioEntrega || null,
        cliente: pedidoData.cliente || undefined,
        estado: pedidoData.estado || 'PENDIENTE',
        tipoEnvio: pedidoData.tipoEnvio || CartConstants.DELIVERY,
        formaPago: pedidoData.formaPago || 'NO_ESPECIFICADO'
      };

      // Si el domicilio existe, agregar dirección completa formateada para mejor visualización
      if (pedidoAdaptado.domicilioEntrega) {
        const { calle, numero, localidad, codigoPostal, pisoDpto, numeroDpto } = pedidoAdaptado.domicilioEntrega;
        let direccionCompleta = `${calle} ${numero || ''}`;
        if (pisoDpto || numeroDpto) {
          direccionCompleta += `, Piso ${pisoDpto || ''} ${numeroDpto ? `Depto ${numeroDpto}` : ''}`.trim();
        }
        direccionCompleta += `, ${localidad}, CP ${codigoPostal}`;
        pedidoAdaptado.domicilioEntrega.direccionCompleta = direccionCompleta.trim();
      }
      
      // Logging temporal para desarrollo - verificar qué datos llegan del backend
      if (process.env.NODE_ENV === 'development') {
        console.log('=== DEBUG: Datos del backend ===');
        console.log('Pedido original del backend:', pedidoData);
        console.log('Tipo de envío:', pedidoAdaptado.tipoEnvio);
        console.log('Domicilio de entrega:', pedidoAdaptado.domicilioEntrega);
        console.log('Cliente:', pedidoAdaptado.cliente);
        console.log('================================');
      }

      setPedidoCompleto(pedidoAdaptado);
      
      // Solo si hay detalles, cargamos la información de ingredientes
      if (pedidoAdaptado.detalles && pedidoAdaptado.detalles.length > 0) {
        await getArticulosInsumos(pedidoAdaptado.detalles);
        notify('Pedido cargado correctamente', 'success');
      } else {
        console.warn('No se encontraron detalles para este pedido');
        notify('No se encontraron detalles para este pedido', 'warning');
      }
    } catch (err) {
      console.error('Error al cargar el pedido:', err);
      notify(
        'Error al cargar el pedido: ' +
          (err instanceof Error ? err.message : String(err)),
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const getArticulosInsumos = async (detalles: NonNullable<PedidoCompleto['detalles']>) => {
    try {
      if (!detalles || detalles.length === 0) {
        console.warn('No hay detalles de pedido para cargar ingredientes');
        setDetalleProducto([]);
        return;
      }

      // El token de acceso ya no es necesario con el nuevo endpoint
      let errores = 0;
      
      const promises = detalles.map(async (detalle) => {
        // Verificar si es un artículo manufacturado (sólo estos tienen ingredientes)
        const idArticulo = detalle.articuloManufacturado?.id;
        
        if (!idArticulo) {
          return [];
        }
        
        try {
          const idUsado = idArticulo;
          const response = await getDetallesProducto({
            id: idUsado,
          });
          return response || [];
        } catch (error) {
          console.error(`Error al obtener ingredientes para artículo ${idArticulo}:`, error);
          errores++;
          return [];
        }
      });
      
      const resultados = await Promise.all(promises);
      
      // Agregar mensaje solo si hubo errores pero no para todos los items
      if (errores > 0 && errores < detalles.length) {
        notify(`Algunos ingredientes (${errores}) no pudieron cargarse correctamente`, 'warning');
      } else if (errores === detalles.length && detalles.length > 0) {
        notify('No se pudieron cargar los ingredientes', 'error');
      }
      
      setDetalleProducto(resultados);
    } catch (err) {
      console.error('Error general al cargar ingredientes:', err);
      notify('Error al cargar información de ingredientes', 'error');
      setDetalleProducto([]);
    }
  };

  // Función para obtener colores según el estado del pedido
  const getStatusStyle = (estado?: string | null): { icon: any; color: string; bgColor: string; label: string } => {
    if (!estado) return { icon: faQuestionCircle, color: 'text-text-dark-secondary', bgColor: 'bg-dark-input', label: 'Desconocido' };
    
    // Normalizar el estado (eliminar espacios y convertir a mayúsculas)
    const estadoNorm = estado.trim().toUpperCase().replace(/\s+/g, '_');
    
    switch (estadoNorm) {
      case 'PAGADO':
        return { icon: faCheckCircle, color: 'text-accent-cyan', bgColor: 'bg-accent-cyan/10', label: 'Pagado' };
      case 'PENDIENTE_PAGO':
      case 'PENDIENTE':
        return { icon: faHourglassHalf, color: 'text-yellow-400', bgColor: 'bg-yellow-400/10', label: 'Pendiente de Pago' };
      case 'PREPARACION':
      case 'EN_PREPARACION':
        return { icon: faUtensils, color: 'text-blue-400', bgColor: 'bg-blue-400/10', label: 'En Preparación' };
      case 'PENDIENTE_ENTREGA':
        return { icon: faBoxOpen, color: 'text-purple-400', bgColor: 'bg-purple-400/10', label: 'Pendiente Entrega' };
      case 'EN_CAMINO':
        return { icon: faTruck, color: 'text-indigo-400', bgColor: 'bg-indigo-400/10', label: 'En Camino' };
      case 'COMPLETADO':
      case 'ENTREGADO':
        return { icon: faCheckCircle, color: 'text-green-400', bgColor: 'bg-green-400/10', label: 'Entregado' };
      case 'CANCELADO':
        return { icon: faTimesCircle, color: 'text-accent-magenta', bgColor: 'bg-accent-magenta/10', label: 'Cancelado' };
      default:
        return { icon: faQuestionCircle, color: 'text-text-dark-secondary', bgColor: 'bg-dark-input', label: estado };
    }
  };

  // Cargar datos cuando se monta el componente
  // Efecto para verificar si necesitamos cargar ingredientes cuando se cargan los detalles del pedido
  useEffect(() => {
    if (pedidoCompleto) {
      // Si tenemos detalles pero no ingredientes, intentar cargarlos
      if (pedidoCompleto.detalles?.length && 
          (!detallesProducto || detallesProducto.length === 0)) {
        getArticulosInsumos(pedidoCompleto.detalles);
      }
    }
  }, [pedidoCompleto]);

  // Cargar datos cuando se monta el componente
  useEffect(() => {
    getRegisterData();
  }, [id]); // Recargar cuando cambia el ID

  if (loading) {
    return <Loader texto="Cargando detalles del pedido CyberChic..." />;
  }

  if (!pedidoCompleto) {
    return (
      <div className="bg-dark-primary min-h-screen flex flex-col items-center justify-center text-center p-8">
        <FontAwesomeIcon icon={faQuestionCircle} className="text-accent-magenta text-6xl mb-6" />
        <h2 className="text-3xl font-display text-text-dark-primary mb-3">Pedido No Encontrado</h2>
        <p className="text-text-dark-secondary mb-6 max-w-md">
          No pudimos encontrar los detalles para el ID de pedido proporcionado. 
          Verifica que el ID sea correcto o contacta a soporte.
        </p>
        <Button 
          type="button"
          content="Volver a Pedidos" 
          callback={() => navigate('/employee/pedidos')} 
          className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-6 rounded-lg shadow-md"
        />
      </div>
    );
  }

  const { 
    id: pedidoId, 
    fechaAlta, 
    estado,
    tipoEnvio, 
    formaPago, 
    total, 
    cliente, 
    domicilioEntrega, 
    detalles: detallesPedido 
  } = pedidoCompleto;

  const statusInfo = getStatusStyle(estado);

  return (
    <div className="bg-dark-primary min-h-screen py-8 px-4 md:px-6 lg:px-8 font-body">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6 flex justify-start">
          <Button 
            type="button"
            callback={() => navigate(-1)} 
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver</>}
            className="bg-dark-surface hover:bg-dark-hover text-text-dark-secondary font-medium py-2 px-4 rounded-lg shadow-sm hover:shadow-card-dark transition-all"
          />
        </div>

        <header className="mb-8 p-6 bg-dark-surface shadow-card-dark rounded-xl">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-display text-accent-cyan mb-1">
                Detalle del Pedido #{pedidoId}
              </h1>
              <p className="text-sm text-text-dark-secondary">
                {fechaAlta ? formatearFecha(fechaAlta) : 'Fecha no disponible'}
              </p>
            </div>
            <div className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold ${statusInfo.bgColor} ${statusInfo.color}`}>
              <FontAwesomeIcon icon={statusInfo.icon} className="mr-2" />
              {statusInfo.label}
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-4 text-sm border-t border-border-dark-subtle pt-4">
            <div>
              <p className="text-text-dark-tertiary font-medium">Tipo Envío:</p>
              <p className="text-text-dark-secondary font-semibold">
                {tipoEnvio === CartConstants.DELIVERY ? 'Delivery 🚚' : 
                 tipoEnvio === CartConstants.RETIRO_EN_LOCAL ? 'Retiro en Local 🏪' : 
                 tipoEnvio || 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-text-dark-tertiary font-medium">Forma Pago:</p>
              <p className="text-text-dark-secondary font-semibold">{formaPago || 'N/A'}</p>
            </div>
            <div className="col-span-2 md:col-span-1">
              <p className="text-text-dark-tertiary font-medium">Total Pedido:</p>
              <p className="text-accent-magenta text-lg font-bold">
                ${typeof total === 'number' ? total.toFixed(2) : (total ? Number(total).toFixed(2) : '0.00')}
              </p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Columna de Cliente y Domicilio */} 
          <div className="lg:col-span-1 space-y-8">
            {cliente && (cliente.nombre || cliente.apellido) && (
              <section className="p-6 bg-dark-surface shadow-card-dark rounded-xl">
                <h2 className="text-xl font-display text-accent-magenta mb-4 flex items-center">
                  <FontAwesomeIcon icon={faUserCircle} className="mr-2" /> Cliente CyberChic
                </h2>
                <div className="space-y-1 text-sm">
                  <p><strong className="text-text-dark-secondary">Nombre:</strong> <span className="text-text-dark-primary">{cliente.nombre} {cliente.apellido}</span></p>
                  {cliente.email && <p><strong className="text-text-dark-secondary">Email:</strong> <span className="text-text-dark-primary">{cliente.email}</span></p>}
                  {cliente.telefono && <p><strong className="text-text-dark-secondary">Teléfono:</strong> <span className="text-text-dark-primary">{cliente.telefono}</span></p>}
                </div>
              </section>
            )}

            {tipoEnvio === CartConstants.DELIVERY && (
              <section className="p-6 bg-dark-surface shadow-card-dark rounded-xl">
                <h2 className="text-xl font-display text-accent-magenta mb-4 flex items-center">
                  <FontAwesomeIcon icon={faMapMarkedAlt} className="mr-2" /> Dirección de Entrega
                </h2>
                {domicilioEntrega ? (
                  <div className="space-y-2 text-sm">
                    <p className="text-text-dark-primary font-medium">
                      {domicilioEntrega.direccionCompleta || `${domicilioEntrega.calle} ${domicilioEntrega.numero || ''}, ${domicilioEntrega.localidad}`}
                    </p>
                    {(domicilioEntrega.pisoDpto || domicilioEntrega.numeroDpto) && (
                      <p className="text-text-dark-secondary">
                        {domicilioEntrega.pisoDpto && `Piso: ${domicilioEntrega.pisoDpto}`}
                        {domicilioEntrega.pisoDpto && domicilioEntrega.numeroDpto && ' - '}
                        {domicilioEntrega.numeroDpto && `Depto: ${domicilioEntrega.numeroDpto}`}
                      </p>
                    )}
                    <p className="text-text-dark-secondary">
                      <strong>Código Postal:</strong> {domicilioEntrega.codigoPostal || 'No especificado'}
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <FontAwesomeIcon icon={faMapMarkedAlt} className="text-accent-magenta text-3xl mb-2" />
                    <p className="text-text-dark-secondary">
                      Pedido de delivery sin dirección asociada
                    </p>
                    <p className="text-text-dark-tertiary text-xs mt-1">
                      Contactar al cliente para confirmar la dirección
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* Información de la Sucursal */}
            {pedidoCompleto.sucursal && (
              <section className="p-6 bg-dark-surface shadow-card-dark rounded-xl">
                <h2 className="text-xl font-display text-accent-magenta mb-4 flex items-center">
                  <FontAwesomeIcon icon={faMapMarkedAlt} className="mr-2" /> Información de la Sucursal
                </h2>
                <div className="space-y-2 text-sm">
                  <p><strong className="text-text-dark-secondary">Sucursal:</strong> <span className="text-text-dark-primary">{pedidoCompleto.sucursal.nombre}</span></p>
                  <p><strong className="text-text-dark-secondary">Horario:</strong> <span className="text-text-dark-primary">{pedidoCompleto.sucursal.horarioApertura} - {pedidoCompleto.sucursal.horarioCierre}</span></p>
                  {pedidoCompleto.sucursal.domicilio && (
                    <div>
                      <strong className="text-text-dark-secondary">Dirección:</strong>
                      <p className="text-text-dark-primary">
                        {pedidoCompleto.sucursal.domicilio.calle} {pedidoCompleto.sucursal.domicilio.numero}
                        {pedidoCompleto.sucursal.domicilio.localidad && `, ${pedidoCompleto.sucursal.domicilio.localidad}`}
                        {pedidoCompleto.sucursal.domicilio.codigoPostal && ` (CP: ${pedidoCompleto.sucursal.domicilio.codigoPostal})`}
                      </p>
                    </div>
                  )}
                  {pedidoCompleto.sucursal.empresa && (
                    <p><strong className="text-text-dark-secondary">Empresa:</strong> <span className="text-text-dark-primary">{pedidoCompleto.sucursal.empresa.nombre}</span></p>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Columna de Detalles del Pedido */} 
          <div className="lg:col-span-2">
            <section className="p-6 bg-dark-surface shadow-card-dark rounded-xl">
              <h2 className="text-xl font-display text-accent-cyan mb-5 flex items-center">
                <FontAwesomeIcon icon={faClipboardList} className="mr-2" /> Artículos del Pedido
              </h2>
              {detallesPedido && detallesPedido.length > 0 ? (
                <ul className="space-y-5">
                  {detallesPedido.map((detalle, index) => {
                    // Detectar el tipo de producto
                    const esPromocion = detalle.promocion || detalle.tipoProducto === 'PROMOCION';
                    const esInsumo = detalle.articuloInsumo || detalle.tipoProducto === 'ARTICULO_INSUMO';
                    const esArticuloManufacturado = detalle.articuloManufacturado || detalle.tipoProducto === 'ARTICULO_MANUFACTURADO';
                    
                    // Extraer información del producto
                    let nombreProducto = 'Producto Desconocido';
                    let precioUnitario = 0;
                    let tipoTexto = '';
                    let colorTipo = 'text-text-dark-secondary';
                    
                    if (esPromocion) {
                      nombreProducto = detalle.promocion?.denominacion || 'Promoción';
                      precioUnitario = detalle.promocion?.precioPromocional || 0;
                      tipoTexto = '🎉 Promoción';
                      colorTipo = 'text-red-500';
                    } else if (esInsumo) {
                      nombreProducto = detalle.articuloInsumo?.denominacion || 'Insumo';
                      precioUnitario = detalle.articuloInsumo?.precioVenta || detalle.articuloInsumo?.precioCompra || 0;
                      tipoTexto = '📦 Insumo';
                      colorTipo = 'text-blue-500';
                    } else if (esArticuloManufacturado) {
                      nombreProducto = detalle.articuloManufacturado?.denominacion || 'Producto';
                      precioUnitario = detalle.articuloManufacturado?.precioVenta || 0;
                      tipoTexto = '🍽️ Producto';
                      colorTipo = 'text-accent-cyan';
                    }
                    
                    // Calcular precio unitario si no está disponible
                    if (precioUnitario === 0 && detalle.subtotal && detalle.cantidad) {
                      precioUnitario = Number(detalle.subtotal) / detalle.cantidad;
                    }
                    
                    return (
                      <li key={detalle.id || index} className="py-4 border-b border-border-dark-subtle last:border-b-0">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h3 className="text-lg font-semibold text-text-dark-primary mb-1">
                              {nombreProducto}
                            </h3>
                            <div className="space-y-1">
                              <p className="text-sm text-text-dark-secondary">
                                Cantidad: {detalle.cantidad} x ${precioUnitario.toFixed(2)}
                              </p>
                              <p className={`text-xs font-medium ${colorTipo}`}>
                                {tipoTexto}
                              </p>
                            </div>
                          </div>
                          <p className="text-md font-semibold text-accent-cyan whitespace-nowrap">
                            ${detalle.subtotal ? Number(detalle.subtotal).toFixed(2) : '0.00'}
                          </p>
                        </div>
                        
                        {/* Mostrar ingredientes solo para artículos manufacturados */} 
                        {esArticuloManufacturado && detallesProducto[index] && detallesProducto[index].length > 0 && (
                          <div className="mt-3 pl-4 border-l-2 border-accent-magenta/30">
                            <h4 className="text-sm font-semibold text-accent-magenta mb-1.5">Ingredientes CyberCore:</h4>
                            <ul className="list-disc list-inside space-y-0.5">
                              {detallesProducto[index].map(ing => (
                                <li key={ing.id} className="text-xs text-text-dark-secondary">
                                  {ing.articuloInsumo?.denominacion} - {ing.cantidad} {ing.unidadMedida?.abreviatura || 'un.'}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {/* Información adicional para promociones */}
                        {esPromocion && (
                          <div className="mt-3 pl-4 border-l-2 border-red-300">
                            <h4 className="text-sm font-semibold text-red-500 mb-1.5">Promoción Especial:</h4>
                            <p className="text-xs text-gray-600">
                              Esta es una promoción con precio especial aplicado
                            </p>
                          </div>
                        )}
                        
                        {/* Información adicional para insumos */}
                        {esInsumo && (
                          <div className="mt-3 pl-4 border-l-2 border-blue-300">
                            <h4 className="text-sm font-semibold text-blue-500 mb-1.5">Venta Directa de Insumo:</h4>
                            <p className="text-xs text-gray-600">
                              Producto vendido directamente como insumo
                            </p>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-center text-text-dark-secondary py-8">
                  <FontAwesomeIcon icon={faShoppingBag} className="text-3xl mb-3" /> <br/>
                  Este pedido no contiene artículos.
                </p>
              )}
            </section>
          </div>
        </div>
        
        {/* Opcional: Botón para generar factura si el rol es cajero 
        {userRole === employeeRoles.CAJERO && estadoPedido === 'COMPLETADO' && (
            <div className="mt-8 text-center">
                <Button content="Generar Factura" className="..." />
            </div>
        )}
        */}

      </div>
      <ToastAlert />
    </div>
  );
};
