import { useEffect, useState, useCallback, useRef } from 'react';
import { ArticuloManufacturadoDto } from '../../../API/Types/articulo.types';
import { ArticuloManufacturadoService } from '../../../API/Services/ArticuloManufacturadoService';
import { useSucursal } from '../../../context/SucursalProvider';
import { useAuth0 } from '@auth0/auth0-react';
import { Button } from '../../Botones/Button';
import { Link } from 'react-router-dom';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { ABMPageHeader } from '../Common/ABMPageHeader';
import { faBoxesStacked, faRotateLeft } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { MoonLoader } from 'react-spinners';
import { PaginationControls } from '../../Pagination/PaginationControls';

const ITEMS_PER_PAGE = 10;

export const ABMProductosEliminados = () => {
  const service = ArticuloManufacturadoService.getInstance();
  const { sucursalActiva } = useSucursal();
  const { getAccessTokenSilently } = useAuth0();
  const [productos, setProductos] = useState<ArticuloManufacturadoDto[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const loadData = useCallback(async (page: number = 1) => {
    if (!sucursalActiva) { setIsLoading(false); return; }
    setIsLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const resp = await service.getArticulosEliminados({ page, limit: ITEMS_PER_PAGE, search: searchTerm }, token);
      setProductos(resp.data || []);
      setTotalItems(resp.total || 0);
      setTotalPages(resp.totalPages || Math.ceil((resp.total || 0) / ITEMS_PER_PAGE));
      setCurrentPage(resp.page || page);
    } catch (e: any) {
      notify(e.message || 'Error al cargar productos eliminados', 'error');
      setProductos([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, [sucursalActiva, searchTerm]);

  useEffect(() => { loadData(currentPage); }, [loadData, currentPage]);

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => { setCurrentPage(1); loadData(1); }, 300);
  };

  const restore = async (id: string) => {
    try {
      const token = await getAccessTokenSilently();
      await service.restoreArticulo(id, token);
      await loadData(currentPage);
    } catch (e: any) {
      notify(e.message || 'Error al restaurar', 'error');
    }
  };

  return (
    <div className="p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <div className="mb-6 md:mb-8">
          <ABMPageHeader
            title="Productos Eliminados"
            icon={faBoxesStacked}
            addLink="/employee/ABM/Productos"
            addTitle="Volver a Productos"
            totalLabel={`Mostrando ${productos.length} de ${totalItems}`}
            searchValue={searchTerm}
            onSearchChange={handleSearch}
            backPath={'/employee/ABM/Productos'}
          />
        </div>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando productos eliminados...</p>
          </div>
        ) : productos.length === 0 ? (
          <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
            <h3 className="text-xl font-display text-text-dark-primary mb-2">No hay productos eliminados</h3>
            <p className="text-text-dark-secondary max-w-md mx-auto mb-6">Puedes volver al listado principal.</p>
            <Link to="/employee/ABM/Productos" className="inline-block">
              <Button content="Volver" type="button" className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg font-semibold" />
            </Link>
          </div>
        ) : (
          <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-text-dark-secondary">
                <thead className="bg-dark-primary/50 uppercase font-semibold">
                  <tr className="border-b border-border-dark-subtle">
                    <th className="px-5 py-3">Denominación</th>
                    <th className="px-5 py-3">Categoría</th>
                    <th className="px-5 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-dark-subtle">
                  {productos.map(p => (
                    <tr key={p.id} className="hover:bg-dark-primary/30 transition-colors duration-150 even:bg-dark-primary/10">
                      <td className="px-5 py-3">{p.denominacion}</td>
                      <td className="px-5 py-3">{p.categoria?.denominacion || 'N/A'}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            type="button"
                            content={<><FontAwesomeIcon icon={faRotateLeft}/> Restaurar</>}
                            callback={() => restore(p.id)}
                            className="text-accent-cyan hover:text-accent-cyan-hover px-3 py-1.5 rounded-md hover:bg-dark-primary/50 transition-colors border border-accent-cyan/40"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(p) => { setCurrentPage(p); loadData(p); }}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={totalItems}
              />
            )}
          </div>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
