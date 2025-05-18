import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faEye, faFaceSadCry, faTruck, faXmark } from '@fortawesome/free-solid-svg-icons';
import { PedidoPlanilla } from '../../Interfaces/ABM/PedidoPlanilla';
import { Loader } from '../../components/Loader/Loader';
import { Button } from '../../components/Botones/Button';
import { EstadosSelect, EstadosSelectFiltro, PedidoStatus } from '../../Utils/PlanillaUtils';
import { backend_url } from '../../Utils/ConstUtils';
import {
  anularPedido,
  getPedidos,
} from '../../API/Requests/PlanillaRequests/PedidoRequests';
import { useUser } from '../../context/UserProvider';
import { employeeRoles } from '../../Utils/Constants/UserRoles';
import { useAuth0 } from '@auth0/auth0-react';
import axios, { AxiosError } from 'axios';
import { Link } from 'react-router-dom';
import CartConstants from '../../Utils/Constants/CartConstants';

export const PedidosView = () => {
  const { userRole } = useUser();
  const [isLoading, setIsLoading] = useState(false);
  const [pedidos, setPedidos] = useState<PedidoPlanilla[]>([]);
  const [estado, setEstado] = useState<PedidoStatus | null>(null);
  const { getAccessTokenSilently } = useAuth0();

  const setDataByRole = async () => {
    setIsLoading(true);
    try {
      const response = await getPedidos(null);
      let data = response && Array.isArray(response.data) ? response.data : (Array.isArray(response) ? response : []);
      if (!Array.isArray(data)) data = [];
      setPedidos(data);
    } catch (err) {
      console.error(err);
      notify('Error al obtener pedidos', 'error');
      setPedidos([]);
    }
    setIsLoading(false);
  };

  const setEstadoDePedido = async (estado: string | null, id?: number) => {
    try {
      await axios.put(backend_url + '/pedidos/cambiar-estado', null, {
        params: {
          id: id,
          estado: estado,
        }
      });
      notify('Se cambió el estado', 'info');
      setDataByRole();
    } catch (err) {
      const selectElement = document.getElementById(
        `selectEstado${id}`
      ) as HTMLSelectElement;
      selectElement.selectedIndex = 0;
      notify('Error al cambiar el estado', 'error');
    }
  };

  const getFiltered = async (estado: string) => {
    setIsLoading(true);
    try {
      const response = await getPedidos(estado);
      let data = response && Array.isArray(response.data) ? response.data : (Array.isArray(response) ? response : []);
      if (!Array.isArray(data)) data = [];
      setPedidos(data);
    } catch (err) {
      const axiosError = err as AxiosError;
      notify(axiosError.message, 'error');
      setPedidos([]);
    }
    setIsLoading(false);
  };
  
  useEffect(() => {
    setDataByRole();
  }, []);

  const resetSelect = () => {
    setDataByRole();
    setEstado(null);
    const selectElement = document.getElementById('selectFiltro') as HTMLSelectElement;
    selectElement.selectedIndex = 0;
  };

  return (
    <div className="relative flex w-full flex-1 flex-col gap-8 bg-gradient-to-br from-neutral-100 via-neutral-200 to-neutral-300 px-2 pt-8 dark:from-neutral-900 dark:via-neutral-800 dark:to-neutral-700 sm:px-8 md:px-16 min-h-screen">
      {isLoading && (
        <Loader
          texto="Cargando los pedidos..."
          closeLoading={setIsLoading}
          showCloseLoading={true}
        />
      )}
      <div className="flex flex-col items-center justify-between gap-6 md:flex-row md:gap-0">
        <h1 className="flex items-center gap-3 text-3xl font-extrabold uppercase text-black dark:text-neutral-50 drop-shadow-md">
          <FontAwesomeIcon icon={faTruck} />
          Pedidos
        </h1>
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <label className="flex items-center gap-3 text-lg font-semibold dark:text-neutral-100">
            Filtrar:
            <div className="relative">
              <EstadosSelectFiltro
                pedido={null}
                callback={(e) => {
                  getFiltered(e.target.value);
                  setEstado(e.target.value as PedidoStatus);
                }}
                className="appearance-none rounded-lg border-2 border-neutral-300 bg-white px-4 py-2 pr-8 text-base font-bold text-neutral-800 shadow-md transition-all focus:border-blue-500 focus:outline-none dark:bg-neutral-900 dark:text-neutral-100 dark:border-neutral-600 dark:focus:border-blue-400"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 dark:text-neutral-300">
                ▼
              </span>
            </div>
          </label>
          <Button
            type="button"
            content={'Mostrar todos'}
            color="negro"
            textSize="text-lg"
            callback={() => {
              resetSelect();
            }}
          />
        </div>
      </div>
      {estado !== null && (
        <h2 className="flex items-center gap-3 text-xl font-extrabold uppercase text-neutral-900 dark:text-neutral-50">
          Filtrado por : <span className="text-rose-500">{estado}</span>
        </h2>
      )}
      <ToastAlert />
      {pedidos.length != 0 ? (
        <div className="mb-10 flex flex-col gap-y-1 overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-neutral-900 dark:shadow-md dark:shadow-neutral-700">
          <div className="overflow-x-auto">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden">
                <table className="min-w-full table-fixed bg-white text-left text-base font-light dark:bg-neutral-900">
                  <thead className="bg-neutral-200 font-bold uppercase dark:bg-neutral-800">
                    <tr className="border-b-4 border-b-neutral-400 dark:border-b-neutral-600">
                      <th className="px-6 py-4 text-neutral-700 dark:text-neutral-50">ID</th>
                      <th className="px-6 py-4 text-neutral-700 dark:text-neutral-50">Total</th>
                      <th className="px-6 py-4 text-neutral-700 dark:text-neutral-50">Estado</th>
                      <th className="px-6 py-4 text-neutral-700 dark:text-neutral-50">Fecha de Alta</th>
                      <th className="px-6 py-4 text-neutral-700 dark:text-neutral-50">Fecha de Modificación</th>
                      <th className="px-6 py-4 text-neutral-700 dark:text-neutral-50">Tipo de Entrega</th>
                      <th className="px-6 py-4 text-neutral-700 dark:text-neutral-50">Medio de Pago</th>
                      <th className="px-6 py-4 text-center text-neutral-700 dark:text-neutral-50">Pedido Finalizado</th>
                      <th className="px-6 py-4 text-neutral-700 dark:text-neutral-50">Ver detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidos.map((pedido) => (
                      <tr
                        className="border-b border-b-neutral-200 odd:bg-neutral-100 even:bg-neutral-50 hover:bg-neutral-200 dark:border-b-neutral-700 dark:odd:bg-neutral-800 dark:even:bg-neutral-900 dark:hover:bg-neutral-700 transition-colors"
                        key={pedido.id}
                      >
                        <td className="px-6 py-4">{pedido.id}</td>
                        <td className="px-6 py-4">{pedido.total}</td>
                        <td className="px-6 py-4">
                          {pedido.estado !== PedidoStatus.COMPLETADO &&
                          pedido.estado !== PedidoStatus.NOTA_CREDITO &&
                          pedido.estado !== PedidoStatus.CANCELADO ? (
                            <div className="flex gap-5">
                              {userRole !== employeeRoles.CAJERO ? (
                                <EstadosSelect
                                  pedido={pedido}
                                  callback={(e) => {
                                    setEstadoDePedido(e.target.value, Number(pedido.id));
                                  }}
                                />
                              ) : (
                                <span className="fontBebas text-xl text-neutral-900 dark:text-neutral-100">
                                  {pedido.estado}
                                </span>
                              )}
                            </div>
                          ) : (
                            <h2 className="flex gap-3 py-2 pr-8 text-xl font-bold">
                              {pedido.estado === PedidoStatus.COMPLETADO ? (
                                <FontAwesomeIcon icon={faCheck} size="lg" />
                              ) : (
                                <FontAwesomeIcon icon={faXmark} size="lg" />
                              )}
                              {pedido.estado}
                            </h2>
                          )}
                        </td>

                        <td className="px-6 py-4">{pedido.fechaAlta}</td>
                        <td className="px-6 py-4">{pedido.fechaModificacion}</td>
                        <td
                          className={`px-6 py-4 ${
                            pedido.tipoEnvio === CartConstants.DELIVERY
                              ? 'text-rose-500'
                              : 'text-amber-500'
                          } font-semibold `}
                        >
                          {pedido.tipoEnvio}
                        </td>
                        <td
                          className={`px-6 py-4 ${
                            pedido.formaPago === 'EFECTIVO' ? 'text-green-500' : 'text-blue-500'
                          } font-semibold `}
                        >
                          {pedido.formaPago}
                        </td>
                        <td className="px-6 py-4">
                          <div className="m-0 flex h-full items-center justify-center gap-16 p-0">
                            {userRole === employeeRoles.DELIVERY && (
                              <>
                                <Button
                                  type="button"
                                  color="verde"
                                  content={
                                    <p className="flex gap-3">
                                      Confirmar finalizado
                                      <FontAwesomeIcon icon={faXmark} size="lg" />
                                    </p>
                                  }
                                  callback={() => {
                                    setEstadoDePedido(PedidoStatus.COMPLETADO, Number(pedido.id));
                                  }}
                                />
                              </>
                            )}
                            {[employeeRoles.ADMINISTRADOR, employeeRoles.CAJERO].includes(
                              userRole
                            ) && (
                              <>
                                {pedido.estado !== PedidoStatus.COMPLETADO &&
                                pedido.estado !== PedidoStatus.NOTA_CREDITO &&
                                pedido.estado !== PedidoStatus.CANCELADO ? (
                                  <>
                                    <Button
                                      type="button"
                                      color="verde"
                                      content={
                                        <p className="flex gap-3">
                                          Confirmar finalizado
                                          <FontAwesomeIcon icon={faXmark} size="lg" />
                                        </p>
                                      }
                                      callback={() => {
                                        setEstadoDePedido(PedidoStatus.COMPLETADO, Number(pedido.id));
                                      }}
                                    />
                                    <Button
                                      type="button"
                                      color="rojo"
                                      content={
                                        <p className="flex gap-3">
                                          Anular pedido
                                          <FontAwesomeIcon icon={faXmark} size="lg" />
                                        </p>
                                      }
                                      callback={() => {
                                        getAccessTokenSilently()
                                          .then(async () => {
                                            anularPedido(Number(pedido.id));
                                          })
                                          .catch((err) => {
                                            const error = err as AxiosError;
                                            notify(error.message, 'error');
                                          });
                                      }}
                                    />
                                  </>
                                ) : (
                                  <h5 className="text- flex gap-3 md:text-xl">
                                    Pedido {pedido.estado}
                                    {pedido.estado === PedidoStatus.COMPLETADO ? (
                                      <FontAwesomeIcon icon={faCheck} size="lg" />
                                    ) : (
                                      <FontAwesomeIcon icon={faXmark} size="lg" />
                                    )}
                                  </h5>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Link
                            to={`/employee/Planilla/Pedidos/${pedido.id}`}
                            className="flex justify-center"
                          >
                            <Button
                              color="verde"
                              type="button"
                              content={
                                <FontAwesomeIcon
                                  icon={faEye}
                                  size="sm"
                                  style={{ color: '#ffffff' }}
                                />
                              }
                            />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <h2
          className="my-6 rounded-md bg-rose-700 p-2 text-center font-semibold text-zinc-100
    shadow-lg"
        >
          <FontAwesomeIcon icon={faFaceSadCry} size="lg" /> Lo siento! No hay información disponible
        </h2>
      )}
    </div>
  );
};
