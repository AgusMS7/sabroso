import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { EstadoPedido } from '../../../Interfaces/ABM/Pedido';
import { PedidoCompletoDto } from '../../../Interfaces/ClientSide/PedidoCompletoDto';
import { backend_url } from '../../../Utils/ConstUtils';
import { apiService } from '../../../API/Services/ApiService';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faUserCircle,
  faMapMarkerAlt,
  faCalendarAlt,
  faClock,
  faMoneyBillWave,
  faBoxOpen,
  faTruck,
  faReceipt,
  faTimesCircle,
  faHourglassHalf,
  faCheckCircle,
  faBan,
  faTag,
  faCog,
  faBuilding
} from '@fortawesome/free-solid-svg-icons';
import { formatearSoloFecha, formatearHora } from '../../../Utils/DateUtils';
import { notify, ToastAlert } from '../../Toast/ToastAlert';

// Funciones helper para iconos y clases de estado

export const PedidoDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pedido, setPedido] = useState<PedidoCompletoDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      const fetchPedidoDetalle = async () => {
        setIsLoading(true);
        setError(null);
        try {
          // Usar el endpoint para administradores que incluye automáticamente el header de sucursal
          const pedidoData: PedidoCompletoDto = await apiService.get(`/pedidos/${id}/admin-completo`);

          // Logging temporal para desarrollo
          console.log('=== DEBUG: Datos del pedido completo (ABM) ===');
          console.log('Pedido:', pedidoData);
          console.log('Detalles:', pedidoData.detalles);
          console.log('===============================================');

          setPedido(pedidoData);
        } catch (err: any) {
          const errorMsg = err.message || 'Error al cargar el detalle del pedido.';
          setError(errorMsg);
          notify(errorMsg, 'error');
        } finally {
          setIsLoading(false);
        }
      };
      fetchPedidoDetalle();
    } else {
      setError('No se proporcionó un ID de pedido.');
      setIsLoading(false);
      notify('ID de pedido no válido', 'error');
    }
  }, [id]);

  // Funciones para manejar estados (trabajando con strings)
  const getLocalEstadoIcon = (estado: string) => {
    switch (estado) {
        case 'PENDIENTE_PAGO': return faHourglassHalf;
        case 'PAGADO': return faCheckCircle;
        case 'PREPARACION': return faBoxOpen;
        case 'PENDIENTE_ENTREGA': return faTruck;
        case 'EN_CAMINO': return faTruck;
        case 'ENTREGADO': return faCheckCircle;
        case 'CANCELADO': return faBan;
        case 'RECHAZADO': return faTimesCircle;
        default: return faHourglassHalf;
    }
  };
  const getLocalEstadoClass = (estado: string) => {
      switch (estado) {
        case 'PENDIENTE_PAGO': return 'bg-yellow-500/20 text-yellow-400';
        case 'PAGADO': return 'bg-blue-500/20 text-blue-400';
        case 'PREPARACION': return 'bg-indigo-500/20 text-indigo-400';
        case 'PENDIENTE_ENTREGA': return 'bg-purple-500/20 text-purple-400';
        case 'EN_CAMINO': return 'bg-teal-500/20 text-teal-400';
        case 'ENTREGADO': return 'bg-green-500/20 text-green-400';
        case 'CANCELADO': return 'bg-red-500/20 text-red-400';
        case 'RECHAZADO': return 'bg-pink-600/20 text-pink-500';
        default: return 'bg-gray-500/20 text-gray-400';
      }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-dark-primary">
        <MoonLoader size={50} color="#00E0FF" />
        <p className="mt-4 text-text-dark-secondary">Cargando detalle del pedido...</p>
      </div>
    );
  }

  if (error || !pedido) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-dark-primary text-center p-4">
        <FontAwesomeIcon icon={faTimesCircle} className="text-5xl text-accent-red mb-4" />
        <h2 className="text-xl font-semibold text-text-dark-primary mb-2">Error al Cargar Pedido</h2>
        <p className="text-text-dark-secondary mb-6">{error || 'No se pudo encontrar el pedido solicitado.'}</p>
        <Button 
          type="button"
          content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver a Pedidos</>}
          callback={() => navigate('/employee/ABM/Pedidos')} 
          className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover"
        />
      </div>
    );
  }
  
  // Función mejorada para obtener el nombre del item (usando estructura PedidoCompletoDto)
  const getItemName = (detalle: any): string => {
    if (detalle.articuloManufacturado) return detalle.articuloManufacturado.denominacion;
    if (detalle.articuloInsumo) return detalle.articuloInsumo.denominacion;
    if (detalle.promocion) return detalle.promocion.denominacion;
    // Fallbacks si solo tenemos IDs
    return 'Artículo Desconocido';
  };

  // Función para obtener el tipo de producto
  const getItemType = (detalle: any): string => {
    if (detalle.articuloManufacturado) return 'Artículo Manufacturado';
    if (detalle.articuloInsumo) return 'Insumo';
    if (detalle.promocion) return 'Promoción';
    return 'Producto';
  };

  // Función para obtener el precio unitario - usar subtotal real como en la vista del cliente
  const getItemPrice = (detalle: any): number => {
    // Usar el precio real del pedido (subtotal / cantidad) en lugar de intentar recalcular
    return Number(detalle.subtotal) / detalle.cantidad;
  };

  // Función para obtener información de promoción para mostrar descuentos
  const getPromocionPricing = (detalle: any) => {
    if (!detalle.promocion) return null;

    const precioFinal = Number(detalle.subtotal) / detalle.cantidad;
    const promocion = detalle.promocion;

    // Calcular precio original a partir de los artículos incluidos en la promoción
    const precioOriginal = promocion.detalles?.reduce((total, detalle) => {
      return total + (detalle.articuloManufacturado?.precioVenta || 0) * detalle.cantidad;
    }, 0) || 0;

    if (promocion.tipoPromocion === 'PRECIO_FIJO') {
      const ahorro = precioOriginal - precioFinal;
      const porcentajeDescuento = precioOriginal > 0 ? (ahorro / precioOriginal) * 100 : 0;

      return {
        precioFinal,
        precioOriginal,
        ahorro,
        porcentajeDescuento: Math.round(porcentajeDescuento),
        tipoPromocion: 'PRECIO_FIJO' as const
      };
    }

    if (promocion.tipoPromocion === 'DESCUENTO' && promocion.precioPromocional) {
      const porcentajeDescuento = promocion.precioPromocional;
      const ahorro = precioOriginal - precioFinal;

      return {
        precioFinal,
        precioOriginal,
        ahorro,
        porcentajeDescuento,
        tipoPromocion: 'DESCUENTO' as const
      };
    }

    return {
      precioFinal,
      precioOriginal,
      ahorro: 0,
      porcentajeDescuento: 0,
      tipoPromocion: promocion.tipoPromocion || 'PRECIO_FIJO' as const
    };
  };

  // Función para obtener la imagen del producto con validación de URLs
  const getItemImage = (detalle: any): string | null => {
    const urls = [
      detalle.articuloManufacturado?.urlImagen,
      detalle.promocion?.urlImagen,
      detalle.articuloInsumo?.urlImagen
    ].filter(Boolean);

    for (const url of urls) {
      // Solo usar URLs de Cloudinary o locales, no las de example.com
      if (url && (url.includes('cloudinary.com') || url.startsWith('/') || url.includes('localhost'))) {
        return url;
      }
    }

    return null; // No hay imagen válida
  };

  // Función para obtener el icono según el tipo
  const getItemIcon = (detalle: any) => {
    if (detalle.articuloManufacturado) return faCog;
    if (detalle.articuloInsumo) return faBoxOpen;
    if (detalle.promocion) return faTag;
    return faBoxOpen;
  };

  // Función para obtener el color del badge según el tipo
  const getItemBadgeColor = (detalle: any): string => {
    if (detalle.articuloManufacturado) return 'bg-blue-500/20 text-blue-400';
    if (detalle.articuloInsumo) return 'bg-orange-500/20 text-orange-400';
    if (detalle.promocion) return 'bg-purple-500/20 text-purple-400';
    return 'bg-gray-500/20 text-gray-400';
  };

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 font-body text-text-dark-primary">
      <div className="max-w-3xl mx-auto bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
        {/* Encabezado y Botón Volver */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-4 border-b border-border-dark-subtle">
          <div>
            <Button
                type="button"
                callback={() => navigate('/employee/ABM/Pedidos')}
                content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver a Lista</>}
                className="mb-3 sm:mb-0 bg-dark-hover text-text-dark-secondary hover:bg-dark-hover-strong px-4 py-2 rounded-lg text-sm shadow"
            />
            <h1 className="text-2xl md:text-3xl font-bold font-display mt-2 text-accent-cyan flex items-center">
              <FontAwesomeIcon icon={faReceipt} className="mr-3" /> Pedido #{pedido.id.substring(0, 8).toUpperCase()}
            </h1>
          </div>
          {/* TODO: Botón Editar Pedido o Imprimir Factura si aplica */}
          {/* <Link to={`/employee/ABM/Pedidos/edit/${pedido.id}"> ... </Link> */}
        </div>

        {/* Detalles Principales del Pedido */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 mb-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-start">
              <FontAwesomeIcon icon={faUserCircle} className="text-accent-cyan mr-3 mt-1 w-5 text-center" />
              <div>
                <span className="text-sm text-text-dark-secondary">Cliente:</span>
                <p className="font-semibold text-text-dark-primary">{pedido.cliente?.nombre} {pedido.cliente?.apellido || ''} ({pedido.cliente?.email || 'Cliente'})</p>
              </div>
            </div>
            {pedido.tipoEnvio === 'DELIVERY' && pedido.domicilioEntrega && (
              <div className="flex items-start">
                <FontAwesomeIcon icon={faMapMarkerAlt} className="text-accent-cyan mr-3 mt-1 w-5 text-center" />
                <div>
                  <span className="text-sm text-text-dark-secondary">Domicilio de Entrega:</span>
                  <p className="font-semibold text-text-dark-primary">
                    {pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero}, {pedido.domicilioEntrega.localidad}
                    {pedido.domicilioEntrega.pisoDpto && `, Piso ${pedido.domicilioEntrega.pisoDpto}`}
                    {pedido.domicilioEntrega.numeroDpto && `, Dpto ${pedido.domicilioEntrega.numeroDpto}`}
                  </p>
                </div>
              </div>
            )}
             <div className="flex items-start">
                <FontAwesomeIcon icon={getLocalEstadoIcon(pedido.estado)} className={`mr-3 mt-1 w-5 text-center ${getLocalEstadoClass(pedido.estado).split(' ')[1]}`} />
                <div>
                  <span className="text-sm text-text-dark-secondary">Estado:</span>
                  <p className={`font-semibold px-2 py-0.5 inline-block rounded-md text-sm ${getLocalEstadoClass(pedido.estado)}`}>{pedido.estado.replace('_',' ')}</p>
                </div>
            </div>
          </div>
          
          <div className="flex flex-col gap-3">
            <div className="flex items-center">
              <FontAwesomeIcon icon={faCalendarAlt} className="text-accent-cyan mr-3 w-5 text-center" />
              <span className="text-sm text-text-dark-secondary mr-2">Fecha:</span>
              <span className="font-semibold">{formatearSoloFecha(pedido.fechaPedido)}</span>
            </div>
            {pedido.horaEstimadaFinalizacion && (
              <div className="flex items-center">
                <FontAwesomeIcon icon={faClock} className="text-accent-cyan mr-3 w-5 text-center" />
                <span className="text-sm text-text-dark-secondary mr-2">Hora Estimada:</span>
                <span className="font-semibold">{formatearHora(pedido.horaEstimadaFinalizacion)}</span>
              </div>
            )}
            <div className="flex items-center">
              <FontAwesomeIcon icon={pedido.tipoEnvio === 'DELIVERY' ? faTruck : faBoxOpen} className="text-accent-cyan mr-3 w-5 text-center" />
              <span className="text-sm text-text-dark-secondary mr-2">Tipo Envío:</span>
              <span className="font-semibold">{pedido.tipoEnvio.replace('_',' ')}</span>
            </div>
            {/* Información de Sucursal */}
            {pedido.sucursal && (
              <div className="flex items-start">
                <FontAwesomeIcon icon={faBuilding} className="text-accent-cyan mr-3 mt-1 w-5 text-center" />
                <div>
                  <span className="text-sm text-text-dark-secondary">Sucursal:</span>
                  <p className="font-semibold text-text-dark-primary">{pedido.sucursal.nombre}</p>
                  {pedido.sucursal.domicilio && (
                    <p className="text-xs text-text-dark-secondary mt-1">
                      {pedido.sucursal.domicilio.calle} {pedido.sucursal.domicilio.numero}, {pedido.sucursal.domicilio.localidad}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center">
              <FontAwesomeIcon icon={faMoneyBillWave} className="text-accent-cyan mr-3 w-5 text-center" />
              <span className="text-sm text-text-dark-secondary mr-2">Forma Pago:</span>
              <span className="font-semibold">{pedido.formaPago.replace('_',' ')}</span>
            </div>
          </div>
        </div>

        {/* Detalles de los Artículos del Pedido */}
        <div className="mt-8 pt-6 border-t border-border-dark-subtle">
          <h2 className="text-xl font-semibold text-text-dark-primary mb-6 flex items-center">
            <FontAwesomeIcon icon={faBoxOpen} className="mr-3 text-accent-cyan" />
            Artículos del Pedido ({pedido.detalles?.length || 0})
          </h2>
          {pedido.detalles && pedido.detalles.length > 0 ? (
            <div className="bg-dark-surface rounded-xl border border-border-dark-subtle overflow-hidden shadow-card-dark">
              <table className="min-w-full text-sm">
                <thead className="bg-dark-primary border-b border-border-dark-subtle">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-text-dark-primary">Producto</th>
                    <th className="px-6 py-4 text-center font-semibold text-text-dark-primary">Cantidad</th>
                    <th className="px-6 py-4 text-right font-semibold text-text-dark-primary">Precio Unit.</th>
                    <th className="px-6 py-4 text-right font-semibold text-text-dark-primary">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {pedido.detalles.map(detalle => {
                    const itemName = getItemName(detalle);
                    const itemType = getItemType(detalle);
                    const itemPrice = getItemPrice(detalle);
                    const itemImage = getItemImage(detalle);
                    const itemIcon = getItemIcon(detalle);
                    const badgeColor = getItemBadgeColor(detalle);

                    return (
                      <tr key={detalle.id} className="hover:bg-dark-hover/50 transition-colors">
                        <td className="px-6 py-5">
                          <div className="flex items-center space-x-4">
                            {/* Imagen o icono del producto */}
                            <div className="flex-shrink-0">
                              {itemImage ? (
                                <img
                                  src={itemImage}
                                  alt={itemName}
                                  className="w-14 h-14 rounded-lg object-cover border border-border-dark-subtle shadow-sm"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                  }}
                                />
                              ) : null}
                              <div className={`w-14 h-14 rounded-lg bg-dark-primary flex items-center justify-center border border-border-dark-subtle ${itemImage ? 'hidden' : ''}`}>
                                <FontAwesomeIcon icon={itemIcon} className="text-accent-cyan text-lg" />
                              </div>
                            </div>

                            {/* Información del producto */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <FontAwesomeIcon icon={itemIcon} className="text-accent-cyan text-xs" />
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${badgeColor}`}>
                                  {itemType}
                                </span>
                                {detalle.promocion && (
                                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-500/20 text-purple-400 border border-purple-500/30">
                                    <FontAwesomeIcon icon={faTag} className="mr-1" />
                                    Promoción
                                  </span>
                                )}
                              </div>
                              <p className="text-base font-semibold text-text-dark-primary leading-tight">
                                {itemName}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5 text-center">
                          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-primary border border-border-dark-subtle text-lg font-bold text-accent-cyan">
                            {detalle.cantidad}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-right">
                          {detalle.promocion ? (
                            (() => {
                              const promocionPricing = getPromocionPricing(detalle);
                              if (promocionPricing && promocionPricing.precioOriginal > 0) {
                                return (
                                  <div className="text-right space-y-1">
                                    <div className="text-xs text-text-dark-secondary line-through">
                                      ${promocionPricing.precioOriginal.toFixed(2)}
                                    </div>
                                    <div className="text-sm font-bold text-purple-400">
                                      ${promocionPricing.precioFinal.toFixed(2)}
                                    </div>
                                    <div className="flex items-center justify-end space-x-2 text-xs">
                                      <span className="bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded">
                                        -{promocionPricing.porcentajeDescuento}%
                                      </span>
                                      <span className="text-green-400">
                                        -${promocionPricing.ahorro.toFixed(2)}
                                      </span>
                                    </div>
                                  </div>
                                );
                              } else {
                                return (
                                  <div className="text-sm font-bold text-purple-400">
                                    ${itemPrice.toFixed(2)}
                                  </div>
                                );
                              }
                            })()
                          ) : (
                            <div className="text-sm font-bold text-text-dark-primary">
                              ${itemPrice.toFixed(2)}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-5 text-right">
                          <div className="text-xl font-bold text-accent-cyan">
                            ${Number(detalle.subtotal).toFixed(2)}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Total en footer de tabla */}
              <div className="bg-dark-primary border-t-2 border-accent-cyan px-6 py-5">
                <div className="flex justify-between items-center">
                  <span className="text-xl font-bold text-text-dark-primary">TOTAL DEL PEDIDO:</span>
                  <span className="text-2xl font-bold text-accent-cyan">${Number(pedido.total).toFixed(2)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 bg-dark-surface rounded-xl border border-border-dark-subtle">
              <FontAwesomeIcon icon={faBoxOpen} className="text-4xl text-text-dark-secondary/50 mb-4" />
              <p className="text-text-dark-secondary text-lg">Este pedido no tiene artículos.</p>
            </div>
          )}
        </div>

        {/* Notas del Pedido */}
        {/*pedido.notas && (
          <div className="mt-8 pt-6 border-t border-border-dark-subtle">
            <h2 className="text-xl font-semibold text-text-dark-primary mb-2 flex items-center">
                <FontAwesomeIcon icon={faStickyNote} className="mr-2 text-accent-yellow"/>Notas Adicionales
            </h2>
            <p className="text-text-dark-secondary bg-dark-hover p-3 rounded-md whitespace-pre-wrap">{pedido.notas}</p>
          </div>
        )*/}
        
        {/* Acciones Adicionales (ej: Imprimir Factura) */}
        {/*
        <div className="mt-8 pt-6 border-t border-border-dark-subtle flex justify-end">
            <Button 
                content={<><FontAwesomeIcon icon={faPrint} className="mr-2"/> Imprimir Factura</>}
                callback={() => alert('Funcionalidad de imprimir factura pendiente.')}
                className="bg-accent-blue text-dark-primary hover:bg-accent-blue-hover"
                disabled={!pedido.facturaId} // Solo si ya está facturado
            />
        </div>
        */}

      </div>
      <ToastAlert />
    </div>
  );
};
