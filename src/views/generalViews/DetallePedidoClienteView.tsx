import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';
import { formatearFecha } from '../../Utils/DateUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faBoxOpen, faHome, faReceipt, faShoppingCart, faUser, faExclamationTriangle, faTruck, faStore } from '@fortawesome/free-solid-svg-icons';
import { useAuth0 } from '@auth0/auth0-react';
import { backend_url } from '../../Utils/ConstUtils';
import { getStatusStylesForPlanilla } from '../../Utils/PlanillaUtils';
import { PedidoCompletoDto } from '../../Interfaces/ClientSide/PedidoCompletoDto';
import { notify } from '../../components/Toast/ToastAlert';

// Interfaces para los artículos del pedido obtenidos del endpoint de detalles
interface ArticuloDto {
  id: string;
  denominacion: string;
  precioVenta: number;
  urlImagen?: string;
}

interface InsumoDto {
  id: string;
  denominacion: string;
  precioCompra: number;
  urlImagen?: string;
}

interface PromocionDto {
  id: string;
  denominacion: string;
  precioPromocional: number;
  urlImagen?: string;
}

interface DetalleArticuloDto {
  id: string; // ID del detalle del pedido
  cantidad: number;
  subtotal: number;
  articuloManufacturado?: ArticuloDto;
  articuloInsumo?: InsumoDto;
  promocion?: PromocionDto;
}

export const DetallePedidoClienteView = () => {
  const { id } = useParams<{ id: string }>();  const navigate = useNavigate();
  const { user, isAuthenticated, loginWithRedirect } = useAuth0();

  const [pedido, setPedido] = useState<PedidoCompletoDto | null>(null);
  const [articulos, setArticulos] = useState<DetalleArticuloDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const fetchPedidoYArticulos = async () => {
      if (!id) {
        setError('ID de pedido no proporcionado.');
        setIsLoading(false);
        return;
      }

      if (!isAuthenticated || !user?.sub) {
        setIsLoading(false);
        if (!isAuthenticated) {
          loginWithRedirect({ appState: { returnTo: `/detalle-pedido/${id}` } });
        }
        return;
      }

      setIsLoading(true);
      setError(null);
      setPedido(null);
      setArticulos([]);      try {
        // Usar el endpoint optimizado que devuelve toda la información en una sola llamada
        const pedidoResponse = await fetch(`${backend_url}/pedidos/${id}/completo`);

        if (!pedidoResponse.ok) {
          const errorData = await pedidoResponse.json().catch(() => ({}));
          throw new Error(errorData.message || `Error ${pedidoResponse.status}: No se pudo obtener el pedido.`);
        }
        
        const pedidoData: PedidoCompletoDto = await pedidoResponse.json();
        
        // Logging temporal para desarrollo - verificar qué datos llegan del backend
        if (process.env.NODE_ENV === 'development') {
          console.log('=== DEBUG: Datos del pedido completo (Cliente) ===');
          console.log('Pedido:', pedidoData);
          console.log('Domicilio de entrega:', pedidoData.domicilioEntrega);
          console.log('Detalles:', pedidoData.detalles);
          console.log('===============================================');
        }
  
        setPedido(pedidoData);

        // Los detalles ya vienen incluidos en el endpoint /completo
        if (pedidoData.detalles && pedidoData.detalles.length > 0) {
          const mappedArticulos: DetalleArticuloDto[] = pedidoData.detalles.map(detalle => ({
            id: detalle.id,
            cantidad: detalle.cantidad,
            subtotal: detalle.subtotal,
            articuloManufacturado: detalle.articuloManufacturado ? {
              id: detalle.articuloManufacturado.id,
              denominacion: detalle.articuloManufacturado.denominacion,
              precioVenta: detalle.articuloManufacturado.precioVenta,
              urlImagen: detalle.articuloManufacturado.urlImagen,
            } : undefined,
            articuloInsumo: detalle.articuloInsumo ? {
              id: detalle.articuloInsumo.id,
              denominacion: detalle.articuloInsumo.denominacion,
              precioCompra: detalle.articuloInsumo.precioCompra,
              urlImagen: detalle.articuloInsumo.urlImagen,
            } : undefined,
            promocion: detalle.promocion ? {
              id: detalle.promocion.id,
              denominacion: detalle.promocion.denominacion,
              precioPromocional: detalle.promocion.precioPromocional,
              urlImagen: detalle.promocion.urlImagen,
            } : undefined,
          }));
      
          setArticulos(mappedArticulos);
        }

      } catch (error: any) {
        notify('Error al obtener los detalles del pedido.', 'error');
        const e = error as Error;
        setError(e.message || 'Ocurrió un error desconocido al cargar los datos del pedido.');
      } finally {
        setIsLoading(false);
      }
    };    fetchPedidoYArticulos();
  }, [id, isAuthenticated, user?.sub, loginWithRedirect]);

  if (isLoading) {
    return (
      <div className="bg-dark-primary min-h-screen flex items-center justify-center p-4">
        <Loader texto="Cargando Detalles de tu Orden Cyber..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-dark-primary flex flex-col items-center justify-center text-center p-8">
        <FontAwesomeIcon icon={faExclamationTriangle} className="text-red-500 text-6xl mb-6" />
        <h2 className="text-3xl font-display text-text-dark-primary mb-3">Error al Cargar Pedido</h2>
        <p className="text-text-dark-secondary mb-6 max-w-md">{error}</p>
        <Button
          type="button"
          callback={() => navigate('/TuPedido')}
          content="Volver a Mis Pedidos"
          className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all text-lg"
        />
      </div>
    );
  }

  if (!pedido) {
    return (
      <div className="min-h-screen bg-dark-primary flex flex-col items-center justify-center text-center p-8">
        <FontAwesomeIcon icon={faBoxOpen} className="text-accent-cyan text-6xl mb-6" />
        <h2 className="text-3xl font-display text-text-dark-primary mb-3">Pedido No Encontrado</h2>
        <p className="text-text-dark-secondary mb-6 max-w-md">
          No pudimos encontrar la información para el ID de pedido proporcionado.
        </p>
        <Button
          type="button"
          callback={() => navigate('/TuPedido')}
          content="Volver a Mis Pedidos"
          className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all text-lg"
        />
      </div>
    );
  }

  const statusInfo = getStatusStylesForPlanilla(pedido.estado);

  return (
    <div className="min-h-screen bg-dark-primary py-10 px-4 md:px-6 lg:px-8 text-text-dark-primary font-body">
      <div className="container mx-auto max-w-4xl">
        <Button
            type="button"
            callback={() => navigate('/TuPedido')}
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver a Mis Pedidos</>}
            className="mb-8 bg-dark-surface hover:bg-dark-hover text-accent-cyan font-semibold py-2 px-4 rounded-lg shadow-card-dark hover:shadow-lg transition-all text-sm border border-border-dark-subtle"
        />

        <div className="bg-dark-surface rounded-xl shadow-card-dark p-6 md:p-8">
          <div className="flex flex-col sm:flex-row justify-between items-start mb-6 pb-6 border-b border-border-dark-subtle">
            <div>
              <h1 className="text-3xl md:text-4xl font-display text-accent-cyan mb-1">
                Pedido #{pedido.id.substring(0, 8)}...
              </h1>
              <p className="text-md text-text-dark-secondary">
                Realizado el: {formatearFecha(pedido.fechaPedido)}
              </p>
            </div>
            {statusInfo && (
              <div className={`mt-3 sm:mt-0 px-3 py-1.5 text-sm font-bold rounded-full ${statusInfo.bgColor} ${statusInfo.textColor} border ${statusInfo.borderColor} self-start sm:self-center`}>
                {statusInfo.label}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-dark-primary p-5 rounded-lg shadow-inner-dark">
              <h2 className="text-xl font-display text-accent-magenta mb-4 border-b border-border-dark-text-input pb-2">
                <FontAwesomeIcon icon={faReceipt} className="mr-2" />
                Resumen del Pedido
              </h2>
              <div className="space-y-2 text-sm">
                <p><strong className="text-text-dark-tertiary">ID Completo:</strong> {pedido.id}</p>
                <p><strong className="text-text-dark-tertiary">Forma de Pago:</strong> <span className={`font-semibold ${pedido.formaPago === 'EFECTIVO' ? 'text-green-400' : 'text-sky-400'}`}>{pedido.formaPago}</span></p>
                <p><strong className="text-text-dark-tertiary">Tipo de Envío:</strong> 
                  <span className={`font-semibold ml-1 ${pedido.tipoEnvio === 'DELIVERY' ? 'text-accent-magenta' : 'text-accent-cyan'}`}>
                    <FontAwesomeIcon icon={pedido.tipoEnvio === 'DELIVERY' ? faTruck : faStore} className="mr-1.5" />
                    {pedido.tipoEnvio === 'DELIVERY' ? 'Delivery' : 
                     pedido.tipoEnvio === 'TAKE_AWAY' ? 'Retiro en Local' : 
                     pedido.tipoEnvio}
                  </span>
                </p>
                <p className="text-lg font-bold"><strong className="text-text-dark-tertiary">Total del Pedido:</strong> $ {Number(pedido.total).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>

              {pedido.cliente && (
                <div className="mt-6 pt-4 border-t border-border-dark-text-input">
                  <h3 className="text-lg font-display text-accent-magenta mb-2">
                    <FontAwesomeIcon icon={faUser} className="mr-2" />
                    Datos del Cliente
                  </h3>
                  <p className="text-sm"><strong className="text-text-dark-tertiary">Nombre:</strong> {pedido.cliente.nombre} {pedido.cliente.apellido || ''}</p>
                  {pedido.cliente.email && <p className="text-sm"><strong className="text-text-dark-tertiary">Email:</strong> {pedido.cliente.email}</p>}
                  {pedido.cliente.telefono && <p className="text-sm"><strong className="text-text-dark-tertiary">Teléfono:</strong> {pedido.cliente.telefono}</p>}
                </div>
              )}
            </div>

            {pedido.tipoEnvio === 'DELIVERY' && (
              <div className="bg-dark-primary p-5 rounded-lg shadow-inner-dark">
                <h2 className="text-xl font-display text-accent-magenta mb-4 border-b border-border-dark-text-input pb-2">
                  <FontAwesomeIcon icon={faHome} className="mr-2" />
                  Dirección de Entrega
                </h2>
                {pedido.domicilioEntrega ? (
                  <div className="space-y-2 text-sm">
                    <p className="text-text-dark-primary font-medium">
                      {pedido.domicilioEntrega.direccionCompleta || 
                       `${pedido.domicilioEntrega.calle} ${pedido.domicilioEntrega.numero || ''}, ${pedido.domicilioEntrega.localidad}`}
                    </p>
                    {(pedido.domicilioEntrega.pisoDpto || pedido.domicilioEntrega.numeroDpto) && (
                      <p className="text-text-dark-secondary">
                        {pedido.domicilioEntrega.pisoDpto && `Piso: ${pedido.domicilioEntrega.pisoDpto}`}
                        {pedido.domicilioEntrega.pisoDpto && pedido.domicilioEntrega.numeroDpto && ' - '}
                        {pedido.domicilioEntrega.numeroDpto && `Depto: ${pedido.domicilioEntrega.numeroDpto}`}
                      </p>
                    )}
                    <p className="text-text-dark-secondary">
                      <strong>Código Postal:</strong> {pedido.domicilioEntrega.codigoPostal || 'No especificado'}
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-3">
                    <FontAwesomeIcon icon={faExclamationTriangle} className="text-yellow-400 text-2xl mb-2" />
                    <p className="text-text-dark-secondary text-sm">
                      Tu pedido es para delivery pero no se encuentra la dirección asociada.
                    </p>
                    <p className="text-text-dark-tertiary text-xs mt-1">
                      Por favor contacta con el local para confirmar la dirección de entrega.
                    </p>
                  </div>
                )}
              </div>
            )}
             {pedido.tipoEnvio !== 'DELIVERY' && (
              <div className="bg-dark-primary p-5 rounded-lg shadow-inner-dark flex flex-col items-center justify-center text-center">
                 <FontAwesomeIcon icon={faStore} className="text-5xl text-accent-cyan mb-3" />
                <h2 className="text-xl font-display text-accent-cyan mb-2">Retiro en Local</h2>
                <p className="text-text-dark-secondary text-sm">
                  Este pedido se retira en nuestra sucursal.
                </p>
              </div>
            )}
          </div>

          {/* Lista de Artículos */}
          <div>
            <h2 className="text-2xl font-display text-accent-cyan mb-6 flex items-center">
              <FontAwesomeIcon icon={faShoppingCart} className="mr-3" /> Artículos del Pedido
            </h2>
            {articulos && articulos.length > 0 ? (
              <div className="space-y-5">
                {articulos.map((detalle) => {
                  // Determinar el tipo de producto y extraer los datos correctos
                  const esArticulo = detalle.articuloManufacturado;
                  const esPromocion = detalle.promocion;
                  const esInsumo = detalle.articuloInsumo;
                  
                  // Datos unificados para mostrar
                  const nombreProducto = esArticulo?.denominacion || 
                                        esPromocion?.denominacion || 
                                        esInsumo?.denominacion || 
                                        'Producto Desconocido';
                  
                  const imagenUrl = esArticulo?.urlImagen || 
                                   esPromocion?.urlImagen || 
                                   "/burga.jpg";
                  
                  const precioUnitario = esArticulo?.precioVenta || 
                                        esPromocion?.precioPromocional || 
                                        esInsumo?.precioCompra || 
                                        0;
                  
                  const productoId = esArticulo?.id || 
                                   esPromocion?.id || 
                                   esInsumo?.id || 
                                   'N/A';
                  
                  const tipoProducto = esArticulo ? 'Artículo Manufacturado' :
                                     esPromocion ? 'Promoción' :
                                     esInsumo ? 'Insumo' :
                                     'Producto';

                  return (
                    <div key={detalle.id} 
                         className="bg-dark-primary p-4 sm:p-5 rounded-xl shadow-lg border border-border-dark-subtle 
                                    flex flex-col sm:flex-row items-center gap-4 sm:gap-5 transition-all hover:shadow-accent-cyan/20">
                      <img
                        src={imagenUrl}
                        alt={nombreProducto}
                        className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg object-cover border-2 border-accent-magenta/50 shadow-md flex-shrink-0"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.onerror = null;
                          target.src = '/burga.jpg';
                        }}
                      />
                      <div className="flex-grow flex flex-col justify-center w-full sm:w-auto text-center sm:text-left">
                        <h3 className="text-lg md:text-xl font-semibold text-accent-cyan leading-tight">
                          {nombreProducto}
                        </h3>
                        <p className="text-xs text-text-dark-tertiary mt-0.5 mb-1">
                          {tipoProducto} - ID: {productoId.substring(0,8)}
                        </p>
                        <p className="text-sm text-text-dark-secondary">
                          Cantidad: <span className="font-semibold text-text-dark-primary">{detalle.cantidad}</span> unidad(es)
                        </p>
                      </div>
                      <div className="flex-shrink-0 text-center sm:text-right mt-3 sm:mt-0 pl-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-border-dark-subtle pt-3 sm:pt-0 sm:ml-auto">
                        <p className="text-xs text-text-dark-tertiary mb-0.5">
                          Unitario: $ {Number(precioUnitario).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <p className="text-md lg:text-lg font-bold text-accent-cyan">
                          $ {Number(detalle.subtotal).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-dark-primary p-6 rounded-lg shadow-inner-dark text-center">
                <FontAwesomeIcon icon={faBoxOpen} className="text-4xl text-text-dark-tertiary mb-3" />
                <p className="text-text-dark-secondary">
                  {isLoading ? "Cargando..." : "No se encontraron artículos en este pedido."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
