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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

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
      {/* Botón de volver al dashboard removido para vista de cocinero */}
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
            {pedidosCocina
              .slice((page - 1) * pageSize, (page - 1) * pageSize + pageSize)
              .map((pedido) => (
              <PedidoCard
                key={pedido.id}
                pedido={pedido}
                onMarcarListo={marcarPedidoListo}
                completandoPedido={completandoPedido}
                variant="cocina"
              />
            ))}
          </div>
          {/* Paginación */}
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-text-dark-secondary">
              Página {page} de {Math.max(1, Math.ceil(pedidosCocina.length / pageSize))}
            </div>
            <div className="flex items-center gap-2">
              <button
                className="rounded-md bg-dark-surface px-3 py-1 text-sm text-text-dark-primary hover:text-accent-cyan disabled:opacity-50"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
              >
                Anterior
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.max(1, Math.ceil(pedidosCocina.length / pageSize)) }).map((_, idx) => {
                  const num = idx + 1;
                  const isActive = page === num;
                  return (
                    <button
                      key={`pg-coc-${num}`}
                      onClick={() => setPage(num)}
                      className={`min-w-[2rem] rounded-md px-2 py-1 text-xs border border-border-dark-subtle transition-colors ${isActive ? 'bg-accent-cyan text-dark-primary' : 'bg-dark-input text-text-dark-primary hover:text-accent-cyan'}`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                className="bg-dark-input rounded-md border border-border-dark-subtle p-2 text-text-dark-primary"
              >
                <option value={6}>6</option>
                <option value={8}>8</option>
                <option value={12}>12</option>
              </select>
              <button
                className="rounded-md bg-dark-surface px-3 py-1 text-sm text-text-dark-primary hover:text-accent-cyan disabled:opacity-50"
                onClick={() => setPage(Math.min(Math.ceil(pedidosCocina.length / pageSize), page + 1))}
                disabled={page >= Math.ceil(pedidosCocina.length / pageSize)}
              >
                Siguiente
              </button>
            </div>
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
