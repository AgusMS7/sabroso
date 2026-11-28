import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEye,
  faPenToSquare,
  faTrashCan,
  faSearch,
  faTags,
  faSort,
  faSortUp,
  faSortDown,
} from '@fortawesome/free-solid-svg-icons';
import { Link } from 'react-router-dom';
import { useEffect, useState, useCallback, useRef } from 'react';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { useAuth0 } from '@auth0/auth0-react';
import { useSucursal } from '../../../context/SucursalProvider';
import { RubroArticuloService, PaginatedRubroArticuloResponse } from '../../../API/Services/RubroArticuloService';
import { PaginationControls } from '../../Pagination/PaginationControls';
import RubroDeleteConfirm from '../Common/RubroDeleteConfirm';
import { ABMPageHeader } from '../Common/ABMPageHeader';

export const ABMRubroArticulos = () => {
  const { sucursalActiva } = useSucursal();
  const [paginatedData, setPaginatedData] = useState<PaginatedRubroArticuloResponse | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isChangingPage, setIsChangingPage] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [parentFilter, setParentFilter] = useState<'all' | 'root' | 'children'>('all');
  const [sortField, setSortField] = useState<'id' | 'denominacion' | 'padre' | 'articulos'>('denominacion');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [mostrarEliminados, setMostrarEliminados] = useState(false);

  const { getAccessTokenSilently } = useAuth0();
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const getRubros = useCallback(async (page: number = 1, search: string = '', isPageChange: boolean = false) => {
    // No cargar si no hay sucursal activa
    if (!sucursalActiva) {
      console.log('⏳ ABMRubros: No hay sucursal activa, esperando...');
      setIsLoading(false);
      setIsChangingPage(false);
      setPaginatedData(null);
      return;
    }

    if (isPageChange) {
      setIsChangingPage(true);
    } else {
      setIsLoading(true);
    }

    try {
      console.log(`🔍 ABMRubros: Cargando rubros para sucursal: ${sucursalActiva.nombre} - Página: ${page}, Búsqueda: "${search}"`);

      const token = await getAccessTokenSilently();
      const response = await RubroArticuloService.getRubrosArticulosPaginated(
        page,
        itemsPerPage,
        search,
        token,
        mostrarEliminados ? { onlyDeleted: true } : undefined
      );

      console.log('✅ ABMRubros: Rubros cargados:', response.data.length, 'de', response.total);
      setPaginatedData(response);
    } catch (err: any) {
      console.error('❌ ABMRubros: Error al cargar rubros:', err);
      if (err.response?.status === 500) {
        notify('Error en el servidor (500). Verifica que el backend esté funcionando.', 'error');
      } else {
        notify(`Error al cargar rubros: ${err.message}`, 'error');
      }
      setPaginatedData(null);
    } finally {
      setIsLoading(false);
      setIsChangingPage(false);
    }
  }, [sucursalActiva, getAccessTokenSilently, itemsPerPage, mostrarEliminados]);

  const handleDeleteRegister = async (id?: string | number) => {
    if (id === undefined) return;
    try {
      const token = await getAccessTokenSilently();
      await RubroArticuloService.deleteRubroArticulo(id.toString(), token);
      notify('Rubro eliminado (soft delete) correctamente', 'success');
      // Recargar la página actual después de eliminar
      getRubros(currentPage, searchTerm, true);
    } catch (err: any) {
      console.error('❌ ABMRubros: Error al eliminar rubro:', err);
      notify(err.message || 'Error al eliminar rubro', 'error');
    }
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    
    // Limpiar timeout anterior
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    // Establecer nuevo timeout para búsqueda con debounce
    searchTimeoutRef.current = setTimeout(() => {
      setCurrentPage(1); // Reiniciar a la primera página al buscar
      getRubros(1, term, false); // Nueva búsqueda, no es cambio de página
    }, 300); // 300ms de debounce
  };

  const toggleSort = (field: 'id' | 'denominacion' | 'padre' | 'articulos') => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const compareStrings = (a?: string, b?: string) => (a || '').localeCompare(b || '', 'es', { sensitivity: 'base' });

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    getRubros(page, searchTerm, true); // Es cambio de página
  };

  useEffect(() => {
    getRubros(1, '', false); // Carga inicial, no es cambio de página
  }, [getRubros]);

  // Limpiar timeout al desmontar el componente
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">


        <ABMPageHeader
          title="Gestión de Rubros"
          subtitle="Categorías de artículos"
          addLink={`/employee/ABM/RubroArticulos/newRegister`}
          addTitle="Nuevo Rubro"
          totalLabel={`Mostrando ${(paginatedData?.data ? (paginatedData.data.filter(r => parentFilter === 'all' ? true : parentFilter === 'root' ? !r.rubroPadre : !!r.rubroPadre).length) : 0)} de ${paginatedData?.total || 0}`}
          icon={faTags}
          backPath="/employee"
          searchValue={searchTerm}
          onSearchChange={handleSearch}
          filtersContent={(
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label className="block text-xs mb-1 text-text-dark-secondary">Tipo</label>
                <select
                  value={parentFilter}
                  onChange={(e) => setParentFilter(e.target.value as 'all' | 'root' | 'children')}
                  className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-3 py-2 text-sm text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                >
                  <option value="all">Todos</option>
                  <option value="root">Solo raíz</option>
                  <option value="children">Con padre</option>
                </select>
              </div>
              <div className="flex items-center gap-2 mt-4 sm:mt-0">
                <input
                  type="checkbox"
                  id="mostrarEliminados"
                  className="w-4 h-4 text-accent-magenta bg-dark-primary border-border-dark-subtle rounded focus:ring-accent-magenta focus:ring-2"
                  checked={mostrarEliminados}
                  onChange={(e) => { setMostrarEliminados(e.target.checked); setCurrentPage(1); getRubros(1, searchTerm, false); }}
                />
                <label htmlFor="mostrarEliminados" className="text-sm text-text-dark-secondary">Mostrar eliminados</label>
              </div>
            </div>
          )}
        />



        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando rubros...</p>
          </div>
        ) : (
          <>
            {paginatedData && paginatedData.data && paginatedData.data.length > 0 ? (
              <>
                <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    {/* Overlay de loading durante cambio de página */}
                    <div className="relative">
                      {isChangingPage && (
                        <div className="absolute inset-0 bg-dark-surface/80 backdrop-blur-sm z-10 flex items-center justify-center">
                          <div className="flex items-center gap-3 bg-dark-primary px-4 py-2 rounded-lg shadow-lg">
                            <MoonLoader size={20} color="#00E0FF" />
                            <span className="text-text-dark-secondary text-sm">Cargando página...</span>
                          </div>
                        </div>
                      )}
                      <table className={`min-w-full text-sm text-left text-text-dark-secondary transition-opacity duration-200 ${isChangingPage ? 'opacity-50' : 'opacity-100'}`}>
                        <thead className="bg-dark-primary/50 uppercase font-semibold">
                          <tr className="border-b border-border-dark-subtle">
                            <th className="px-5 py-3">
                              <button onClick={() => toggleSort('id')} className="flex items-center gap-2">
                                <span className={`${sortField === 'id' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>ID</span>
                                <span className="inline-flex flex-col items-center leading-none -my-1">
                                  <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'id' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                  <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'id' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                </span>
                              </button>
                            </th>
                            <th className="px-5 py-3">
                              <button onClick={() => toggleSort('denominacion')} className="flex items-center gap-2">
                                <span className={`${sortField === 'denominacion' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Denominación</span>
                                <span className="inline-flex flex-col items-center leading-none -my-1">
                                  <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'denominacion' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                  <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'denominacion' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                </span>
                              </button>
                            </th>
                            <th className="px-5 py-3">
                              <button onClick={() => toggleSort('padre')} className="flex items-center gap-2">
                                <span className={`${sortField === 'padre' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Padre</span>
                                <span className="inline-flex flex-col items-center leading-none -my-1">
                                  <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'padre' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                  <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'padre' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                </span>
                              </button>
                            </th>
                            <th className="px-5 py-3 text-right">
                              <button onClick={() => toggleSort('articulos')} className="flex items-center gap-2 ml-auto">
                                <span className={`${sortField === 'articulos' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Artículos</span>
                                <span className="inline-flex flex-col items-center leading-none -my-1">
                                  <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'articulos' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                  <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'articulos' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                </span>
                              </button>
                            </th>
                            <th className="px-5 py-3 text-center">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-dark-subtle">
                          {(paginatedData?.data || [])
                            .filter((r) => parentFilter === 'all' ? true : parentFilter === 'root' ? !r.rubroPadre : !!r.rubroPadre)
                            .slice()
                            .sort((a, b) => {
                              let cmp = 0;
                              if (sortField === 'id') cmp = compareStrings(a.id, b.id);
                              else if (sortField === 'denominacion') cmp = compareStrings(a.denominacion, b.denominacion);
                              else if (sortField === 'padre') cmp = compareStrings(a.rubroPadre?.denominacion, b.rubroPadre?.denominacion);
                              else if (sortField === 'articulos') cmp = (a.cantidadArticulos ?? 0) - (b.cantidadArticulos ?? 0);
                              return sortDir === 'asc' ? cmp : -cmp;
                            })
                            .map((rubro, index) => (
                            <tr
                              key={rubro.id || `rubro-${index}`}
                              className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                                rubro.deletedAt != null ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                              }`}
                            >
                              <td className="px-5 py-3 font-medium text-text-dark-primary whitespace-nowrap">{rubro.id}</td>
                              <td className="px-5 py-3 text-text-dark-primary whitespace-nowrap">{rubro.denominacion}</td>
                              <td className="px-5 py-3 whitespace-nowrap">
                                {rubro.rubroPadre?.denominacion ? rubro.rubroPadre.denominacion : <span>No posee categoria padre</span>}
                              </td>
                              <td className="px-5 py-3 text-right whitespace-nowrap">{rubro.cantidadArticulos ?? 0}</td>
                              <td className="px-5 py-3">
                                <div className="flex items-center justify-center gap-2">
                                  <Link to={`/employee/ABM/RubroArticulos/edit/${rubro.id}`} key={`edit-${rubro.id || index}`}>
                                    <Button
                                      type="button"
                                      content={<FontAwesomeIcon icon={faPenToSquare} />}
                                      className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                      title="Editar Rubro"
                                      disabled={isChangingPage}
                                    />
                                  </Link>
                                  <Link to={`/employee/ABM/RubroArticulos/${rubro.id}`} key={`view-${rubro.id || index}`}>
                                    <Button
                                      type="button"
                                      content={<FontAwesomeIcon icon={faEye} />}
                                      className="text-text-dark-secondary hover:text-accent-cyan p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                      title="Ver Detalles"
                                      disabled={isChangingPage}
                                    />
                                  </Link>
                                  {!rubro.deletedAt && (
                                    <RubroDeleteConfirm
                                      rubroId={rubro.id}
                                      rubroNombre={rubro.denominacion}
                                      cantidadArticulos={rubro.cantidadArticulos ?? 0}
                                      onConfirm={() => handleDeleteRegister(rubro.id)}
                                      triggerContent={<FontAwesomeIcon icon={faTrashCan} />}
                                      triggerClassName={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors`}
                                      disabled={isChangingPage}
                                    />
                                  )}
                                  {rubro.deletedAt && (
                                    <Button
                                      type="button"
                                      content="Restaurar"
                                      className="text-green-400 hover:text-green-300 px-2 py-1 rounded-md hover:bg-dark-primary/50 transition-colors text-xs"
                                      callback={async () => {
                                        try {
                                          const token = await getAccessTokenSilently();
                                          await RubroArticuloService.restoreRubroArticulo(rubro.id, token);
                                          notify('Rubro restaurado', 'success');
                                          getRubros(currentPage, searchTerm, true);
                                        } catch (e: any) {
                                          notify(e.message || 'Error al restaurar', 'error');
                                        }
                                      }}
                                    />
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
                
                {/* Controles de paginación */}
                <div className={`transition-opacity duration-200 ${isChangingPage ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                  <PaginationControls
                    currentPage={currentPage}
                    totalPages={paginatedData.totalPages}
                    onPageChange={handlePageChange}
                    totalItems={paginatedData.total}
                    itemsPerPage={itemsPerPage}
                  />
                </div>
              </>
            ) : (
              <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
                {searchTerm ? (
                  <>
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron rubros</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      No hay rubros que coincidan con "{searchTerm}". Intenta con otro término de búsqueda.
                    </p>
                    <Button
                      content="Limpiar búsqueda"
                      type="button"
                      callback={() => handleSearch('')}
                      className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold"
                    />
                  </>
                ) : (
                  <>
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Rubros CyberChic</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      Define las categorías para tus creaciones futuristas. ¡Añade tu primer rubro!
                    </p>
                    <Link to={`/employee/ABM/RubroArticulos/newRegister`}>
                      <Button
                        content="Añadir Primer Rubro"
                        type="button"
                        className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold"
                      />
                    </Link>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
