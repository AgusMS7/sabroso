import { useEffect, useState } from 'react';
import { PedidoPlanilla } from '../../Interfaces/ABM/PedidoPlanilla';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Button } from '../../components/Botones/Button';
import { useNavigate } from 'react-router-dom';
import { Loader } from '../../components/Loader/Loader';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTableList,
  faHistory,
  faShippingFast,
  faExclamationCircle,
  faEye,
  faReceipt,
  faHourglassHalf
} from '@fortawesome/free-solid-svg-icons';
import { getStatusStylesForPlanilla } from '../../Utils/PlanillaUtils';
import CartConstants from '../../Utils/Constants/CartConstants';
import { formatearFecha, formatearHora } from '../../Utils/DateUtils';
import { useAuth0 } from '@auth0/auth0-react';
import { backend_url } from '../../Utils/ConstUtils';

export const PedidoClienteView = () => {
  const [pedidos, setPedidos] = useState<PedidoPlanilla[]>([]);
  const [isLoading, setLoading] = useState<boolean>(true);
  const navigate = useNavigate();
  const { user, isAuthenticated, getAccessTokenSilently, loginWithRedirect } = useAuth0();

  useEffect(() => {
    const fetchPedidosCliente = async () => {
      if (!isAuthenticated || !user?.sub) {
        setLoading(false);
        if (!isAuthenticated) {
            loginWithRedirect({ appState: { returnTo: '/MisPedidos' } });
        }
        return;
      }

      setLoading(true);
      try {
        const token = await getAccessTokenSilently({
          authorizationParams: {
            // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
          },
          timeoutInSeconds: 10, // Agregar timeout
        });
        const auth0IdParaPeticion = user.sub;
        console.log('[PedidoClienteView] Intentando obtener pedidos para auth0Id:', auth0IdParaPeticion);
        const url = `${backend_url}/pedidos/usuario/${auth0IdParaPeticion}`;
        console.log('[PedidoClienteView] URL de petición:', url);

        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'No se pudieron obtener los pedidos del cliente' }));
          throw new Error(errorData.message || 'Error al cargar pedidos');
        }
        const data = await response.json();
        setPedidos(Array.isArray(data) ? data : []);
      } catch (error: any) { // Tipar el error
        if (error.message === 'Timeout') {
          notify('La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.', 'error');
        } else {
          notify('Error al obtener el token de autenticación.', 'error');
        }
        console.error('Error en getAccessTokenSilently:', error);
        setPedidos([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPedidosCliente();
  }, [isAuthenticated, user?.sub, getAccessTokenSilently, loginWithRedirect]);

  const pedidosEnProceso = pedidos.filter(
    (p) => ['PENDIENTE_PAGO', 'PAGADO', 'PREPARACION', 'EN_CAMINO', 'PENDIENTE_ENTREGA'].includes(p.estado || '')
  );
  const pedidosFinalizados = pedidos.filter(
    (p) => ['COMPLETADO', 'CANCELADO', 'NOTA_CREDITO'].includes(p.estado || '')
  );

  const parsearFecha = (fecha: string | null | Date): Date => {
    if (!fecha) return new Date(0); 
    if (fecha instanceof Date) return fecha;
    return new Date(fecha.includes('T') ? fecha : fecha.replace(' ', 'T'));
  };

  const verDetalle = (pedidoId: string | number | undefined) => {
    if (!pedidoId) return;
    navigate(`/detalle-pedido/${pedidoId}`);
  };

  if (isLoading) {
    return (
      <div className="bg-dark-primary min-h-screen flex items-center justify-center p-4">
        <Loader texto="Cargando tus Órdenes Cyber..." />
      </div>
    );
  }

  if (!isAuthenticated && !isLoading) {
    return (
        <div className="bg-dark-primary min-h-screen flex flex-col items-center justify-center text-center p-8">
            <FontAwesomeIcon icon={faExclamationCircle} className="text-accent-cyan text-6xl mb-6" />
            <h2 className="text-3xl font-display text-text-dark-primary mb-3">Acceso Restringido</h2>
            <p className="text-text-dark-secondary mb-8 max-w-md">
                Debes iniciar sesión para ver el historial de tus pedidos.
            </p>
            <Button
                type="button"
                callback={() => loginWithRedirect({ appState: { returnTo: '/MisPedidos' } })}
                content="Iniciar Conexión Segura"
                className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-3 px-6 rounded-lg shadow-md hover:shadow-lg transition-all text-lg"
            />
        </div>
    );
  }

  const renderTablaPedidos = (listaPedidos: PedidoPlanilla[], titulo: string, iconoSeccion: any, esHistorial: boolean = false) => {
    const iconoColor = esHistorial ? 'text-text-dark-tertiary' : 'text-accent-cyan';
    const borderColor = esHistorial ? 'border-border-dark-text-input' : 'border-accent-cyan';
    const hoverBg = esHistorial ? 'hover:bg-dark-hover' : 'hover:bg-accent-cyan/10';

    return (
      <div className="mb-12">
        <h2 className={`mb-5 text-2xl md:text-3xl font-display ${iconoColor} flex items-center gap-3 pb-2 border-b-2 ${borderColor}`}>
          <FontAwesomeIcon icon={iconoSeccion} className={`mr-2 ${!esHistorial && 'animate-pulse'}`} />
          {titulo}
        </h2>
        {listaPedidos.length > 0 ? (
          <div className="bg-dark-surface rounded-xl shadow-card-dark overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full w-full text-left text-sm text-text-dark-secondary">
                <thead className="font-semibold uppercase text-xs text-text-dark-tertiary bg-dark-input">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Estado</th>
                    <th scope="col" className="px-5 py-3.5">ID Pedido</th>
                    <th scope="col" className="px-5 py-3.5">Fecha</th>
                    <th scope="col" className="px-5 py-3.5">Hora Estimada</th>
                    <th scope="col" className="px-5 py-3.5">Tipo Envío</th>
                    <th scope="col" className="px-5 py-3.5">Forma Pago</th>
                    <th scope="col" className="px-5 py-3.5">Total</th>
                    <th scope="col" className="px-5 py-3.5 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {listaPedidos
                    .sort((a, b) => parsearFecha(b.fechaAlta).getTime() - parsearFecha(a.fechaAlta).getTime())
                    .map((pedido) => {
                      const statusInfo = getStatusStylesForPlanilla(pedido.estado);
                      return (
                        <tr
                          key={pedido.id}
                          className={`transition-colors duration-150 ease-linear ${hoverBg}`}
                        >
                          <td className="px-5 py-4 whitespace-nowrap">
                            <span 
                                className={`px-2.5 py-1 text-xs font-bold rounded-full ${statusInfo.bgColor} ${statusInfo.textColor} border ${statusInfo.borderColor}`}>
                                {statusInfo.label}
                            </span>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap font-mono text-text-dark-primary">{String(pedido.id).substring(0, 8)}...</td>
                          <td className="px-5 py-4 whitespace-nowrap">{formatearFecha(pedido.fechaAlta)}</td>
                          <td className="px-5 py-4 whitespace-nowrap">{formatearHora(pedido.horaEstimadaFinalizacion) || '-'}</td>
                          <td className={`px-5 py-4 whitespace-nowrap font-semibold ${pedido.tipoEnvio === CartConstants.DELIVERY ? 'text-accent-magenta' : 'text-accent-cyan'}`}>
                            {pedido.tipoEnvio}
                          </td>
                          <td className={`px-5 py-4 whitespace-nowrap font-semibold ${pedido.formaPago === 'EFECTIVO' ? 'text-green-400' : 'text-sky-400'}`}>
                            {pedido.formaPago}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap font-bold text-text-dark-primary">
                            $ {Number(pedido.total).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-4 text-center whitespace-nowrap">
                            <Button
                              content={<><FontAwesomeIcon icon={faEye} className="mr-1.5" /> Ver</>}
                              className={`py-1.5 px-3 text-xs rounded-md font-semibold transition-all 
                                ${esHistorial 
                                  ? 'bg-dark-input hover:bg-dark-hover text-text-dark-secondary border border-border-dark-text-input' 
                                  : 'bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary'}`}
                              title="Ver detalle del pedido"
                              type="button"
                              callback={() => verDetalle(pedido.id)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
            <FontAwesomeIcon icon={faExclamationCircle} className="text-4xl text-text-dark-tertiary mb-4" />
            <p className="text-text-dark-secondary">
              {esHistorial ? 'No hay chips de memoria con pedidos anteriores.' : 'Tu terminal de pedidos está limpia. ¡Ninguna orden activa!'}
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-dark-primary py-10 px-4 md:px-6 lg:px-8 text-text-dark-primary font-body">
      <div className="container mx-auto max-w-5xl">
        <ToastAlert />
        <header className="mb-10 text-center md:text-left">
          <h1 className="text-4xl md:text-5xl font-display text-accent-cyan mb-2 flex items-center">
            <FontAwesomeIcon icon={faReceipt} className="mr-4" />
            Mis Pedidos CyberChic
          </h1>
          <p className="text-lg text-text-dark-secondary">
            Monitorea tus órdenes en proceso y revisa tu historial de transacciones.
          </p>
        </header>
        
        {renderTablaPedidos(pedidosEnProceso, 'Transmisiones Activas (En Proceso)', faHourglassHalf, false)}
        {renderTablaPedidos(pedidosFinalizados, 'Registros Archivados (Historial)', faHistory, true)}

      </div>
    </div>
  );
};
