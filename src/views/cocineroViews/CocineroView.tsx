import React, { useState, useEffect } from 'react';
import EbCard from '../../components/EbCard/EbCard';
import EbButton from '../../components/EbButton/EbButton';
import { notify } from '../../components/Toast/ToastAlert';
import { cocineroService } from '../../Services/cocineroService';
import { PedidoCompleto } from '../../API/Types/pedido.types';
import { PedidoCard } from '../../components/Dashboard/PedidoCard';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUtensils, faSync, faFireAlt, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';

const CocineroView: React.FC = () => {
  const navigate = useNavigate();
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
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center space-x-3">
          <FontAwesomeIcon icon={faSync} className="h-6 w-6 animate-spin text-accent-cyan" />
          <span className="text-xl text-text-dark-primary">Cargando pedidos de cocina...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto min-h-screen space-y-8 bg-dark-primary p-6">
      <div className="flex justify-start">
        <button
          onClick={() => navigate('/employee')}
          className="flex items-center gap-2 bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          Volver al Dashboard
        </button>
      </div>
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="mb-4 flex items-center justify-center space-x-3">
          <FontAwesomeIcon icon={faUtensils} className="h-8 w-8 text-accent-cyan" />
          <h1 className="font-display text-4xl font-bold text-text-dark-primary">Vista Cocina</h1>
        </div>
        <p className="mx-auto max-w-2xl text-lg text-text-dark-secondary">
          Pedidos en preparación listos para completar
        </p>
        <div className="mt-4">
          <EbButton onClick={cargarPedidosCocina} btnType="ghost" disabled={loading}>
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
          className="mx-auto max-w-md text-center"
          accion={
            <div className="w-full text-center">
              <FontAwesomeIcon icon={faFireAlt} className="mx-auto h-12 w-12 text-orange-500" />
            </div>
          }
        />
      </div>

      {/* Pedidos en Preparación */}
      {pedidosCocina.length > 0 ? (
        <div className="mb-8">
          <h2 className="mb-4 flex items-center font-display text-2xl font-bold text-text-dark-primary">
            <FontAwesomeIcon icon={faFireAlt} className="mr-3 text-orange-500" />
            Pedidos en Preparación ({pedidosCocina.length})
          </h2>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {pedidosCocina.map((pedido) => (
              <PedidoCard
                key={pedido.id}
                pedido={pedido}
                onMarcarListo={marcarPedidoListo}
                completandoPedido={completandoPedido}
                variant="cocina"
              />
            ))}
          </div>
        </div>
      ) : (
        <EbCard
          titulo="No hay pedidos en preparación"
          descripcion="No hay pedidos pendientes de completar en este momento."
          className="py-12 text-center"
          accion={
            <div className="w-full text-center">
              <FontAwesomeIcon icon={faUtensils} className="mx-auto mb-4 h-16 w-16 text-gray-400" />
            </div>
          }
        />
      )}
    </div>
  );
};

export default CocineroView;
