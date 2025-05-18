import { useEffect, useState } from 'react';
import { PedidoPlanilla } from '../../Interfaces/ABM/PedidoPlanilla';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Button } from '../../components/Botones/Button';
import { useNavigate } from 'react-router-dom';
import { Loader } from '../../components/Loader/Loader';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTableList } from '@fortawesome/free-solid-svg-icons';
import { getTextColorByPedidoStatus } from '../../Utils/PlanillaUtils';
import CartConstants from '../../Utils/Constants/CartConstants';

export const PedidoClienteView = () => {
  const [pedidos, setPedidos] = useState<PedidoPlanilla[]>([]);
  const [isLoading, setLoading] = useState<boolean>(true);
  const navigate = useNavigate();

  // Nuevo método para traer pedidos por cliente
  const getPedidosByCliente = async (clienteId: string) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000/api'}/pedidos/cliente/${clienteId}`);
      if (!response.ok) throw new Error('No se pudieron obtener los pedidos del cliente');
      const data = await response.json();
      setPedidos(Array.isArray(data) ? data : []);
    } catch (err) {
      const error = err as Error;
      notify(error.message, 'error');
      setPedidos([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Cambia este ID por el del cliente que quieras probar
    const clienteId = 'b0a62546-8989-433e-a305-7842a76949dd';
    getPedidosByCliente(clienteId);
  }, []);

  // Separar pedidos en "En proceso" y "Historial"
  const pedidosEnProceso = pedidos.filter(
    (p) => ['PENDIENTE_PAGO', 'PAGADO', 'PREPARACION', 'EN_CAMINO', 'PENDIENTE_ENTREGA'].includes(p.estado || '')
  );
  const pedidosFinalizados = pedidos.filter(
    (p) => ['COMPLETADO', 'CANCELADO', 'NOTA_CREDITO'].includes(p.estado || '')
  );

  // Utilizar solo las propiedades existentes en PedidoPlanilla
  const getFecha = (pedido: any) => pedido.fechaAlta ? new Date(pedido.fechaAlta.replace(' ', 'T')).toLocaleString() : '-';
  const getHoraEstimada = (pedido: any) => {
    if (!pedido.horaEstimadaFinalizacion) return '-';
    const date = new Date(pedido.horaEstimadaFinalizacion.replace(' ', 'T'));
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Función para ver detalles del pedido
  const verDetalle = (pedidoId: string | number | undefined) => {
    if (!pedidoId) return;
    navigate(`/detalle-pedido/${pedidoId}`);
  };

  return (
    <div className="relative flex w-full flex-1 flex-col gap-5 bg-neutral-100 px-5 pt-5 dark:bg-neutral-800 sm:px-8 md:px-16 ">
      {isLoading ? (
        <Loader texto="Cargando los pedidos..." closeLoading={setLoading} showCloseLoading={true} />
      ) : (
        <div className="flex-col">
          <h1 className="flex items-center gap-3 text-3xl font-extrabold uppercase text-black dark:text-neutral-50 mb-6">
            <FontAwesomeIcon icon={faTableList} />
            Mis Pedidos
          </h1>

          {/* Pedidos en proceso */}
          <div className="mb-10">
            <h2 className="mb-3 text-2xl font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full bg-amber-500 animate-pulse"></span>
              En proceso
            </h2>
            {pedidosEnProceso.length > 0 ? (
              <section className="rounded-lg bg-white dark:bg-neutral-900 shadow-lg overflow-x-auto">
                <table className="min-w-full table-fixed text-left text-sm font-light">
                  <thead className="font-medium uppercase">
                    <tr className="border-b-4 border-b-amber-300 text-neutral-900 dark:border-b-amber-600 dark:text-neutral-100">
                      <th className="px-6 py-4">Estado</th>
                      <th className="px-6 py-4">Fecha de Inicio</th>
                      <th className="px-6 py-4">Última Modificación</th>
                      <th className="px-6 py-4">Tipo de Envío</th>
                      <th className="px-6 py-4">Forma de Pago</th>
                      <th className="px-6 py-4">Hora Estimada</th>
                      <th className="px-6 py-4">Monto Total</th>
                      <th className="px-6 py-4">Detalles</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidosEnProceso
                      .sort((a, b) => new Date(b.fechaAlta || '').getTime() - new Date(a.fechaAlta || '').getTime())
                      .map((pedido) => (
                        <tr
                          className="border-b border-b-neutral-200 transition-colors duration-100 ease-linear odd:bg-neutral-50 even:bg-neutral-100 hover:bg-amber-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:hover:bg-amber-900"
                          key={pedido.id}
                        >
                          <td className={`px-6 py-4 ${getTextColorByPedidoStatus(pedido.estado)} font-bold`}>{pedido.estado}</td>
                          <td className="px-6 py-4">{getFecha(pedido)}</td>
                          <td className="px-6 py-4">{pedido.fechaModificacion ? new Date(pedido.fechaModificacion.replace(' ', 'T')).toLocaleString() : '-'}</td>
                          <td className={`px-6 py-4 ${pedido.tipoEnvio === CartConstants.DELIVERY ? 'text-rose-500' : 'text-amber-500'} font-semibold`}>{pedido.tipoEnvio}</td>
                          <td className={`px-6 py-4 ${pedido.formaPago === 'EFECTIVO' ? 'text-green-500' : 'text-blue-500'} font-semibold`}>{pedido.formaPago}</td>
                          <td className="px-6 py-4">{getHoraEstimada(pedido)}</td>
                          <td className="px-6 py-4 font-bold text-green-500">$ {Number(pedido.total).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                          <td className="px-6 py-4 text-center">
                            <Button
                              content="Ver"
                              color="amarillo"
                              type="button"
                              callback={() => verDetalle(pedido.id)}
                              textSize="text-base"
                            />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </section>
            ) : (
              <div className="rounded bg-amber-100 text-amber-800 p-6 text-center font-semibold dark:bg-amber-900 dark:text-amber-100">
                No tienes pedidos en proceso actualmente.
              </div>
            )}
          </div>

          {/* Historial de pedidos */}
          <div>
            <h2 className="mb-3 text-2xl font-bold text-neutral-700 dark:text-neutral-200 flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full bg-neutral-400"></span>
              Historial
            </h2>
            {pedidosFinalizados.length > 0 ? (
              <section className="rounded-lg bg-white dark:bg-neutral-900 shadow-lg overflow-x-auto">
                <table className="min-w-full table-fixed text-left text-sm font-light">
                  <thead className="font-medium uppercase">
                    <tr className="border-b-4 border-b-neutral-300 text-neutral-900 dark:border-b-neutral-600 dark:text-neutral-100">
                      <th className="px-6 py-4">Estado</th>
                      <th className="px-6 py-4">Fecha de Inicio</th>
                      <th className="px-6 py-4">Última Modificación</th>
                      <th className="px-6 py-4">Tipo de Envío</th>
                      <th className="px-6 py-4">Forma de Pago</th>
                      <th className="px-6 py-4">Hora Estimada</th>
                      <th className="px-6 py-4">Monto Total</th>
                      <th className="px-6 py-4">Detalles</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidosFinalizados
                      .sort((a, b) => new Date(b.fechaAlta || '').getTime() - new Date(a.fechaAlta || '').getTime())
                      .map((pedido) => (
                        <tr
                          className="border-b border-b-neutral-200 transition-colors duration-100 ease-linear odd:bg-neutral-50 even:bg-neutral-100 hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-900"
                          key={pedido.id}
                        >
                          <td className={`px-6 py-4 ${getTextColorByPedidoStatus(pedido.estado)} font-bold`}>{pedido.estado}</td>
                          <td className="px-6 py-4">{getFecha(pedido)}</td>
                          <td className="px-6 py-4">{pedido.fechaModificacion ? new Date(pedido.fechaModificacion.replace(' ', 'T')).toLocaleString() : '-'}</td>
                          <td className={`px-6 py-4 ${pedido.tipoEnvio === CartConstants.DELIVERY ? 'text-rose-500' : 'text-amber-500'} font-semibold`}>{pedido.tipoEnvio}</td>
                          <td className={`px-6 py-4 ${pedido.formaPago === 'EFECTIVO' ? 'text-green-500' : 'text-blue-500'} font-semibold`}>{pedido.formaPago}</td>
                          <td className="px-6 py-4">{getHoraEstimada(pedido)}</td>
                          <td className="px-6 py-4 font-bold text-green-500">$ {Number(pedido.total).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                          <td className="px-6 py-4 text-center">
                            <Button
                              content="Ver"
                              color="amarillo"
                              type="button"
                              callback={() => verDetalle(pedido.id)}
                              textSize="text-base"
                            />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </section>
            ) : (
              <div className="rounded bg-neutral-200 text-neutral-700 p-6 text-center font-semibold dark:bg-neutral-800 dark:text-neutral-200">
                No tienes historial de pedidos finalizados.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
