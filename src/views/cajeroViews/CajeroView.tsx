import React, { useState, useEffect } from 'react';
import EbCard from '../../components/EbCard/EbCard';
import EbButton from '../../components/EbButton/EbButton';
import { ConfirmationModal } from '../../components/Modal/ConfirmationModal';
import { notify } from '../../components/Toast/ToastAlert';
import { cajeroService } from '../../services/cajeroService';
import { PedidoCompleto } from '../../API/Types/pedido.types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faShoppingCart, 
  faClock, 
  faUser, 
  faMapMarkerAlt, 
  faCreditCard, 
  faCheckCircle, 
  faSync, 
  faExclamationTriangle,
  faStore,
  faDollarSign,
  faClipboardCheck
} from '@fortawesome/free-solid-svg-icons';

const CajeroView: React.FC = () => {
  const [pedidosPendientes, setPedidosPendientes] = useState<PedidoCompleto[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmandoPedido, setConfirmandoPedido] = useState<string | null>(null);
  const [validandoPedido, setValidandoPedido] = useState<string | null>(null);

  useEffect(() => {
    cargarPedidosPendientes();
  }, []);

  const cargarPedidosPendientes = async () => {
    try {
      setLoading(true);
      const pedidos = await cajeroService.getPedidosPendientes();
      setPedidosPendientes(pedidos);
    } catch (error) {
      console.error('Error al cargar pedidos pendientes:', error);
      notify('Error al cargar los pedidos pendientes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const validarConfirmacion = async (pedidoId: string) => {
    try {
      setValidandoPedido(pedidoId);
      const validacion = await cajeroService.validarConfirmacion(pedidoId);
      
      if (!validacion.esValido) {
        const erroresTexto = validacion.errores.map((error: any) => error.mensaje).join('\n');
        notify(`No se puede confirmar el pedido:\n${erroresTexto}`, 'error');
        return false;
      }

      if (validacion.advertencias && validacion.advertencias.length > 0) {
        const advertenciasTexto = validacion.advertencias.map((adv: any) => adv.mensaje).join('\n');
        notify(`Advertencias de stock:\n${advertenciasTexto}`, 'warning');
      }

      notify('Pedido validado exitosamente. Puede proceder con la confirmación.', 'success');
      return true;
    } catch (error) {
      console.error('Error al validar confirmación:', error);
      notify('Error al validar el pedido', 'error');
      return false;
    } finally {
      setValidandoPedido(null);
    }
  };

  const confirmarPedido = async (pedidoId: string) => {
    try {
      setConfirmandoPedido(pedidoId);
      await cajeroService.confirmarPedido(pedidoId);
      
      notify('¡Pedido confirmado exitosamente! Stock descontado automáticamente.', 'success');
      
      // Recargar la lista de pedidos
      await cargarPedidosPendientes();
    } catch (error) {
      console.error('Error al confirmar pedido:', error);
      notify('Error al confirmar el pedido', 'error');
    } finally {
      setConfirmandoPedido(null);
    }
  };

  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatearPrecio = (precio: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(precio);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex items-center space-x-3">
          <FontAwesomeIcon icon={faSync} className="h-6 w-6 animate-spin text-accent-cyan" />
          <span className="text-xl text-text-dark-primary">Cargando pedidos pendientes...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8 bg-dark-primary min-h-screen">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center space-x-3 mb-4">
          <FontAwesomeIcon icon={faStore} className="h-8 w-8 text-accent-cyan" />
          <h1 className="text-4xl font-display font-bold text-text-dark-primary">Vista Cajero</h1>
        </div>
        <p className="text-lg text-text-dark-secondary max-w-2xl mx-auto">
          Confirma pedidos pendientes y gestiona la preparación en cocina
        </p>
        <div className="mt-4">
          <EbButton 
            onClick={cargarPedidosPendientes} 
            btnType="ghost"
            disabled={loading}
          >
            <FontAwesomeIcon icon={faSync} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar Lista
          </EbButton>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <EbCard
          titulo="Pedidos Pendientes"
          descripcion="Esperando confirmación"
          precio={pedidosPendientes.length.toString()}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faShoppingCart} className="h-12 w-12 text-accent-cyan mx-auto" />
            </div>
          }
        />
        
        <EbCard
          titulo="Tiempo Promedio"
          descripcion="Estimado de preparación"
          precio={pedidosPendientes.length > 0 ? '15 min' : '0 min'}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faClock} className="h-12 w-12 text-accent-magenta mx-auto" />
            </div>
          }
        />

        <EbCard
          titulo="Total Pendiente"
          descripcion="Valor monetario total"
          precio={formatearPrecio(
            pedidosPendientes.reduce((total, pedido) => total + Number(pedido.total), 0)
          )}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faDollarSign} className="h-12 w-12 text-accent-cyan mx-auto" />
            </div>
          }
        />
      </div>

      {/* Lista de Pedidos */}
      {pedidosPendientes.length === 0 ? (
        <EbCard
          titulo="No hay pedidos pendientes"
          descripcion="Todos los pedidos han sido procesados o no hay nuevos pedidos."
          className="text-center py-12"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faCheckCircle} className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          {pedidosPendientes.map((pedido) => (
            <div key={pedido.id} className="bg-dark-surface rounded-xl border-l-4 border-l-accent-magenta p-6 shadow-card-dark">
              {/* Header del Pedido */}
              <div className="flex flex-wrap items-center justify-between mb-6 gap-4">
                <div>
                  <h3 className="text-2xl font-display font-bold text-text-dark-primary mb-2">
                    Pedido #{pedido.id.slice(-8).toUpperCase()}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-text-dark-secondary">
                    <span className="flex items-center">
                      <FontAwesomeIcon icon={faClock} className="mr-2" />
                      {formatearFecha(pedido.fechaPedido)}
                    </span>
                    <span className="flex items-center">
                      <FontAwesomeIcon icon={faUser} className="mr-2" />
                      {pedido.cliente.nombre} {pedido.cliente.apellido}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-semibold">
                    {pedido.estado}
                  </span>
                  <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                    {pedido.tipoEnvio === 'TAKE_AWAY' ? 'Retiro en Local' : 'Delivery'}
                  </span>
                </div>
              </div>

              {/* Información del pedido */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="space-y-3">
                  <h4 className="font-semibold text-text-dark-primary border-b border-border-dark-subtle pb-2">
                    <FontAwesomeIcon icon={faUser} className="mr-2 text-accent-cyan" />
                    Detalles del Cliente
                  </h4>
                  <div className="space-y-2 text-sm text-text-dark-secondary">
                    <p><strong>Email:</strong> {pedido.cliente.email}</p>
                    <p><strong>Teléfono:</strong> {pedido.cliente.telefono}</p>
                    {pedido.domicilioEntrega && (
                      <div className="flex items-start">
                        <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 mt-1 text-accent-cyan" />
                        <span>
                          {pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero}, 
                          {pedido.domicilioEntrega.localidad}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold text-text-dark-primary border-b border-border-dark-subtle pb-2">
                    <FontAwesomeIcon icon={faCreditCard} className="mr-2 text-accent-cyan" />
                    Información de Pago
                  </h4>
                  <div className="space-y-2 text-sm text-text-dark-secondary">
                    <p><strong>Forma de Pago:</strong> {pedido.formaPago || pedido.factura?.formaPago || 'No especificado'}</p>
                    <p><strong>Total:</strong> <span className="text-accent-cyan font-bold">{formatearPrecio(Number(pedido.total))}</span></p>
                    <p><strong>Tiempo Estimado:</strong> {pedido.tiempoEstimadoFinalizacion || 'No especificado'} min</p>
                  </div>
                </div>
              </div>

              {/* Productos */}
              <div className="mb-6">
                <h4 className="font-semibold text-text-dark-primary border-b border-border-dark-subtle pb-2 mb-4">
                  <FontAwesomeIcon icon={faShoppingCart} className="mr-2 text-accent-cyan" />
                  Productos del Pedido
                </h4>
                <div className="space-y-3">
                  {(pedido.detalles || []).map((detalle, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-dark-primary rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-accent-cyan rounded-full flex items-center justify-center">
                          <span className="text-lg font-bold text-dark-primary">
                            {detalle.cantidad}
                          </span>
                        </div>
                        <div>
                          <p className="font-semibold text-text-dark-primary">
                            {detalle.articuloManufacturado?.denominacion || 'Producto sin nombre'}
                          </p>
                          <p className="text-sm text-text-dark-secondary">
                            {detalle.articuloManufacturado?.precioVenta 
                              ? formatearPrecio(Number(detalle.articuloManufacturado.precioVenta)) 
                              : 'Precio no disponible'} c/u
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg text-accent-cyan">{formatearPrecio(Number(detalle.subtotal))}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Acciones */}
              <div className="border-t border-border-dark-subtle pt-6">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center space-x-2 text-sm text-text-dark-secondary">
                    <FontAwesomeIcon icon={faExclamationTriangle} className="text-amber-500" />
                    <span>Al confirmar se descontará automáticamente el stock de insumos</span>
                  </div>

                  <div className="flex space-x-3">
                    <EbButton
                      btnType="ghost"
                      onClick={() => validarConfirmacion(pedido.id)}
                      disabled={validandoPedido === pedido.id}
                    >
                      {validandoPedido === pedido.id ? (
                        <FontAwesomeIcon icon={faSync} className="mr-2 animate-spin" />
                      ) : (
                        <FontAwesomeIcon icon={faClipboardCheck} className="mr-2" />
                      )}
                      Validar Stock
                    </EbButton>

                    <ConfirmationModal
                      triggerButtonContent={
                        confirmandoPedido === pedido.id ? (
                          <>
                            <FontAwesomeIcon icon={faSync} className="mr-2 animate-spin" />
                            Procesando...
                          </>
                        ) : (
                          <>
                            <FontAwesomeIcon icon={faCheckCircle} className="mr-2" />
                            Confirmar Pedido
                          </>
                        )
                      }
                      triggerButtonClassName="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out disabled:opacity-50"
                      callback={() => confirmarPedido(pedido.id)}
                      contentText="Confirmar Pedido"
                      confirmationText="Sí, Confirmar"
                      alertText="Pedido confirmado exitosamente"
                      aditionalInfo={
                        <div className="space-y-3">
                          <p><strong>Pedido:</strong> #{pedido.id.slice(-8).toUpperCase()}</p>
                          <p><strong>Cliente:</strong> {pedido.cliente.nombre} {pedido.cliente.apellido}</p>
                          <p><strong>Total:</strong> {formatearPrecio(pedido.total)}</p>
                          
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-4">
                            <div className="flex items-start">
                              <FontAwesomeIcon icon={faExclamationTriangle} className="text-amber-500 mr-3 mt-1" />
                              <div>
                                <h4 className="font-semibold text-amber-800 mb-2">Importante:</h4>
                                <ul className="text-sm text-amber-700 space-y-1">
                                  <li>• Cambiará el estado del pedido a "PREPARACION"</li>
                                  <li>• Descontará automáticamente el stock de todos los insumos necesarios</li>
                                  <li>• Esta acción no se puede deshacer fácilmente</li>
                                </ul>
                              </div>
                            </div>
                          </div>
                        </div>
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CajeroView; 