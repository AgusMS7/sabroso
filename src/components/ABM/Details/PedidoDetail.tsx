import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import PedidoService from '../../../API/Requests/PedidoRequests/PedidoService';
import { PedidoDto, DetallePedidoDto, EstadoPedido, TipoEnvio, FormaPago } from '../../../Interfaces/ABM/Pedido';
import { AxiosError } from 'axios';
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
  faStickyNote,
  faTimesCircle,
  faPrint, // Para imprimir factura
  faEdit, // Si se permite editar algo desde aquí
  faHourglassHalf, // Añadido
  faCheckCircle,   // Añadido
  faBan            // Añadido
} from '@fortawesome/free-solid-svg-icons';
import { formatearSoloFecha, formatearHora } from '../../../Utils/DateUtils';
import { notify, ToastAlert } from '../../Toast/ToastAlert';

// Funciones helper para iconos y clases de estado (similares a ABMPedidos)
const getEstadoIcon = (estado: EstadoPedido) => { /* ... implementación ... */ return faHourglassHalf; };
const getEstadoClass = (estado: EstadoPedido) => { /* ... implementación ... */ return 'bg-gray-500/20 text-gray-400'; };

export const PedidoDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pedido, setPedido] = useState<PedidoDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      const fetchPedidoDetalle = async () => {
        setIsLoading(true);
        setError(null);
        try {
          const data = await PedidoService.getPedidoCompleto(id);
          setPedido(data);
        } catch (err) {
          const axiosError = err as AxiosError<any>; // Especificar any para data
          let errorMsg = 'Error al cargar el detalle del pedido.';
          if (axiosError.response && axiosError.response.data && typeof axiosError.response.data === 'object' && 'message' in axiosError.response.data) {
            errorMsg = axiosError.response.data.message;
          } else if (axiosError.message) {
            errorMsg = axiosError.message;
          }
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

  // Re-implementar o importar getEstadoIcon y getEstadoClass si es necesario aquí
  // Ejemplo rápido (copiar de ABMPedidos o centralizar en un Utils si se usan en muchos sitios)
  const getLocalEstadoIcon = (estado: EstadoPedido) => {
    switch (estado) {
        case EstadoPedido.PENDIENTE_PAGO: return faHourglassHalf;
        case EstadoPedido.PAGADO: return faCheckCircle;
        case EstadoPedido.PREPARACION: return faBoxOpen;
        case EstadoPedido.PENDIENTE_ENTREGA: return faTruck;
        case EstadoPedido.EN_CAMINO: return faTruck;
        case EstadoPedido.ENTREGADO: return faCheckCircle;
        case EstadoPedido.CANCELADO: return faBan;
        case EstadoPedido.RECHAZADO: return faTimesCircle;
        default: return faHourglassHalf;
    }
  };
  const getLocalEstadoClass = (estado: EstadoPedido) => {
      switch (estado) {
        case EstadoPedido.PENDIENTE_PAGO: return 'bg-yellow-500/20 text-yellow-400';
        case EstadoPedido.PAGADO: return 'bg-blue-500/20 text-blue-400';
        case EstadoPedido.PREPARACION: return 'bg-indigo-500/20 text-indigo-400';
        case EstadoPedido.PENDIENTE_ENTREGA: return 'bg-purple-500/20 text-purple-400';
        case EstadoPedido.EN_CAMINO: return 'bg-teal-500/20 text-teal-400';
        case EstadoPedido.ENTREGADO: return 'bg-green-500/20 text-green-400';
        case EstadoPedido.CANCELADO: return 'bg-red-500/20 text-red-400';
        case EstadoPedido.RECHAZADO: return 'bg-pink-600/20 text-pink-500';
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
  
  const getItemName = (detalle: any): string => {
    if (detalle.articuloManufacturado) return detalle.articuloManufacturado.denominacion;
    if (detalle.menu) return detalle.menu.nombre;
    if (detalle.insumo) return detalle.insumo.denominacion;
    return detalle.articuloManufacturadoId || detalle.menuId || detalle.insumoId || 'Artículo Desconocido';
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
                <p className="font-semibold text-text-dark-primary">{pedido.cliente?.nombre} {pedido.cliente?.apellido || ''} ({pedido.cliente?.email || pedido.clienteId})</p>
              </div>
            </div>
            {pedido.tipoEnvio === TipoEnvio.DELIVERY && pedido.domicilio && (
              <div className="flex items-start">
                <FontAwesomeIcon icon={faMapMarkerAlt} className="text-accent-cyan mr-3 mt-1 w-5 text-center" />
                <div>
                  <span className="text-sm text-text-dark-secondary">Domicilio de Entrega:</span>
                  <p className="font-semibold text-text-dark-primary">
                    {pedido.domicilio.calle} {pedido.domicilio.numero}, {pedido.domicilio.localidad}
                    {pedido.domicilio.piso && `, Piso ${pedido.domicilio.piso}`}
                    {pedido.domicilio.nroDpto && `, Dpto ${pedido.domicilio.nroDpto}`}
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
              <FontAwesomeIcon icon={pedido.tipoEnvio === TipoEnvio.DELIVERY ? faTruck : faBoxOpen} className="text-accent-cyan mr-3 w-5 text-center" />
              <span className="text-sm text-text-dark-secondary mr-2">Tipo Envío:</span>
              <span className="font-semibold">{pedido.tipoEnvio.replace('_',' ')}</span>
            </div>
            <div className="flex items-center">
              <FontAwesomeIcon icon={faMoneyBillWave} className="text-accent-cyan mr-3 w-5 text-center" />
              <span className="text-sm text-text-dark-secondary mr-2">Forma Pago:</span>
              <span className="font-semibold">{pedido.formaPago.replace('_',' ')}</span>
            </div>
          </div>
        </div>

        {/* Detalles de los Artículos del Pedido */}
        <div className="mt-8 pt-6 border-t border-border-dark-subtle">
          <h2 className="text-xl font-semibold text-text-dark-primary mb-4">Artículos del Pedido</h2>
          {(pedido.detallesPedido || pedido.detalles) && (pedido.detallesPedido || pedido.detalles).length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-border-dark-subtle">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3">Artículo</th>
                    <th className="px-4 py-3 text-center">Cantidad</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {(pedido.detallesPedido || pedido.detalles).map(detalle => (
                    <tr key={detalle.id} className="hover:bg-dark-primary/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-text-dark-primary">
                        {getItemName(detalle)}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">{detalle.cantidad}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">${Number(detalle.subtotal).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-accent-cyan">
                    <tr>
                        <td colSpan={2} className="px-4 py-3 text-right font-bold text-text-dark-primary text-base">TOTAL:</td>
                        <td className="px-4 py-3 text-right font-bold text-text-dark-primary text-base">${Number(pedido.total).toFixed(2)}</td>
                    </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <p className="text-text-dark-secondary italic text-center py-4">Este pedido no tiene artículos.</p>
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