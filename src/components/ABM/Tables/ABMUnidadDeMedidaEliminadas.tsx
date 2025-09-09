import { useEffect, useState, useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { unidadMedidaService } from '../../../API/Services/UnidadMedidaService';
import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida';
import { ABMPageHeader } from '../Common/ABMPageHeader';
import { faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { PaginationControls } from '../../Pagination/PaginationControls';

export const ABMUnidadDeMedidaEliminadas = () => {
  const { getAccessTokenSilently } = useAuth0();
  const [items, setItems] = useState<UnidadDeMedida[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 15;

  const load = useCallback(async (p = 1) => {
    setIsLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const resp = await unidadMedidaService.getPaginated(p, limit, undefined, token, { includeDeleted: true, onlyDeleted: true });
      setItems(resp.data || []);
      setTotalItems(resp.total);
      setTotalPages(resp.totalPages || Math.ceil(resp.total / resp.limit));
      setPage(resp.page);
    } catch (e:any) {
      notify(e.message || 'Error al cargar unidades eliminadas', 'error');
    } finally { setIsLoading(false); }
  }, []);

  useEffect(() => { load(1); }, [load]);

  const restore = async (id?: string) => {
    if (!id) return;
    try {
      const token = await getAccessTokenSilently();
      await unidadMedidaService.restore(id, token);
      load(page);
    } catch (e:any) { notify(e.message || 'Error al restaurar', 'error'); }
  };

  return (
    <div className="bg-dark-primary p-4 md:p-8 lg:p-12 font-body min-h-screen">
      <div className="max-w-screen-xl mx-auto">
        <ABMPageHeader
          title="Unidades de Medida Eliminadas"
          subtitle="Listado de unidades actualmente desactivadas"
          addLink="/employee/ABM/UnidadDeMedida"
          addTitle="Volver a Activas"
          icon={faTrashCan}
          backPath="/employee/ABM/UnidadDeMedida"
          totalLabel={`Total: ${totalItems}`}
        />
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-80 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={45} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando unidades eliminadas...</p>
          </div>
        ) : items.length ? (
          <div className="space-y-6">
            <div className="overflow-x-auto bg-dark-surface rounded-xl shadow-card-dark border border-border-dark-subtle">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-dark-primary/60 text-text-dark-secondary uppercase text-[11px] tracking-wide">
                  <tr>
                    <th className="px-5 py-3 font-semibold">ID</th>
                    <th className="px-5 py-3 font-semibold">Denominación</th>
                    <th className="px-5 py-3 font-semibold">Abreviatura</th>
                    <th className="px-5 py-3 font-semibold text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {items.map(u => (
                    <tr key={u.id} className="odd:bg-dark-primary/10 hover:bg-dark-primary/30 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-text-dark-secondary">{u.id}</td>
                      <td className="px-5 py-3 text-text-dark-primary">{u.denominacion}</td>
                      <td className="px-5 py-3">{u.abreviatura}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-center">
                          <Button
                            type="button"
                            content="Restaurar"
                            callback={() => restore(u.id as string)}
                            className="bg-green-500/20 hover:bg-green-500/40 text-green-400 text-xs font-semibold px-3 py-1.5 rounded-md"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls currentPage={page} totalPages={totalPages} totalItems={totalItems} itemsPerPage={limit} onPageChange={p => load(p)} />
          </div>
        ) : (
          <div className="text-center py-16 bg-dark-surface rounded-xl shadow-card-dark">
            <h3 className="text-xl font-display text-text-dark-primary mb-2">No hay unidades eliminadas</h3>
            <p className="text-text-dark-secondary text-sm">Cuando elimines unidades de medida aparecerán aquí para poder restaurarlas.</p>
            <Button type="button" content="Ver Activas" callback={() => window.location.assign('/employee/ABM/UnidadDeMedida')} className="mt-6 bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg font-semibold" />
          </div>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
