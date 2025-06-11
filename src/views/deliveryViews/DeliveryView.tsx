import React, { useState, useEffect } from 'react';
import EbCard from '../../components/EbCard/EbCard';
import EbButton from '../../components/EbButton/EbButton';
import { ConfirmationModal } from '../../components/Modal/ConfirmationModal';
import { notify } from '../../components/Toast/ToastAlert';
import { DeliveryService } from '../../API/Services/DeliveryService';
import { PedidoDeliveryDto, DeliveryDto } from '../../Interfaces/Delivery';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faMotorcycle, 
  faClock, 
  faUser, 
  faMapMarkerAlt, 
  faCreditCard, 
  faCheckCircle, 
  faSync, 
  faExclamationTriangle,
  faDollarSign,
  faClipboardCheck,
  faTruck,
  faBoxOpen,
  faPhone,
  faEnvelope,
  faRoute,
  faFlag
} from '@fortawesome/free-solid-svg-icons';
import { useAuth0 } from '@auth0/auth0-react';

const DeliveryView: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  
  const [pedidosAsignados, setPedidosAsignados] = useState<PedidoDeliveryDto[]>([]);
  const [perfilDelivery, setPerfilDelivery] = useState<DeliveryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [completandoPedido, setCompletandoPedido] = useState<string | null>(null);
  const [modalCompletarEntrega, setModalCompletarEntrega] = useState<{
    show: boolean;
    pedidoId: string;
    pedido: PedidoDeliveryDto | null;
  }>({
    show: false,
    pedidoId: '',
    pedido: null
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      await Promise.all([
        cargarPerfilDelivery(),
        cargarPedidosAsignados()
      ]);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const cargarPerfilDelivery = async () => {
    try {
      const token = await getAccessTokenSilently();
      const perfil = await DeliveryService.getPerfilDelivery(token);
      setPerfilDelivery(perfil);
    } catch (error) {
      console.error('Error al cargar perfil de delivery:', error);
      notify('Error al cargar perfil de delivery', 'error');
    }
  };

  const cargarPedidosAsignados = async () => {
    try {
      const token = await getAccessTokenSilently();
      const pedidos = await DeliveryService.getMisPedidos(token);
      setPedidosAsignados(pedidos);
    } catch (error) {
      console.error('Error al cargar pedidos asignados:', error);
      notify('Error al cargar pedidos asignados', 'error');
    }
  };

  const abrirModalCompletarEntrega = (pedido: PedidoDeliveryDto) => {
    setModalCompletarEntrega({
      show: true,
      pedidoId: pedido.id,
      pedido
    });
  };

  const cerrarModalCompletarEntrega = () => {
    setModalCompletarEntrega({
      show: false,
      pedidoId: '',
      pedido: null
    });
  };

  const completarEntrega = async () => {
    if (!modalCompletarEntrega.pedidoId) return;

    try {
      setCompletandoPedido(modalCompletarEntrega.pedidoId);
      const token = await getAccessTokenSilently();
      
      await DeliveryService.completarEntrega(modalCompletarEntrega.pedidoId, token);
      
      cerrarModalCompletarEntrega();
      await cargarDatos();
    } catch (error) {
      console.error('Error al completar entrega:', error);
    } finally {
      setCompletandoPedido(null);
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

  const getEstadoDeliveryColor = (estado: string) => {
    switch (estado) {
      case 'DISPONIBLE':
        return 'bg-green-100 text-green-800';
      case 'OCUPADO':
        return 'bg-yellow-100 text-yellow-800';
      case 'INACTIVO':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex items-center space-x-3">
          <FontAwesomeIcon icon={faSync} className="h-6 w-6 animate-spin text-accent-cyan" />
          <span className="text-xl text-text-dark-primary">Cargando panel de delivery...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8 bg-dark-primary min-h-screen">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center space-x-3 mb-4">
          <FontAwesomeIcon icon={faMotorcycle} className="h-8 w-8 text-accent-cyan" />
          <h1 className="text-4xl font-display font-bold text-text-dark-primary">Panel de Delivery</h1>
        </div>
        <p className="text-lg text-text-dark-secondary max-w-2xl mx-auto">
          Gestiona tus entregas y completa pedidos asignados
        </p>
        <div className="mt-4">
          <EbButton 
            onClick={cargarDatos} 
            btnType="ghost"
            disabled={loading}
          >
            <FontAwesomeIcon icon={faSync} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </EbButton>
        </div>
      </div>

      {/* Información del delivery */}
      {perfilDelivery && (
        <div className="bg-dark-surface rounded-xl p-6 shadow-card-dark mb-8">
          <h2 className="text-2xl font-display font-bold text-text-dark-primary mb-4">
            Mi Información
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <p className="text-sm text-text-dark-secondary">Nombre</p>
              <p className="text-lg font-semibold text-text-dark-primary">
                {perfilDelivery.nombre} {perfilDelivery.apellido}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-text-dark-secondary">Estado</p>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getEstadoDeliveryColor(perfilDelivery.estado)}`}>
                {perfilDelivery.estado}
              </span>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-text-dark-secondary">Vehículo</p>
              <p className="text-lg font-semibold text-text-dark-primary">
                {perfilDelivery.vehiculo || 'No especificado'}
                {perfilDelivery.patente && ` - ${perfilDelivery.patente}`}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-text-dark-secondary">Teléfono</p>
              <p className="text-lg font-semibold text-text-dark-primary">
                <FontAwesomeIcon icon={faPhone} className="mr-2 text-accent-cyan" />
                {perfilDelivery.telefono}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <EbCard
          titulo="Pedidos Asignados"
          descripcion="En camino"
          precio={pedidosAsignados.length.toString()}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faBoxOpen} className="h-12 w-12 text-accent-cyan mx-auto" />
            </div>
          }
        />
        
        <EbCard
          titulo="Estado"
          descripcion="Disponibilidad actual"
          precio={perfilDelivery?.estado || 'N/A'}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faFlag} className="h-12 w-12 text-accent-magenta mx-auto" />
            </div>
          }
        />

        <EbCard
          titulo="Total a Entregar"
          descripcion="Valor de pedidos"
          precio={formatearPrecio(
            pedidosAsignados.reduce((total, pedido) => total + Number(pedido.total), 0)
          )}
          className="text-center"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faDollarSign} className="h-12 w-12 text-accent-cyan mx-auto" />
            </div>
          }
        />
      </div>

      {/* Lista de pedidos asignados */}
      <div className="space-y-6">
        <h2 className="text-2xl font-display font-bold text-text-dark-primary mb-4">
          Mis Pedidos Asignados
        </h2>
        
        {pedidosAsignados.length === 0 ? (
          <EbCard
            titulo="No tienes pedidos asignados"
            descripcion="No hay pedidos asignados para entrega en este momento."
            className="text-center py-12"
            accion={
              <div className="text-center w-full">
                <FontAwesomeIcon icon={faCheckCircle} className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              </div>
            }
          />
        ) : (
          pedidosAsignados.map((pedido) => (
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
                      <FontAwesomeIcon icon={faPhone} className="mr-2" />
                      {pedido.cliente.telefono}
                    </span>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-2xl font-bold text-accent-cyan mb-2">
                    {formatearPrecio(Number(pedido.total))}
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                    En Camino
                  </span>
                </div>
              </div>

              {/* Dirección de entrega */}
              {pedido.domicilioEntrega && (
                <div className="mb-6 p-4 bg-dark-input rounded-lg">
                  <h4 className="font-semibold text-text-dark-primary mb-3">
                    <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2 text-accent-cyan" />
                    Dirección de Entrega
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-text-dark-primary font-medium">
                        {pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero}
                      </p>
                      {(pedido.domicilioEntrega.pisoDpto || pedido.domicilioEntrega.numeroDpto) && (
                        <p className="text-text-dark-secondary text-sm">
                          {pedido.domicilioEntrega.pisoDpto && `Piso ${pedido.domicilioEntrega.pisoDpto}`}
                          {pedido.domicilioEntrega.numeroDpto && `, Depto ${pedido.domicilioEntrega.numeroDpto}`}
                        </p>
                      )}
                      <p className="text-text-dark-secondary">
                        {pedido.domicilioEntrega.localidad} - CP: {pedido.domicilioEntrega.codigoPostal}
                      </p>
                    </div>
                    <div className="text-right">
                      <EbButton
                        onClick={() => window.open(`https://maps.google.com/maps?q=${encodeURIComponent(
                          `${pedido.domicilioEntrega!.calle} ${pedido.domicilioEntrega!.numero}, ${pedido.domicilioEntrega!.localidad}`
                        )}`, '_blank')}
                        btnType="ghost"
                        className="text-sm"
                      >
                        <FontAwesomeIcon icon={faRoute} className="mr-2" />
                        Ver en Maps
                      </EbButton>
                    </div>
                  </div>
                </div>
              )}

              {/* Detalles del pedido */}
              <div className="mb-6 p-4 bg-dark-input rounded-lg">
                <h4 className="font-semibold text-text-dark-primary mb-3">
                  <FontAwesomeIcon icon={faBoxOpen} className="mr-2 text-accent-cyan" />
                  Detalles del Pedido
                </h4>
                <div className="space-y-2">
                  {pedido.detalles.map((detalle) => (
                    <div key={detalle.id} className="flex justify-between items-center">
                      <span className="text-text-dark-primary">
                        {detalle.cantidad}x {detalle.articuloManufacturado?.denominacion || 'Producto'}
                      </span>
                      <span className="text-text-dark-secondary font-medium">
                        {formatearPrecio(Number(detalle.subtotal))}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-border-dark-subtle">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-text-dark-primary">Total:</span>
                    <span className="font-bold text-accent-cyan text-lg">
                      {formatearPrecio(Number(pedido.total))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-sm text-text-dark-secondary">Forma de Pago:</span>
                    <span className="text-sm text-text-dark-primary font-medium">
                      {pedido.formaPago}
                    </span>
                  </div>
                </div>
              </div>

              {/* Acciones */}
              <div className="flex flex-wrap gap-3 justify-end">
                <EbButton
                  onClick={() => abrirModalCompletarEntrega(pedido)}
                  btnType="primary"
                  disabled={completandoPedido === pedido.id}
                >
                  <FontAwesomeIcon 
                    icon={completandoPedido === pedido.id ? faSync : faCheckCircle} 
                    className={`mr-2 ${completandoPedido === pedido.id ? 'animate-spin' : ''}`} 
                  />
                  {completandoPedido === pedido.id ? 'Completando...' : 'Marcar como Entregado'}
                </EbButton>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal para completar entrega */}
      <ConfirmationModal
        show={modalCompletarEntrega.show}
        title="Completar Entrega"
        message={`¿Confirmas que has entregado el pedido #${modalCompletarEntrega.pedido?.id.slice(-8).toUpperCase()} al cliente?`}
        confirmText="Sí, Completar Entrega"
        cancelText="Cancelar"
        onConfirm={completarEntrega}
        onCancel={cerrarModalCompletarEntrega}
        confirmButtonType="primary"
      >
        {modalCompletarEntrega.pedido && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-semibold text-gray-800 mb-2">Resumen del Pedido</h4>
            <div className="space-y-1 text-sm text-gray-600">
              <p><strong>Cliente:</strong> {modalCompletarEntrega.pedido.cliente.nombre} {modalCompletarEntrega.pedido.cliente.apellido}</p>
              <p><strong>Total:</strong> {formatearPrecio(Number(modalCompletarEntrega.pedido.total))}</p>
              <p><strong>Forma de Pago:</strong> {modalCompletarEntrega.pedido.formaPago}</p>
              {modalCompletarEntrega.pedido.domicilioEntrega && (
                <p><strong>Dirección:</strong> {modalCompletarEntrega.pedido.domicilioEntrega.calle} {modalCompletarEntrega.pedido.domicilioEntrega.numero}</p>
              )}
            </div>
          </div>
        )}
      </ConfirmationModal>
    </div>
  );
};

export default DeliveryView; 