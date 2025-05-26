import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';
import { formatearFecha, formatearHora } from '../../Utils/DateUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faBoxOpen, faCalendarAlt, faClock, faHome, faListOl, faMapMarkerAlt, faReceipt, faShoppingCart, faTag, faUser, faExclamationTriangle, faTruck, faStore } from '@fortawesome/free-solid-svg-icons';
import { useAuth0 } from '@auth0/auth0-react';
import { backend_url } from '../../Utils/ConstUtils';
import { getStatusStylesForPlanilla } from '../../Utils/PlanillaUtils';
import { PedidoCompletoDto } from '../../Interfaces/ClientSide/PedidoCompletoDto';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';

// Interfaces para los artículos del pedido obtenidos del endpoint de detalles
interface ArticuloDto {
  id: string;
  denominacion: string;
  precioVenta: number;
  urlImagen?: string; // Se mantendrá por compatibilidad con la UI, pero probablemente undefined
}

interface DetalleArticuloDto {
  id: string; // ID del detalle del pedido
  cantidad: number;
  subtotal: number;
  articuloManufacturado?: ArticuloDto;
  // Se podría añadir articuloInsumo si la UI lo va a manejar
}

export const DetallePedidoClienteView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0();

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
      setIsLoading(true);
      setError(null);
      setPedido(null);
      setArticulos([]);

      try {
        const token = await getAccessTokenSilently({
          authorizationParams: {
            // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
          },
          timeoutInSeconds: 10, // Agregar timeout
        });
        
        // 1. Obtener datos principales del pedido
        const pedidoResponse = await fetch(`${backend_url}/pedidos/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!pedidoResponse.ok) {
          const errorData = await pedidoResponse.json().catch(() => ({}));
          throw new Error(errorData.message || `Error ${pedidoResponse.status}: No se pudo obtener el pedido.`);
        }
        const pedidoData: PedidoCompletoDto = await pedidoResponse.json();
        setPedido(pedidoData);

        // 2. Obtener detalles (artículos) del pedido
        const articulosResponse = await fetch(`${backend_url}/detalle-pedido/pedido/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!articulosResponse.ok) {
          const errorDataArticulos = await articulosResponse.json().catch(() => ({}));
          // Concatenar error si ya hay uno, o establecer nuevo
          const msjErrorArticulos = errorDataArticulos.message || `Error ${articulosResponse.status}: No se pudieron obtener los artículos del pedido.`;
          console.error("Error al obtener artículos del pedido:", msjErrorArticulos);
          // Se podría setear un error específico para artículos si se quisiera manejar diferente en la UI
          // Por ahora, se mostrará el pedido base y un mensaje de error/vacío en la sección de artículos.
          // O, si se considera crítico, propagar el error:
          // throw new Error(msjErrorArticulos);
          // Para este ejemplo, permitimos que el pedido se muestre y los artículos fallen en cargarse.
        } else {
          const detallesDesdeBackend: any[] = await articulosResponse.json(); 
          // El tipo 'any[]' es porque DetallePedidoSimpleDto no está definido aquí.
          // Se espera una estructura como:
          // { id, cantidad, subtotal, articuloManufacturado: { id, denominacion, precioVenta } }

          const mappedArticulos: DetalleArticuloDto[] = detallesDesdeBackend.map(detalle => ({
            id: detalle.id,
            cantidad: detalle.cantidad,
            subtotal: detalle.subtotal,
            articuloManufacturado: detalle.articuloManufacturado ? {
              id: detalle.articuloManufacturado.id,
              denominacion: detalle.articuloManufacturado.denominacion,
              precioVenta: detalle.articuloManufacturado.precioVenta,
              // urlImagen: detalle.articuloManufacturado.urlImagen, // Esto NO viene del DetallePedidoSimpleDto del backend
            } : undefined,
            // Se podría mapear articuloInsumo de forma similar si es necesario
          }));
          setArticulos(mappedArticulos);
        }

      } catch (error: any) { // Tipar el error
        if (error.message === 'Timeout') {
          notify('La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.', 'error');
        } else {
          notify('Error al obtener el token de autenticación.', 'error');
        }
        console.error('Error en getAccessTokenSilently:', error);
        const e = error as Error;
        setError(e.message || 'Ocurrió un error desconocido al cargar los datos del pedido.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPedidoYArticulos();
  }, [id, getAccessTokenSilently]);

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
                {pedido.horaEstimadaFinalizacion && ` - Entrega estimada: ${formatearHora(pedido.horaEstimadaFinalizacion)}`}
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
                    {pedido.tipoEnvio}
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

            {pedido.tipoEnvio === 'DELIVERY' && pedido.domicilioEntrega && (
              <div className="bg-dark-primary p-5 rounded-lg shadow-inner-dark">
                <h2 className="text-xl font-display text-accent-magenta mb-4 border-b border-border-dark-text-input pb-2">
                  <FontAwesomeIcon icon={faHome} className="mr-2" />
                  Domicilio de Entrega
                </h2>
                <div className="space-y-1 text-sm">
                  <p>{pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero}</p>
                  {pedido.domicilioEntrega.pisoDpto && <p>Piso: {pedido.domicilioEntrega.pisoDpto}, Dpto: {pedido.domicilioEntrega.numeroDpto}</p>}
                  <p>{pedido.domicilioEntrega.localidad} ({pedido.domicilioEntrega.codigoPostal})</p>
                </div>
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
                {articulos.map((detalle) => (
                  <div key={detalle.id} 
                       className="bg-dark-primary p-4 sm:p-5 rounded-xl shadow-lg border border-border-dark-subtle 
                                  flex flex-col sm:flex-row items-center gap-4 sm:gap-5 transition-all hover:shadow-accent-cyan/20">
                    <img
                      src="/burga.jpg"
                      alt={detalle.articuloManufacturado?.denominacion || 'Imagen de producto'}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg object-cover border-2 border-accent-magenta/50 shadow-md flex-shrink-0"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = '/burga.jpg';
                      }}
                    />
                    <div className="flex-grow flex flex-col justify-center w-full sm:w-auto text-center sm:text-left">
                      <h3 className="text-lg md:text-xl font-semibold text-accent-cyan leading-tight">
                        {detalle.articuloManufacturado?.denominacion || 'Artículo Desconocido'}
                      </h3>
                      <p className="text-xs text-text-dark-tertiary mt-0.5 mb-1">
                        ID Artículo: {detalle.articuloManufacturado?.id ? detalle.articuloManufacturado.id.substring(0,8) : 'N/A'}
                      </p>
                      <p className="text-sm text-text-dark-secondary">
                        Cantidad: <span className="font-semibold text-text-dark-primary">{detalle.cantidad}</span> unidad(es)
                      </p>
                    </div>
                    <div className="flex-shrink-0 text-center sm:text-right mt-3 sm:mt-0 pl-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-border-dark-subtle pt-3 sm:pt-0 sm:ml-auto">
                      <p className="text-xs text-text-dark-tertiary mb-0.5">
                        Unitario: $ {Number(detalle.articuloManufacturado?.precioVenta || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                      <p className="text-md lg:text-lg font-bold text-accent-cyan">
                        $ {Number(detalle.subtotal).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                ))}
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
