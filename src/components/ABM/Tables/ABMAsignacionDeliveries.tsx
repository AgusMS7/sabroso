import React, { useState, useEffect } from 'react';
import { DeliveryDto, AsignarPedidoDeliveryDto } from '../../../Interfaces/Delivery';
import { DeliveryService } from '../../../API/Services/DeliveryService';
import { PedidoService, PedidoPendiente } from '../../../API/Services/PedidoService';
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


const ABMAsignacionDeliveries: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  
  const [deliveriesDisponibles, setDeliveriesDisponibles] = useState<DeliveryDto[]>([]);
  const [pedidosPendientes, setPedidosPendientes] = useState<PedidoPendiente[]>([]);
  const [loading, setLoading] = useState(true);
  const [asignando, setAsignando] = useState<string | null>(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [creatingDeliveries, setCreatingDeliveries] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const token = await getAccessTokenSilently();
      console.log('🔍 [DEBUG] Cargando datos de asignación de deliveries...');

      const [deliveriesData, pedidosData] = await Promise.all([
        DeliveryService.getDeliveriesDisponibles(token),
        PedidoService.getInstance().getPedidosPendientesEntrega(token)
      ]);

      console.log('🔍 [DEBUG] Deliveries disponibles:', deliveriesData?.length || 0);
      console.log('🔍 [DEBUG] Pedidos pendientes:', pedidosData?.length || 0);

      setDeliveriesDisponibles(deliveriesData || []);
      setPedidosPendientes(pedidosData || []);

      // Notificar si no hay datos
      if ((!deliveriesData || deliveriesData.length === 0) && (!pedidosData || pedidosData.length === 0)) {
        notify('No hay deliveries disponibles ni pedidos pendientes de entrega', 'warning');
      } else if (!deliveriesData || deliveriesData.length === 0) {
        notify('No hay deliveries disponibles para asignar', 'warning');
      } else if (!pedidosData || pedidosData.length === 0) {
        notify('No hay pedidos pendientes de entrega', 'warning');
      } else {
        notify(`Cargados ${deliveriesData.length} deliveries y ${pedidosData.length} pedidos`, 'success');
      }
    } catch (error) {
      console.error('❌ [ERROR] Error al cargar datos:', error);
      notify('Error al cargar datos de asignación', 'error');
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

  const crearDeliveriesPrueba = async () => {
    setCreatingDeliveries(true);
    try {
      const token = await getAccessTokenSilently();

      // Crear 3 deliveries de prueba
      const deliveriesPrueba = [
        {
          nombre: 'Ana',
          apellido: 'Delivery',
          telefono: '351-987-6543',
          dni: '12345678',
          email: 'ana@sabroso.com',
          vehiculo: 'Moto Honda',
          patente: 'ABC123',
          fechaInicio: new Date().toISOString().split('T')[0],
          idUsuario: '550e8400-e29b-41d4-a716-446655440073' // Usuario delivery de prueba
        },
        {
          nombre: 'Carlos',
          apellido: 'Express',
          telefono: '351-555-1234',
          dni: '87654321',
          email: 'carlos@sabroso.com',
          vehiculo: 'Moto Yamaha',
          patente: 'XYZ789',
          fechaInicio: new Date().toISOString().split('T')[0],
          idUsuario: '550e8400-e29b-41d4-a716-446655440073'
        },
        {
          nombre: 'María',
          apellido: 'Rápido',
          telefono: '351-555-5678',
          dni: '11223344',
          email: 'maria@sabroso.com',
          vehiculo: 'Auto Fiat',
          patente: 'DEF456',
          fechaInicio: new Date().toISOString().split('T')[0],
          idUsuario: '550e8400-e29b-41d4-a716-446655440073'
        }
      ];

      let creados = 0;
      for (const delivery of deliveriesPrueba) {
        try {
          await DeliveryService.createDelivery(delivery, token);
          creados++;
        } catch (error) {
          console.warn(`No se pudo crear delivery ${delivery.nombre}:`, error);
        }
      }

      if (creados > 0) {
        notify(`Se crearon ${creados} deliveries de prueba exitosamente`, 'success');
        await cargarDatos();
      } else {
        notify('No se pudieron crear deliveries de prueba', 'warning');
      }
    } catch (error) {
      console.error('Error creando deliveries de prueba:', error);
      notify('Error al crear deliveries de prueba', 'error');
    } finally {
      setCreatingDeliveries(false);
    }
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
        <EbButton onClick={() => setShowDiagnostics(true)} btnType="outline">
          <FontAwesomeIcon icon={faSearch} className="mr-2" />
          Diagnóstico
        </EbButton>
        {deliveriesDisponibles.length === 0 && (
          <EbButton
            onClick={crearDeliveriesPrueba}
            btnType="primary"
            disabled={creatingDeliveries}
          >
            {creatingDeliveries ? (
              <FontAwesomeIcon icon={faSync} className="animate-spin mr-2" />
            ) : (
              <FontAwesomeIcon icon={faMotorcycle} className="mr-2" />
            )}
            Crear Deliveries de Prueba
          </EbButton>
        )}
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
              <p className="text-text-dark-secondary mb-2">No hay deliveries disponibles</p>
              <p className="text-sm text-text-dark-secondary/70">
                Los deliveries deben estar en estado "DISPONIBLE" y sin pedido asignado
              </p>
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
              <p className="text-text-dark-secondary mb-2">No hay pedidos pendientes de entrega</p>
              <p className="text-sm text-text-dark-secondary/70">
                Los pedidos deben estar en estado "PENDIENTE_ENTREGA" para poder asignarlos
              </p>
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

      {/* Modal de Diagnóstico */}
      {showDiagnostics && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-dark-surface rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-display text-accent-cyan">Diagnóstico del Sistema</h3>
              <button
                onClick={() => setShowDiagnostics(false)}
                className="text-text-dark-secondary hover:text-text-dark-primary text-xl"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              <div className="bg-dark-primary p-4 rounded-lg">
                <h4 className="font-medium text-text-dark-primary mb-3">Estado Actual:</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-text-dark-secondary">Deliveries Disponibles:</span>
                    <span className={`ml-2 font-bold ${deliveriesDisponibles.length > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {deliveriesDisponibles.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-dark-secondary">Pedidos Pendientes:</span>
                    <span className={`ml-2 font-bold ${pedidosPendientes.length > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {pedidosPendientes.length}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-dark-primary p-4 rounded-lg">
                <h4 className="font-medium text-text-dark-primary mb-3">Posibles Causas:</h4>
                <ul className="space-y-2 text-sm text-text-dark-secondary">
                  <li className="flex items-start">
                    <span className="text-red-400 mr-2">•</span>
                    <span>No hay deliveries registrados en el sistema</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-red-400 mr-2">•</span>
                    <span>Los deliveries no están en estado "DISPONIBLE"</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-yellow-400 mr-2">•</span>
                    <span>Los deliveries tienen pedidos asignados actualmente</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-red-400 mr-2">•</span>
                    <span>No hay pedidos en estado "PENDIENTE_ENTREGA"</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-blue-400 mr-2">•</span>
                    <span>Problema de conexión con el servidor</span>
                  </li>
                </ul>
              </div>

              <div className="bg-dark-primary p-4 rounded-lg">
                <h4 className="font-medium text-text-dark-primary mb-3">Solución Sugerida:</h4>
                <div className="text-sm text-text-dark-secondary space-y-2">
                  <p>1. <strong>Verificar deliveries:</strong> Asegúrate de que existan deliveries registrados y estén disponibles</p>
                  <p>2. <strong>Verificar pedidos:</strong> Confirma que existan pedidos en estado "PENDIENTE_ENTREGA"</p>
                  <p>3. <strong>Actualizar estados:</strong> Los pedidos deben pasar por PREPARACIÓN → PAGADO → PENDIENTE_ENTREGA</p>
                  <p>4. <strong>Revisar permisos:</strong> Asegúrate de tener permisos de administrador</p>
                  <p>5. <strong>Verificar sucursal:</strong> Confirma que estés trabajando en la sucursal correcta</p>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <EbButton onClick={cargarDatos} btnType="ghost">
                  <FontAwesomeIcon icon={faSync} className="mr-2" />
                  Recargar Datos
                </EbButton>
                {deliveriesDisponibles.length === 0 && (
                  <EbButton
                    onClick={() => {
                      setShowDiagnostics(false);
                      crearDeliveriesPrueba();
                    }}
                    btnType="primary"
                    disabled={creatingDeliveries}
                  >
                    {creatingDeliveries ? (
                      <FontAwesomeIcon icon={faSync} className="animate-spin mr-2" />
                    ) : (
                      <FontAwesomeIcon icon={faMotorcycle} className="mr-2" />
                    )}
                    Crear Deliveries
                  </EbButton>
                )}
                <EbButton onClick={() => setShowDiagnostics(false)} btnType="outline">
                  Cerrar
                </EbButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ABMAsignacionDeliveries; 