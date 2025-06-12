import React, { useState, useEffect } from 'react';
import EbCard from '../../components/EbCard/EbCard';
import EbButton from '../../components/EbButton/EbButton';
import { notify } from '../../components/Toast/ToastAlert';
import { cajeroService } from '../../services/cajeroService';
import { CajeroExtendidoService } from '../../API/Services/CajeroExtendidoService';
import { DeliveryService } from '../../API/Services/DeliveryService';
import { PedidoCompleto } from '../../API/Types/pedido.types';
import { DeliveryDto } from '../../Interfaces/Delivery';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faShoppingCart, 
  faClock, 
  faUser, 
  faMapMarkerAlt, 
  faCheckCircle, 
  faSync, 
  faExclamationTriangle,
  faStore,
  faTruck,
  faBoxOpen,
  faMotorcycle,
  faHandHoldingUsd,
  faTimes
} from '@fortawesome/free-solid-svg-icons';
import { useAuth0 } from '@auth0/auth0-react';

const CajeroExtendidoView: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  
  // Estados para pedidos pendientes de pago
  const [pedidosPendientes, setPedidosPendientes] = useState<PedidoCompleto[]>([]);
  const [confirmandoPedido, setConfirmandoPedido] = useState<string | null>(null);
  const [validandoPedido, setValidandoPedido] = useState<string | null>(null);
  
  // Estados para pedidos pendientes de entrega
  const [pedidosPendienteEntrega, setPedidosPendienteEntrega] = useState<PedidoCompleto[]>([]);
  const [deliveriesDisponibles, setDeliveriesDisponibles] = useState<DeliveryDto[]>([]);
  const [entregandoPedido, setEntregandoPedido] = useState<string | null>(null);
  const [asignandoDelivery, setAsignandoDelivery] = useState<string | null>(null);
  
  // Estados generales
  const [loading, setLoading] = useState(true);
  const [seccionActiva, setSeccionActiva] = useState<'pendientes' | 'entrega'>('pendientes');
  
  // Estados para modales
  const [modalAsignarDelivery, setModalAsignarDelivery] = useState<{
    show: boolean;
    pedidoId: string;
    deliverySeleccionado: string;
  }>({
    show: false,
    pedidoId: '',
    deliverySeleccionado: ''
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      await Promise.all([
        cargarPedidosPendientes(),
        cargarPedidosPendienteEntrega(),
        cargarDeliveriesDisponibles()
      ]);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
    }
  };
  const cargarPedidosPendientes = async () => {
    try {
      const pedidos = await cajeroService.getPedidosPendientes();
      setPedidosPendientes(pedidos);
    } catch (error) {
      console.error('Error al cargar pedidos pendientes:', error);
      notify('Error al cargar los pedidos pendientes', 'error');
    }
  };

  const cargarPedidosPendienteEntrega = async () => {
    try {
      const token = await getAccessTokenSilently();
      const pedidos = await CajeroExtendidoService.getPedidosPendienteEntrega(token);
      setPedidosPendienteEntrega(pedidos);
    } catch (error) {
      console.error('Error al cargar pedidos pendientes de entrega:', error);
      notify('Error al cargar los pedidos pendientes de entrega', 'error');
    }
  };

  const cargarDeliveriesDisponibles = async () => {
    try {
      const token = await getAccessTokenSilently();
      const deliveries = await DeliveryService.getDeliveriesDisponibles(token);
      setDeliveriesDisponibles(deliveries);
    } catch (error) {
      console.error('Error al cargar deliveries disponibles:', error);
      notify('Error al cargar deliveries disponibles', 'error');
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
      
      await cargarDatos();
    } catch (error) {
      console.error('Error al confirmar pedido:', error);
      notify('Error al confirmar el pedido', 'error');
    } finally {
      setConfirmandoPedido(null);
    }
  };

  const entregarPedidoLocal = async (pedidoId: string) => {
    try {
      setEntregandoPedido(pedidoId);
      const token = await getAccessTokenSilently();
      await CajeroExtendidoService.entregarPedidoLocal(pedidoId, token);
      
      await cargarDatos();
    } catch (error) {
      console.error('Error al entregar pedido local:', error);
    } finally {
      setEntregandoPedido(null);
    }
  };

  const abrirModalAsignarDelivery = (pedidoId: string) => {
    setModalAsignarDelivery({
      show: true,
      pedidoId,
      deliverySeleccionado: ''
    });
  };

  const cerrarModalAsignarDelivery = () => {
    setModalAsignarDelivery({
      show: false,
      pedidoId: '',
      deliverySeleccionado: ''
    });
  };
  const asignarYEntregarDelivery = async () => {
    if (!modalAsignarDelivery.deliverySeleccionado) {
      notify('Debe seleccionar un delivery', 'error');
      return;
    }

    try {
      setAsignandoDelivery(modalAsignarDelivery.pedidoId);
      const token = await getAccessTokenSilently();
      
      // Asignar delivery al pedido
      await DeliveryService.asignarPedido({
        deliveryId: modalAsignarDelivery.deliverySeleccionado,
        pedidoId: modalAsignarDelivery.pedidoId
      }, token);
      
      notify('Delivery asignado exitosamente', 'success');
      cerrarModalAsignarDelivery();
      await cargarDatos();
    } catch (error) {
      console.error('Error al asignar delivery:', error);
      notify('Error al asignar el delivery al pedido', 'error');
    } finally {
      setAsignandoDelivery(null);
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
          <span className="text-xl text-text-dark-primary">Cargando vista del cajero...</span>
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
          <h1 className="text-4xl font-display font-bold text-text-dark-primary">Vista Cajero Extendida</h1>
        </div>
        <p className="text-lg text-text-dark-secondary max-w-2xl mx-auto">
          Gestiona pedidos pendientes de pago y entrega con sistema de delivery
        </p>
        <div className="mt-4">
          <EbButton 
            onClick={cargarDatos} 
            btnType="ghost"
            disabled={loading}
          >
            <FontAwesomeIcon icon={faSync} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar Lista
          </EbButton>
        </div>
      </div>

      {/* Navegación de secciones */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex rounded-lg bg-dark-surface p-1">
          <button
            onClick={() => setSeccionActiva('pendientes')}
            className={`px-6 py-3 rounded-md text-sm font-medium transition-all ${
              seccionActiva === 'pendientes'
                ? 'bg-accent-cyan text-dark-primary shadow-lg'
                : 'text-text-dark-primary hover:text-accent-cyan'
            }`}
          >
            <FontAwesomeIcon icon={faShoppingCart} className="mr-2" />
            Pendientes de Pago
          </button>
          <button
            onClick={() => setSeccionActiva('entrega')}
            className={`px-6 py-3 rounded-md text-sm font-medium transition-all ${
              seccionActiva === 'entrega'
                ? 'bg-accent-cyan text-dark-primary shadow-lg'
                : 'text-text-dark-primary hover:text-accent-cyan'
            }`}
          >
            <FontAwesomeIcon icon={faBoxOpen} className="mr-2" />
            Pendientes de Entrega
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <EbCard
          titulo="Pendientes de Pago"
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
          titulo="Pendientes de Entrega"
          descripcion="Listos para entregar"
          precio={pedidosPendienteEntrega.length.toString()}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faBoxOpen} className="h-12 w-12 text-accent-magenta mx-auto" />
            </div>
          }
        />

        <EbCard
          titulo="Deliveries Disponibles"
          descripcion="Repartidores libres"
          precio={deliveriesDisponibles.length.toString()}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faMotorcycle} className="h-12 w-12 text-accent-cyan mx-auto" />
            </div>
          }
        />
      </div>

      {/* Contenido de las secciones */}
      {seccionActiva === 'pendientes' ? (
        // Sección de pedidos pendientes de pago
        <div className="space-y-6">
          <h2 className="text-2xl font-display font-bold text-text-dark-primary mb-4">
            Pedidos Pendientes de Pago
          </h2>
          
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
            pedidosPendientes.map((pedido) => (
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
                  
                  <div className="text-right">
                    <div className="text-2xl font-bold text-accent-cyan mb-2">
                      {formatearPrecio(Number(pedido.total))}
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                      Pendiente Pago
                    </span>
                  </div>
                </div>

                {/* Acciones */}
                <div className="flex flex-wrap gap-3">
                  <EbButton
                    onClick={() => validarConfirmacion(pedido.id)}
                    btnType="ghost"
                    disabled={validandoPedido === pedido.id}
                  >
                    <FontAwesomeIcon 
                      icon={validandoPedido === pedido.id ? faSync : faExclamationTriangle} 
                      className={`mr-2 ${validandoPedido === pedido.id ? 'animate-spin' : ''}`} 
                    />
                    {validandoPedido === pedido.id ? 'Validando...' : 'Validar Stock'}
                  </EbButton>
                  
                  <EbButton
                    onClick={() => confirmarPedido(pedido.id)}
                    btnType="primary"
                    disabled={confirmandoPedido === pedido.id}
                  >
                    <FontAwesomeIcon 
                      icon={confirmandoPedido === pedido.id ? faSync : faCheckCircle} 
                      className={`mr-2 ${confirmandoPedido === pedido.id ? 'animate-spin' : ''}`} 
                    />
                    {confirmandoPedido === pedido.id ? 'Confirmando...' : 'Confirmar Pedido'}
                  </EbButton>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        // Sección de pedidos pendientes de entrega
        <div className="space-y-6">
          <h2 className="text-2xl font-display font-bold text-text-dark-primary mb-4">
            Pedidos Pendientes de Entrega
          </h2>
          
          {pedidosPendienteEntrega.length === 0 ? (
            <EbCard
              titulo="No hay pedidos pendientes de entrega"
              descripcion="Todos los pedidos han sido entregados o no hay pedidos listos para entrega."
              className="text-center py-12"
              accion={
                <div className="text-center w-full">
                  <FontAwesomeIcon icon={faCheckCircle} className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                </div>
              }
            />
          ) : (
            pedidosPendienteEntrega.map((pedido) => (
              <div key={pedido.id} className="bg-dark-surface rounded-xl border-l-4 border-l-accent-cyan p-6 shadow-card-dark">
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
                      <span className="flex items-center">
                        <FontAwesomeIcon icon={pedido.tipoEnvio === 'DELIVERY' ? faTruck : faStore} className="mr-2" />
                        {pedido.tipoEnvio === 'DELIVERY' ? 'Delivery' : 'Retiro en Local'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-2xl font-bold text-accent-cyan mb-2">
                      {formatearPrecio(Number(pedido.total))}
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
                      Listo para Entrega
                    </span>
                  </div>
                </div>

                {/* Dirección para delivery */}
                {pedido.tipoEnvio === 'DELIVERY' && pedido.domicilioEntrega && (
                  <div className="mb-4 p-4 bg-dark-input rounded-lg">
                    <h4 className="font-semibold text-text-dark-primary mb-2">
                      <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                      Dirección de Entrega
                    </h4>
                    <p className="text-text-dark-secondary">
                      {pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero}
                      {pedido.domicilioEntrega.pisoDpto && `, Piso ${pedido.domicilioEntrega.pisoDpto}`}
                      {pedido.domicilioEntrega.numeroDpto && `, Depto ${pedido.domicilioEntrega.numeroDpto}`}
                      <br />
                      {pedido.domicilioEntrega.localidad} - CP: {pedido.domicilioEntrega.codigoPostal}
                    </p>
                  </div>
                )}

                {/* Acciones */}
                <div className="flex flex-wrap gap-3">
                  {pedido.tipoEnvio === 'TAKE_AWAY' ? (
                    <EbButton
                      onClick={() => entregarPedidoLocal(pedido.id)}
                      btnType="primary"
                      disabled={entregandoPedido === pedido.id}
                    >
                      <FontAwesomeIcon 
                        icon={entregandoPedido === pedido.id ? faSync : faHandHoldingUsd} 
                        className={`mr-2 ${entregandoPedido === pedido.id ? 'animate-spin' : ''}`} 
                      />
                      {entregandoPedido === pedido.id ? 'Entregando...' : 'Entregar en Local'}
                    </EbButton>
                  ) : (
                    <EbButton
                      onClick={() => abrirModalAsignarDelivery(pedido.id)}
                      btnType="primary"
                      disabled={asignandoDelivery === pedido.id}
                    >
                      <FontAwesomeIcon 
                        icon={asignandoDelivery === pedido.id ? faSync : faMotorcycle} 
                        className={`mr-2 ${asignandoDelivery === pedido.id ? 'animate-spin' : ''}`} 
                      />
                      {asignandoDelivery === pedido.id ? 'Asignando...' : 'Asignar Delivery'}
                    </EbButton>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}      {/* Modal para asignar delivery */}
      {modalAsignarDelivery.show && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-dark-primary/80 backdrop-blur-md flex items-center justify-center transition-opacity p-4">
          <div className="relative w-full max-w-lg transform flex flex-col gap-6 overflow-hidden rounded-xl bg-dark-surface p-6 sm:p-8 text-left shadow-card-dark transition-all">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-semibold text-text-dark-primary">Asignar Delivery</h3>
              <button
                onClick={cerrarModalAsignarDelivery}
                className="text-text-dark-secondary hover:text-text-dark-primary"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            
            <p className="text-text-dark-secondary">
              Selecciona un delivery disponible para este pedido:
            </p>
            
            <div className="mt-4">
              <label className="block text-sm font-medium text-text-dark-primary mb-2">
                Delivery Disponible:
              </label>
              <select
                className="w-full p-3 border border-border-dark-subtle rounded-lg bg-dark-input text-text-dark-primary focus:ring-2 focus:ring-accent-cyan focus:border-transparent"
                value={modalAsignarDelivery.deliverySeleccionado}
                onChange={(e) => setModalAsignarDelivery(prev => ({
                  ...prev,
                  deliverySeleccionado: e.target.value
                }))}
              >
                <option value="">Seleccionar delivery...</option>
                {deliveriesDisponibles.map((delivery) => (
                  <option key={delivery.id} value={delivery.id}>
                    {delivery.nombre} {delivery.apellido} - {delivery.vehiculo || 'Sin vehículo'} ({delivery.telefono})
                  </option>
                ))}
              </select>
              
              {deliveriesDisponibles.length === 0 && (
                <p className="mt-2 text-sm text-accent-magenta">
                  No hay deliveries disponibles en este momento.
                </p>
              )}
            </div>
            
            <div className="flex gap-3 pt-4">
              <EbButton
                onClick={cerrarModalAsignarDelivery}
                btnType="ghost"
              >
                Cancelar
              </EbButton>
              <EbButton
                onClick={asignarYEntregarDelivery}
                btnType="primary"
                disabled={!modalAsignarDelivery.deliverySeleccionado || asignandoDelivery === modalAsignarDelivery.pedidoId}
              >
                {asignandoDelivery === modalAsignarDelivery.pedidoId ? 'Asignando...' : 'Asignar'}
              </EbButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CajeroExtendidoView; 