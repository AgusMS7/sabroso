import React, { useState, useEffect } from 'react';
import EbCard from '../../components/EbCard/EbCard';
import EbButton from '../../components/EbButton/EbButton';
import { ConfirmationModal } from '../../components/Modal/ConfirmationModal';
import { notify } from '../../components/Toast/ToastAlert';
import { cocineroService } from '../../services/cocineroService';
import { PedidoCompleto } from '../../API/Types/pedido.types';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faUtensils, 
  faClock, 
  faUser, 
  faSync, 
  faFireAlt,
  faCheck
} from '@fortawesome/free-solid-svg-icons';

const CocineroView: React.FC = () => {
  const [pedidosCocina, setPedidosCocina] = useState<PedidoCompleto[]>([]);
  const [loading, setLoading] = useState(true);
  const [completandoPedido, setCompletandoPedido] = useState<string | null>(null);

  useEffect(() => {
    cargarPedidosCocina();
  }, []);

  const cargarPedidosCocina = async () => {
    try {
      setLoading(true);
      const pedidos = await cocineroService.getPedidosCocina();
      setPedidosCocina(pedidos);
    } catch (error) {
      console.error('Error al cargar pedidos de cocina:', error);
      notify('Error al cargar los pedidos de cocina', 'error');
    } finally {
      setLoading(false);
    }
  };

  const marcarPedidoListo = async (pedidoId: string) => {
    try {
      setCompletandoPedido(pedidoId);
      await cocineroService.completarPedido(pedidoId);
      
      notify('¡Pedido terminado! Enviado al área de entrega.', 'success');
      
      // Recargar la lista de pedidos
      await cargarPedidosCocina();
    } catch (error) {
      console.error('Error al marcar pedido como listo:', error);
      notify('Error al marcar el pedido como listo', 'error');
    } finally {
      setCompletandoPedido(null);
    }
  };



  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex items-center space-x-3">
          <FontAwesomeIcon icon={faSync} className="h-6 w-6 animate-spin text-accent-cyan" />
          <span className="text-xl text-text-dark-primary">Cargando pedidos de cocina...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8 bg-dark-primary min-h-screen">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center space-x-3 mb-4">
          <FontAwesomeIcon icon={faUtensils} className="h-8 w-8 text-accent-cyan" />
          <h1 className="text-4xl font-display font-bold text-text-dark-primary">Vista Cocina</h1>
        </div>
        <p className="text-lg text-text-dark-secondary max-w-2xl mx-auto">
          Pedidos en preparación listos para completar
        </p>
        <div className="mt-4">
          <EbButton 
            onClick={cargarPedidosCocina} 
            btnType="ghost"
            disabled={loading}
          >
            <FontAwesomeIcon icon={faSync} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar Lista
          </EbButton>
        </div>
      </div>

      {/* Contador de pedidos en preparación */}
      <div className="mb-8">
        <EbCard
          titulo="Pedidos en Preparación"
          descripcion="Listos para marcar como completados"
          precio={pedidosCocina.length.toString()}
          className="text-center max-w-md mx-auto"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faFireAlt} className="h-12 w-12 text-orange-500 mx-auto" />
            </div>
          }
        />
      </div>

      {/* Pedidos en Preparación */}
      {pedidosCocina.length > 0 ? (
        <div className="mb-8">
          <h2 className="text-2xl font-display font-bold text-text-dark-primary mb-4 flex items-center">
            <FontAwesomeIcon icon={faFireAlt} className="mr-3 text-orange-500" />
            Pedidos en Preparación ({pedidosCocina.length})
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {pedidosCocina.map((pedido) => (
              <PedidoCard 
                key={pedido.id} 
                pedido={pedido} 
                onMarcarListo={marcarPedidoListo}
                completandoPedido={completandoPedido}
              />
            ))}
          </div>
        </div>
      ) : (
        <EbCard
          titulo="No hay pedidos en preparación"
          descripcion="No hay pedidos pendientes de completar en este momento."
          className="text-center py-12"
          accion={
            <div className="text-center w-full">
              <FontAwesomeIcon icon={faUtensils} className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            </div>
          }
        />
      )}
    </div>
  );
};

// Componente para cada pedido en preparación
interface PedidoCardProps {
  pedido: PedidoCompleto;
  onMarcarListo?: (id: string) => void;
  completandoPedido?: string | null;
}

const PedidoCard: React.FC<PedidoCardProps> = ({ 
  pedido, 
  onMarcarListo,
  completandoPedido
}) => {
  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleString('es-AR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatearPrecio = (precio: number | string) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(Number(precio));
  };

  return (
    <div className="bg-dark-surface rounded-xl border-l-4 border-l-orange-500 p-6 shadow-card-dark">
      {/* Header del Pedido */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-xl font-display font-bold text-text-dark-primary">
            #{pedido.id.slice(-8).toUpperCase()}
          </h3>
          <div className="flex items-center gap-4 text-sm text-text-dark-secondary">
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
          <div className="text-lg font-bold text-accent-cyan mb-1">
            {formatearPrecio(pedido.total)}
          </div>
          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
            En Preparación
          </span>
        </div>
      </div>

      {/* Productos */}
      <div className="mb-4">
        <h4 className="font-semibold text-text-dark-primary mb-3 flex items-center">
          <FontAwesomeIcon icon={faUtensils} className="mr-2 text-accent-cyan" />
          Productos a Preparar
        </h4>
        <div className="space-y-2">
          {(pedido.detalles || []).map((detalle, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-dark-primary rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-accent-cyan rounded-full flex items-center justify-center">
                  <span className="text-sm font-bold text-dark-primary">
                    {detalle.cantidad}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-text-dark-primary">
                    {detalle.articuloManufacturado?.denominacion || 'Producto sin nombre'}
                  </p>
                  <p className="text-xs text-text-dark-secondary">
                    {detalle.articuloManufacturado?.precioVenta 
                      ? formatearPrecio(Number(detalle.articuloManufacturado.precioVenta)) 
                      : 'Precio no disponible'} c/u
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Información adicional */}
      <div className="mb-4 p-3 bg-dark-primary rounded-lg">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-text-dark-secondary">Tipo:</span>
            <span className="ml-2 text-text-dark-primary font-semibold">
              {pedido.tipoEnvio === 'TAKE_AWAY' ? 'Retiro' : 'Delivery'}
            </span>
          </div>
          <div>
            <span className="text-text-dark-secondary">Pago:</span>
            <span className="ml-2 text-text-dark-primary font-semibold">
              {pedido.formaPago || 'No especificado'}
            </span>
          </div>
        </div>
      </div>

      {/* Botón Pedido Listo */}
      <div className="flex justify-end">
        {onMarcarListo && (
          <ConfirmationModal
            triggerButtonContent={
              completandoPedido === pedido.id ? (
                <>
                  <FontAwesomeIcon icon={faSync} className="mr-2 animate-spin" />
                  Enviando a Entrega...
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faCheck} className="mr-2" />
                  Listo para Entrega
                </>
              )
            }
            triggerButtonClassName="bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out disabled:opacity-50"
            callback={() => onMarcarListo(pedido.id)}
            contentText="Enviar Pedido a Entrega"
            confirmationText="Sí, Está Listo"
            alertText="Pedido enviado a entrega exitosamente"
            aditionalInfo={
              <div className="space-y-2">
                <p><strong>Pedido:</strong> #{pedido.id.slice(-8).toUpperCase()}</p>
                <p><strong>Cliente:</strong> {pedido.cliente.nombre} {pedido.cliente.apellido}</p>
                <p>El pedido se enviará al área de entrega para procesamiento</p>
              </div>
            }
          />
        )}
      </div>
    </div>
  );
};

export default CocineroView; 