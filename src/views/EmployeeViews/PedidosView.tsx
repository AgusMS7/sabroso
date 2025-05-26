import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faListAlt, faBan, faArrowLeft, faFilterCircleXmark, faClipboardQuestion } from '@fortawesome/free-solid-svg-icons';
import { PedidoPlanilla } from '../../Interfaces/ABM/PedidoPlanilla';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';
import { PedidoStatus, statusMapping, getStatusStylesForPlanilla, EstadosSelectFiltro } from '../../Utils/PlanillaUtils.tsx';
import {
  anularPedido,
  getPedidos,
  cambiarEstadoPedido 
} from '../../API/Requests/PlanillaRequests/PedidoRequests';
import { useUser } from '../../context/UserProvider';
import { useAuth0 } from '@auth0/auth0-react';
import { AxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import CartConstants from '../../Utils/Constants/CartConstants';
import { formatearFecha } from '../../Utils/DateUtils';
import { ConfirmationModal } from '../../components/Modal/ConfirmationModal';

export const PedidosView = () => {  
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [pedidos, setPedidos] = useState<PedidoPlanilla[]>([]);
  const [filtroEstado, setFiltroEstado] = useState<string>('TODOS');
  const { getAccessTokenSilently } = useAuth0();

  const fetchPedidos = async (estadoQuery?: string | null, attempt = 1) => {
    setIsLoading(true);
    try {
      const token = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, 
        },
      });
      const estadoParaAPI = (estadoQuery === 'TODOS' || !estadoQuery) ? null : estadoQuery;
      console.log(`[fetchPedidos] Attempt ${attempt} para estado: ${estadoParaAPI || 'TODOS'}`);
      const data: PedidoPlanilla[] = await getPedidos(estadoParaAPI, token);
      
      const pedidosOrdenados = data.sort((a: PedidoPlanilla, b: PedidoPlanilla) => 
        new Date(b.fechaAlta || 0).getTime() - new Date(a.fechaAlta || 0).getTime()
      );
      setPedidos(pedidosOrdenados);
      setIsLoading(false); // Desactivar isLoading aquí tras éxito

    } catch (err) {
      console.error(`[fetchPedidos] Error en intento ${attempt} al obtener pedidos:`, err);
      const axiosError = err as AxiosError<any>; 
      
      if (axiosError.message === 'Timeout' && attempt < 3) {
        notify(`Timeout obteniendo pedidos (intento ${attempt}). Reintentando...`, 'warning');
        setTimeout(() => fetchPedidos(estadoQuery, attempt + 1), 2000 * attempt);
      } else {
        notify(axiosError.response?.data?.message || `Error al obtener pedidos (intento ${attempt})`, 'error');
        setPedidos([]); 
        setIsLoading(false); // Desactivar isLoading aquí en error final
      }
    } 
    // No hay finally para setIsLoading, se maneja en los bloques try/catch
  };

  const handleCambiarEstado = async (idPedido: number, nuevoEstado: string) => {
    try {
      const token = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente para evitar errores de autorización
        },
      });
      await cambiarEstadoPedido(idPedido, nuevoEstado, token);
      notify('Estado del pedido actualizado correctamente', 'success');
      fetchPedidos(filtroEstado); 
    } catch (err) {
      console.error('Error al cambiar estado del pedido:', err);
      const axiosError = err as AxiosError<any>; 
      notify(axiosError.response?.data?.message || 'Error al cambiar el estado', 'error');
    }
  };

  const handleAnularPedido = async (idPedido: number) => {
    try {
      const token = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente para evitar errores de autorización
        },
      });
      await anularPedido(idPedido, token);
      notify('Pedido anulado correctamente', 'success');
      fetchPedidos(filtroEstado);
    } catch (err) {
      const axiosError = err as AxiosError<any>; 
      notify(axiosError.response?.data?.message || 'Error al anular el pedido', 'error');
    }
  };
  
  useEffect(() => {
    fetchPedidos(filtroEstado);
  }, [filtroEstado]);

  const handleFiltroChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFiltroEstado(e.target.value as string);
  };

  const resetFiltro = () => {
    setFiltroEstado('TODOS');
  };

  if (isLoading && pedidos.length === 0) { 
    return <Loader texto="Cargando pedidos CyberChic..." />;
  }

  return (
    <div className="bg-dark-primary min-h-screen py-8 px-4 md:px-6 lg:px-8 font-body">
      <div className="max-w-full mx-auto">
        <div className="mb-6 flex justify-start">
          <Button 
            type="button"
            callback={() => navigate('/employee')} 
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver al Dashboard</>}
            className="bg-dark-surface hover:bg-dark-hover text-text-dark-secondary font-medium py-2 px-4 rounded-lg shadow-sm hover:shadow-card-dark transition-all"
          />
        </div>

        <header className="mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <h1 className="text-3xl md:text-4xl font-display text-accent-cyan flex items-center">
            <FontAwesomeIcon icon={faListAlt} className="mr-3" />
            Planilla de Pedidos CyberChic
          </h1>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            <EstadosSelectFiltro
                value={filtroEstado}
                callback={handleFiltroChange}
            />
            {filtroEstado !== 'TODOS' && (
              <Button
                type="button"
                title="Quitar Filtro"
                content={<FontAwesomeIcon icon={faFilterCircleXmark} />}
                className="bg-dark-surface hover:bg-dark-hover text-accent-magenta p-2.5 rounded-lg shadow-sm transition-colors"
                callback={resetFiltro}
              />
            )}
          </div>
        </header>

        {isLoading && pedidos.length > 0 && <Loader texto="Actualizando lista de pedidos..." />} 

        {!isLoading && pedidos.length === 0 && (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-10 text-center flex flex-col items-center">
            <FontAwesomeIcon icon={faClipboardQuestion} className="text-6xl text-text-dark-secondary mb-6" />
            <h2 className="text-2xl font-display text-text-dark-primary mb-2">
              {filtroEstado === 'TODOS' ? 'No hay pedidos registrados' : `No hay pedidos con estado: ${statusMapping[filtroEstado as PedidoStatus]?.label || filtroEstado}`}
            </h2>
            <p className="text-text-dark-secondary max-w-md">
              {filtroEstado === 'TODOS' 
                ? 'Cuando se registre un nuevo pedido, aparecerá aquí.' 
                : 'Intenta con otro filtro o revisa más tarde.'}
            </p>
            {filtroEstado !== 'TODOS' && (
                <Button
                type="button"
                content='Mostrar Todos los Pedidos'
                className="mt-6 bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-5 rounded-lg shadow-md"
                callback={resetFiltro}
                />
            )}
          </div>
        )}

        {!isLoading && pedidos.length > 0 && (
          <div className="bg-dark-surface rounded-xl shadow-card-dark overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-dark-hover">
                  <tr>
                    {['ID', 'Total', 'Estado', 'Fecha Alta', 'Últ. Modif.', 'Envío', 'Pago', 'Acciones'].map(header => (
                        <th key={header} scope="col" className="px-5 py-3 text-xs font-semibold text-text-dark-secondary uppercase tracking-wider whitespace-nowrap">
                            {header}
                        </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {pedidos.map((pedido: PedidoPlanilla) => {
                    const estiloEstado = getStatusStylesForPlanilla(pedido.estado as PedidoStatus);
                    const esModificable = ![PedidoStatus.COMPLETADO, PedidoStatus.NOTA_CREDITO, PedidoStatus.CANCELADO].includes(pedido.estado as PedidoStatus);

                    return (
                      <tr key={pedido.id} className="hover:bg-dark-hover/70 transition-colors duration-150">
                        <td className="px-5 py-4 whitespace-nowrap font-bold text-accent-cyan">
                            <Link to={`/employee/pedidos/${pedido.id}`} className="hover:underline">
                                #{pedido.id}
                            </Link>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-emerald-400 font-semibold">
                          ${Number(pedido.total || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap min-w-[200px]">
                          {esModificable ? (
                            <select 
                                value={pedido.estado || ''}
                                onChange={(e) => handleCambiarEstado(Number(pedido.id), e.target.value as string)}
                                className={`w-full appearance-none rounded-md py-1.5 pl-3 pr-8 text-xs font-semibold shadow-sm 
                                            focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-offset-dark-surface focus:ring-accent-cyan 
                                            transition-colors duration-200 
                                            ${estiloEstado.bgColor} ${estiloEstado.textColor} border ${estiloEstado.borderColor}`}
                            >
                                <option value={pedido.estado || ''} hidden>{statusMapping[pedido.estado as PedidoStatus]?.label || pedido.estado}</option>
                                
                                {statusMapping[pedido.estado as PedidoStatus]?.transiciones?.map(estadoTransicion => (
                                    <option key={estadoTransicion} value={estadoTransicion}>
                                        {statusMapping[estadoTransicion]?.label}
                                    </option>
                                ))}
                                {!statusMapping[pedido.estado as PedidoStatus]?.transiciones?.length && Object.entries(statusMapping)
                                  .filter(([key, val]) => val.esInicial || key === pedido.estado)
                                  .map(([key, statusMeta])=> (
                                    key !== pedido.estado && <option key={key} value={key}>{statusMeta.label}</option>
                                  ))
                                }
                            </select>
                          ) : (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${estiloEstado.bgColor} ${estiloEstado.textColor}`}>
                              <FontAwesomeIcon icon={estiloEstado.icon} className="mr-1.5" />
                              {estiloEstado.label}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-text-dark-secondary">{formatearFecha(pedido.fechaAlta)}</td>
                        <td className="px-5 py-4 whitespace-nowrap text-text-dark-secondary">{formatearFecha(pedido.fechaModificacion)}</td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold 
                            ${pedido.tipoEnvio === CartConstants.DELIVERY ? 'bg-sky-500/20 text-sky-400' : 'bg-purple-500/20 text-purple-400'}
                          `}>
                            {pedido.tipoEnvio === CartConstants.DELIVERY ? 'Delivery' : 'Retiro'}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold 
                            ${pedido.formaPago === CartConstants.EFECTIVO ? 'bg-emerald-500/20 text-emerald-400' : 'bg-cyan-500/20 text-cyan-400'}
                          `}>
                            {pedido.formaPago}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-center space-x-2">
                          <Link to={`/employee/pedidos/${pedido.id}`} title="Ver Detalle">
                            <Button 
                                type="button"
                                content={<FontAwesomeIcon icon={faEye} />} 
                                className="text-accent-cyan hover:text-accent-cyan-hover p-2 rounded-md transition-colors"
                            />
                          </Link>
                          {esModificable && (
                            <ConfirmationModal
                                triggerButtonContent={<FontAwesomeIcon icon={faBan} />}
                                triggerButtonClassName="text-accent-magenta hover:text-accent-magenta-hover p-2 rounded-md transition-colors"
                                callback={() => handleAnularPedido(Number(pedido.id))}
                                contentText="Confirmar Anulación de Pedido"
                                confirmationText="Sí, Anular Pedido"
                                aditionalInfo={`Estás a punto de anular el pedido #${pedido.id}. Esta acción no se puede deshacer.`}
                                confirmButtonClassName="bg-accent-magenta hover:bg-accent-magenta-hover text-white"
                                cancelButtonClassName="bg-dark-input hover:bg-dark-hover text-text-dark-secondary"
                            />
                          )}
                        </td>
                      </tr>
                    )}
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
