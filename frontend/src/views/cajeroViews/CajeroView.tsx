import React, { useState, useEffect } from 'react';
import EbCard from '../../components/EbCard/EbCard';
import EbButton from '../../components/EbButton/EbButton';
import { notify } from '../../components/Toast/ToastAlert';
import { cajeroService } from '../../services/cajeroService';
import { useAuth0Enhanced } from '../../components/Auth0/Auth0ProviderWithNavigate';
import { PedidoCompleto } from '../../API/Types/pedido.types';
import { PedidoCard } from '../../components/Dashboard/PedidoCard';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faShoppingCart,
  faSync,
  faExclamationTriangle,
  faClipboardCheck,
  faStore,
  faClock,
  faDollarSign,
  faCheckCircle,
} from '@fortawesome/free-solid-svg-icons';

const CajeroView: React.FC = () => {
  const [pedidosPendientes, setPedidosPendientes] = useState<PedidoCompleto[]>([]);
  const { isAuthenticated, getAccessTokenSilently } = useAuth0Enhanced();
  const [loading, setLoading] = useState(true);
  const [confirmandoPedido, setConfirmandoPedido] = useState<string | null>(null);
  const [validandoPedido, setValidandoPedido] = useState<string | null>(null);

  useEffect(() => {
    cargarPedidosPendientes();
  }, []);

  const cargarPedidosPendientes = async () => {
    try {
      setLoading(true);
      const token = isAuthenticated ? await getAccessTokenSilently() : undefined;
      const pedidos = await cajeroService.getPedidosPendientes(token);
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
      const token = isAuthenticated ? await getAccessTokenSilently() : undefined;
      const validacion = await cajeroService.validarConfirmacion(pedidoId, token);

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
      const token = isAuthenticated ? await getAccessTokenSilently() : undefined;
      await cajeroService.confirmarPedido(pedidoId, token);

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
      minute: '2-digit',
    });
  };

  const formatearPrecio = (precio: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
    }).format(precio);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center space-x-3">
          <FontAwesomeIcon icon={faSync} className="h-6 w-6 animate-spin text-accent-cyan" />
          <span className="text-xl text-text-dark-primary">Cargando pedidos pendientes...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto min-h-screen space-y-8 bg-dark-primary p-6">
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="mb-4 flex items-center justify-center space-x-3">
          <FontAwesomeIcon icon={faStore} className="h-8 w-8 text-accent-cyan" />
          <h1 className="font-display text-4xl font-bold text-text-dark-primary">Vista Cajero</h1>
        </div>
        <p className="mx-auto max-w-2xl text-lg text-text-dark-secondary">
          Confirma pedidos pendientes y gestiona la preparación en cocina
        </p>
        <div className="mt-4">
          <EbButton onClick={cargarPedidosPendientes} btnType="ghost" disabled={loading}>
            <FontAwesomeIcon icon={faSync} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar Lista
          </EbButton>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        <EbCard
          titulo="Pedidos Pendientes"
          descripcion="Esperando confirmación"
          precio={pedidosPendientes.length.toString()}
          className="text-center"
          accion={
            <div className="w-full text-center">
              <FontAwesomeIcon
                icon={faShoppingCart}
                className="mx-auto h-12 w-12 text-accent-cyan"
              />
            </div>
          }
        />

        <EbCard
          titulo="Tiempo Promedio"
          descripcion="Estimado de preparación"
          precio={pedidosPendientes.length > 0 ? '15 min' : '0 min'}
          className="text-center"
          accion={
            <div className="w-full text-center">
              <FontAwesomeIcon icon={faClock} className="mx-auto h-12 w-12 text-accent-magenta" />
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
            <div className="w-full text-center">
              <FontAwesomeIcon icon={faDollarSign} className="mx-auto h-12 w-12 text-accent-cyan" />
            </div>
          }
        />
      </div>

      {/* Lista de Pedidos */}
      {pedidosPendientes.length === 0 ? (
        <EbCard
          titulo="No hay pedidos pendientes"
          descripcion="Todos los pedidos han sido procesados o no hay nuevos pedidos."
          className="py-12 text-center"
          accion={
            <div className="w-full text-center">
              <FontAwesomeIcon
                icon={faCheckCircle}
                className="mx-auto mb-4 h-16 w-16 text-gray-400"
              />
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          {pedidosPendientes.map((pedido) => (
            <PedidoCard
              key={pedido.id}
              pedido={pedido}
              onMarcarListo={confirmarPedido}
              completandoPedido={confirmandoPedido}
              variant="cajero"
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CajeroView;
