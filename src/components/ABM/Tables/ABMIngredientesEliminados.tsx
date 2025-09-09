import { useEffect, useState, useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useSucursal } from '../../../context/SucursalProvider';
import { insumoService } from '../../../API/Services/InsumoService';
import { InsumoDto } from '../../../Interfaces/ABM/Insumo';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { ABMPageHeader } from '../Common/ABMPageHeader';
import { faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';

export const ABMIngredientesEliminados = () => {
  const { sucursalActiva } = useSucursal();
  const { getAccessTokenSilently } = useAuth0();
  const [insumos, setInsumos] = useState<InsumoDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 12;

  const load = useCallback(async (p = 1) => {
    if (!sucursalActiva) return;
    setIsLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const resp = await insumoService.getInsumosPaginated({ page: p, limit, includeDeleted: true, onlyDeleted: true }, token);
      setInsumos(resp.data || []);
      setTotalPages(Math.ceil(resp.total / resp.limit));
      setTotalItems(resp.total);
      setPage(resp.page);
    } catch (e:any) {
      notify(e.message || 'Error al cargar insumos eliminados', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [sucursalActiva, limit]);

  useEffect(() => { load(1); }, [load]);

  const restore = async (id?: string) => {
    if (!id) return;
    try {
      const token = await getAccessTokenSilently();
      await insumoService.restoreInsumo(id, token);
      load(page);
    } catch (e:any) { notify(e.message || 'Error al restaurar', 'error'); }
  };

  return (
    <div className="bg-dark-primary p-4 md:p-8 lg:p-12 font-body min-h-screen">
      <div className="max-w-screen-xl mx-auto">
        <ABMPageHeader
          title="Insumos Eliminados"
          subtitle="Listado de insumos actualmente desactivados"
          addLink="/employee/ABM/Ingredientes"
          addTitle="Volver a Activos"
          icon={faTrashCan}
          backPath="/employee/ABM/Ingredientes"
          totalLabel={`Total: ${totalItems}`}
        />
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando insumos eliminados...</p>
          </div>
        ) : insumos.length ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {insumos.map(i => (
                <div key={i.id} className="bg-dark-surface border border-border-dark-subtle rounded-lg p-4 flex flex-col gap-3 shadow-card-dark">
                  <div className="flex items-center gap-3">
                    <img src={i.urlImagen?.toString() || '/placeholder-image.svg'} alt={i.denominacion?.toString()} className="w-14 h-14 object-cover rounded-md bg-dark-primary border border-border-dark-subtle" />
                    <div className="flex-1">
                      <h4 className="text-text-dark-primary font-semibold text-sm line-clamp-2">{i.denominacion}</h4>
                      <p className="text-[11px] text-text-dark-secondary">{i.unidadMedida?.denominacion}</p>
                    </div>
                  </div>
                  <div className="flex justify-between text-[11px] text-text-dark-secondary">
                    <span>Stock: <strong className="text-text-dark-primary">{i.stockActual}</strong></span>
                    {i.esParaElaborar ? <span className="text-accent-orange">Para elaborar</span> : <span className="text-accent-cyan">Vendible</span>}
                  </div>
                  <Button type="button" content="Restaurar" callback={() => restore(i.id)} className="w-full bg-green-500/20 text-green-400 hover:bg-green-500/40 py-1.5 rounded-md text-xs font-semibold" />
                </div>
              ))}
            </div>
            <PaginationControls currentPage={page} totalPages={totalPages} totalItems={totalItems} itemsPerPage={limit} onPageChange={p => load(p)} />
          </div>
        ) : (
          <div className="text-center py-16 bg-dark-surface rounded-xl shadow-card-dark">
            <h3 className="text-xl font-display text-text-dark-primary mb-2">No hay insumos eliminados</h3>
            <p className="text-text-dark-secondary text-sm">Cuando elimines insumos aparecerán aquí para poder restaurarlos.</p>
            <Button type="button" content="Ver Insumos Activos" callback={() => window.location.assign('/employee/ABM/Ingredientes')} className="mt-6 bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg font-semibold" />
          </div>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
