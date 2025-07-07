import React, { useState, useEffect } from 'react';
import { DeliveryDto, AsignarPedidoDeliveryDto } from '../../../Interfaces/Delivery';
import { DeliveryService } from '../../../API/Services/DeliveryService';
import { PedidoService } from '../../../API/Services/PedidoService';
import { useAuth0 } from '@auth0/auth0-react';
import { notify } from '../../Toast/ToastAlert';
import EbButton from '../../EbButton/EbButton';
import EbCard from '../../EbCard/EbCard';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faSync, 
  faMotorcycle,
  faBoxOpen,
  faUser,
  faPhone,
  faMapMarkerAlt,
  faClock,
  faDollarSign,
  faCheckCircle,
  faUserCheck
} from '@fortawesome/free-solid-svg-icons';

interface PedidoPendiente {
  id: string;
  fechaPedido: string;
  total: number;
  cliente: {
    nombre: string;
    apellido: string;
    telefono: string;
  };
  domicilioEntrega?: {
    calle: string;
    numero: number;
    localidad: string;
  };
  tipoEnvio: string;
  estado: string;
}

const ABMAsignacionDeliveries: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  
  const [deliveriesDisponibles, setDeliveriesDisponibles] = useState<DeliveryDto[]>([]);
  const [pedidosPendientes, setPedidosPendientes] = useState<PedidoPendiente[]>([]);
  const [loading, setLoading] = useState(true);
  const [asignando, setAsignando] = useState<string | null>(null);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const [deliveriesData, pedidosData] = await Promise.all([
        DeliveryService.getDeliveriesDisponibles(token),
        PedidoService.getPedidosPendientesEntrega(token)
      ]);
      setDeliveriesDisponibles(deliveriesData);
      setPedidosPendientes(pedidosData);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      notify('Error al cargar datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const asignarPedido = async (deliveryId: string, pedidoId: string) => {
    setAsignando(`${deliveryId}-${pedidoId}`);
    try {
      const token = await getAccessTokenSilently();
      const asignacion: AsignarPedidoDeliveryDto = {
        deliveryId,
        pedidoId
      };
      
      await DeliveryService.asignarPedido(asignacion, token);
      notify('Pedido asignado exitosamente', 'success');
      await cargarDatos();
    } catch (error) {
      console.error('Error al asignar pedido:', error);
      notify('Error al asignar pedido', 'error');
    } finally {
      setAsignando(null);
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
          <span className="text-xl text-text-dark-primary">Cargando asignaciones...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8 bg-dark-primary min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold text-text-dark-primary flex items-center">
            <FontAwesomeIcon icon={faUserCheck} className="mr-3 text-accent-cyan" />
            Asignación de Deliveries
          </h1>
          <p className="text-lg text-text-dark-secondary mt-2">
            Asigna pedidos pendientes a deliveries disponibles
          </p>
        </div>
        <EbButton onClick={cargarDatos} btnType="ghost">
          <FontAwesomeIcon icon={faSync} className="mr-2" />
          Actualizar
        </EbButton>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <EbCard
          titulo="Deliveries Disponibles"
          descripcion="Listos para asignar"
          precio={deliveriesDisponibles.length.toString()}
          className="text-center"
        />
        <EbCard
          titulo="Pedidos Pendientes"
          descripcion="Esperando asignación"
          precio={pedidosPendientes.length.toString()}
          className="text-center"
        />
        <EbCard
          titulo="Total a Entregar"
          descripcion="Valor total pendiente"
          precio={formatearPrecio(
            pedidosPendientes.reduce((total, pedido) => total + Number(pedido.total), 0)
          )}
          className="text-center"
        />
      </div>

      {/* Contenido principal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Deliveries Disponibles */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark p-6">
          <h2 className="text-2xl font-display font-bold text-text-dark-primary mb-6 flex items-center">
            <FontAwesomeIcon icon={faMotorcycle} className="mr-3 text-accent-cyan" />
            Deliveries Disponibles
          </h2>
          
          {deliveriesDisponibles.length === 0 ? (
            <div className="text-center py-12">
              <FontAwesomeIcon icon={faMotorcycle} className="h-16 w-16 text-gray-400 mb-4" />
              <p className="text-text-dark-secondary">No hay deliveries disponibles</p>
            </div>
          ) : (
            <div className="space-y-4">
              {deliveriesDisponibles.map((delivery) => (
                <div key={delivery.id} className="bg-dark-input p-4 rounded-lg border border-border-dark-subtle">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FontAwesomeIcon icon={faUser} className="text-accent-cyan" />
                      <div>
                        <h3 className="text-text-dark-primary font-semibold">
                          {delivery.nombre} {delivery.apellido}
                        </h3>
                        <div className="text-text-dark-secondary text-sm space-y-1">
                          <div className="flex items-center">
                            <FontAwesomeIcon icon={faPhone} className="mr-2" />
                            {delivery.telefono}
                          </div>
                          {delivery.vehiculo && (
                            <div>
                              Vehículo: {delivery.vehiculo} {delivery.patente && `- ${delivery.patente}`}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                      {delivery.estado}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pedidos Pendientes */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark p-6">
          <h2 className="text-2xl font-display font-bold text-text-dark-primary mb-6 flex items-center">
            <FontAwesomeIcon icon={faBoxOpen} className="mr-3 text-accent-cyan" />
            Pedidos Pendientes
          </h2>
          
          {pedidosPendientes.length === 0 ? (
            <div className="text-center py-12">
              <FontAwesomeIcon icon={faCheckCircle} className="h-16 w-16 text-green-400 mb-4" />
              <p className="text-text-dark-secondary">No hay pedidos pendientes de entrega</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pedidosPendientes.map((pedido) => (
                <div key={pedido.id} className="bg-dark-input p-4 rounded-lg border border-border-dark-subtle">
                  <div className="space-y-3">
                    {/* Header del pedido */}
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-text-dark-primary font-semibold">
                          Pedido #{pedido.id.slice(-8).toUpperCase()}
                        </h3>
                        <div className="text-text-dark-secondary text-sm flex items-center mt-1">
                          <FontAwesomeIcon icon={faClock} className="mr-2" />
                          {formatearFecha(pedido.fechaPedido)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-accent-cyan font-bold text-lg">
                          {formatearPrecio(Number(pedido.total))}
                        </div>
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                          {pedido.estado}
                        </span>
                      </div>
                    </div>

                    {/* Info del cliente */}
                    <div className="text-text-dark-secondary text-sm space-y-1">
                      <div className="flex items-center">
                        <FontAwesomeIcon icon={faUser} className="mr-2" />
                        {pedido.cliente.nombre} {pedido.cliente.apellido}
                      </div>
                      <div className="flex items-center">
                        <FontAwesomeIcon icon={faPhone} className="mr-2" />
                        {pedido.cliente.telefono}
                      </div>
                      {pedido.domicilioEntrega && (
                        <div className="flex items-center">
                          <FontAwesomeIcon icon={faMapMarkerAlt} className="mr-2" />
                          {pedido.domicilioEntrega.calle} {pedido.domicilioEntrega.numero}, {pedido.domicilioEntrega.localidad}
                        </div>
                      )}
                    </div>

                    {/* Botones de asignación */}
                    <div className="pt-3 border-t border-border-dark-subtle">
                      <p className="text-text-dark-secondary text-sm mb-3">Asignar a delivery:</p>
                      <div className="flex flex-wrap gap-2">
                        {deliveriesDisponibles.map((delivery) => (
                          <EbButton
                            key={delivery.id}
                            onClick={() => asignarPedido(delivery.id, pedido.id)}
                            btnType="ghost"
                            size="sm"
                            disabled={asignando === `${delivery.id}-${pedido.id}`}
                            className="text-xs"
                          >
                            {asignando === `${delivery.id}-${pedido.id}` ? (
                              <FontAwesomeIcon icon={faSync} className="animate-spin mr-1" />
                            ) : (
                              <FontAwesomeIcon icon={faUserCheck} className="mr-1" />
                            )}
                            {delivery.nombre}
                          </EbButton>
                        ))}
                        {deliveriesDisponibles.length === 0 && (
                          <p className="text-text-dark-secondary text-sm italic">
                            No hay deliveries disponibles
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ABMAsignacionDeliveries; 