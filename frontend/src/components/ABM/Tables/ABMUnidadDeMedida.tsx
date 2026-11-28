import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPenToSquare,
  faRulerCombined,
  faTrashCan,
  faSortUp,
  faSortDown,
  faTrashArrowUp,
  faEyeSlash,
  faEye
} from '@fortawesome/free-solid-svg-icons';
import { Link } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { useAuth0 } from '@auth0/auth0-react';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { unidadMedidaService, PaginatedUnidadMedida } from '../../../API/Services/UnidadMedidaService';
import { ABMPageHeader } from '../Common/ABMPageHeader';
import { ConfirmationModal } from '../../Modal/ConfirmationModal';

export const ABMUnidadDeMedida = () => {
  const [unidadesMedida, setUnidadesMedida] = useState<UnidadDeMedida[]>([]);
  const [filteredUnidades, setFilteredUnidades] = useState<UnidadDeMedida[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingOverlay, setIsLoadingOverlay] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [sortField, setSortField] = useState<'id' | 'denominacion' | 'abreviatura'>('denominacion');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [openConfirmId, setOpenConfirmId] = useState<string | number | null>(null);
  const [mostrarEliminadas, setMostrarEliminadas] = useState(false);
  const [dependencies, setDependencies] = useState<any | null>(null);
  const [loadingDeps, setLoadingDeps] = useState(false);
  const ITEMS_PER_PAGE = 10;
  const { getAccessTokenSilently } = useAuth0();

  const getUnidadesDeMedida = useCallback(async () => {
    const loadingSetter = currentPage === 1 ? setIsLoading : setIsLoadingOverlay;
    loadingSetter(true);
    try {
      const token = await getAccessTokenSilently();
      const result: PaginatedUnidadMedida = await unidadMedidaService.getPaginated(
        currentPage,
        ITEMS_PER_PAGE,
        searchTerm,
        token,
        mostrarEliminadas ? { onlyDeleted: true } : undefined
      );
      setUnidadesMedida(result.data);
      setTotalPages(result.totalPages);
      setTotalItems(result.total);
    } catch (err: any) {
      console.error('ABMUnidadDeMedida: Error al cargar unidades:', err);
      notify(err.message || 'Error al cargar unidades de medida', 'error');
      setUnidadesMedida([]);
      setFilteredUnidades([]);
      setTotalPages(0);
      setTotalItems(0);
    } finally {
      loadingSetter(false);
    }
  }, [getAccessTokenSilently, currentPage, searchTerm, mostrarEliminadas]);
  const handleRestore = async (id: string) => {
    try {
      const token = await getAccessTokenSilently();
      await unidadMedidaService.restore(id, token);
      getUnidadesDeMedida();
    } catch (err: any) {
      notify(err.message || 'Error al restaurar unidad de medida', 'error');
    }
  };

  const handleDeleteRegister = async (id?: number | string) => {
    if (id === undefined) return;
    // Abrir modal y cargar dependencias
    setOpenConfirmId(id);
    setDependencies(null);
    setLoadingDeps(true);
    try {
      const token = await getAccessTokenSilently();
      const deps = await unidadMedidaService.getDependencies(String(id), token);
      setDependencies(deps);
    } catch (err: any) {
      console.error('ABMUnidadDeMedida: Error al cargar dependencias unidad:', err);
      notify(err.message || 'No se pudieron obtener dependencias', 'error');
    } finally {
      setLoadingDeps(false);
    }
  };

  useEffect(() => {
    getUnidadesDeMedida();
  }, [getUnidadesDeMedida]);

  useEffect(() => {
    setFilteredUnidades(unidadesMedida);
  }, [unidadesMedida]);

  return (
    <div className="bg-dark-primary p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <ABMPageHeader
          title="Gestión de Unidades de Medida"
          subtitle="Datos maestros globales: compartidos entre todas las sucursales"
          addLink="/employee/ABM/UnidadDeMedida/newRegister"
          addTitle="Nueva Unidad"
          totalLabel={`Mostrando ${filteredUnidades.length} de ${totalItems}`}
          icon={faRulerCombined}
          backPath="/employee"
          searchValue={searchTerm}
          onSearchChange={(v) => {
            setSearchTerm(v);
            setCurrentPage(1);
          }}
        />

        <div className="flex items-center gap-4 mb-4 flex-wrap">
          <button
            onClick={() => { setMostrarEliminadas(m => !m); setCurrentPage(1); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mostrarEliminadas ? 'bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover' : 'bg-dark-surface text-text-dark-secondary hover:text-text-dark-primary border border-border-dark-subtle'}`}
          >
            <FontAwesomeIcon icon={mostrarEliminadas ? faEye : faEyeSlash} className="mr-2"/>
            {mostrarEliminadas ? 'Ver Activas' : 'Ver Eliminadas'}
          </button>
          <Link to="/employee/ABM/UnidadDeMedida/eliminadas" className="px-4 py-2 rounded-lg bg-dark-surface border border-border-dark-subtle text-text-dark-secondary hover:text-text-dark-primary text-sm font-medium transition-colors">
            Ir a vista separada eliminadas
          </Link>
          {mostrarEliminadas && (
            <span className="text-xs text-text-dark-secondary">Listado de unidades eliminadas. Podés restaurarlas.</span>
          )}
        </div>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando unidades de medida...</p>
          </div>
        ) : (
          <>
            {filteredUnidades && filteredUnidades.length > 0 ? (
              <>
                <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden relative">
                  {isLoadingOverlay && (
                    <div className="absolute inset-0 flex items-center justify-center bg-dark-primary/60 backdrop-blur-sm z-10">
                      <MoonLoader size={32} color="#00E0FF" />
                    </div>
                  )}
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm text-left text-text-dark-secondary">
                      <thead className="bg-dark-primary/50 uppercase font-semibold">
                        <tr className="border-b border-border-dark-subtle">
                          <th className="px-5 py-3">
                            <button onClick={() => { setSortDir(prev => (sortField==='id' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('id'); }} className="flex items-center gap-2">
                              <span className={`${sortField === 'id' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>ID</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'id' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'id' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3">
                            <button onClick={() => { setSortDir(prev => (sortField==='denominacion' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('denominacion'); }} className="flex items-center gap-2">
                              <span className={`${sortField === 'denominacion' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Denominación</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'denominacion' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'denominacion' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3">
                            <button onClick={() => { setSortDir(prev => (sortField==='abreviatura' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('abreviatura'); }} className="flex items-center gap-2">
                              <span className={`${sortField === 'abreviatura' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Abreviatura</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'abreviatura' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'abreviatura' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-dark-subtle">
                        {filteredUnidades.slice().sort((a,b) => {
                          const dir = sortDir === 'asc' ? 1 : -1;
                          if (sortField === 'id') {
                            const ai = parseInt(String(a.id||0),10);
                            const bi = parseInt(String(b.id||0),10);
                            return (ai - bi) * dir;
                          }
                          const av = String((a as any)[sortField] || '').toLowerCase();
                          const bv = String((b as any)[sortField] || '').toLowerCase();
                          return av.localeCompare(bv, 'es', { sensitivity: 'base' }) * dir;
                        }).map((unidad) => (
                          <tr
                            key={unidad.id != null ? unidad.id : `unidad-${Math.random()}`}
                            className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                              unidad.deletedAt != null ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                            }`}
                          >
                            <td className="px-5 py-3 font-medium text-text-dark-primary whitespace-nowrap">{unidad.id}</td>
                            <td className="px-5 py-3 text-text-dark-primary whitespace-nowrap">{unidad.denominacion}</td>
                            <td className="px-5 py-3 whitespace-nowrap">{unidad.abreviatura}</td>
                            <td className="px-5 py-3">
                              <div className="flex items-center justify-center gap-2">
                                <Link to={`/employee/ABM/UnidadDeMedida/edit/${unidad.id}`}>
                                  <Button
                                    type="button"
                                    content={<FontAwesomeIcon icon={faPenToSquare} />}
                                    className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                    title="Editar Unidad de Medida"
                                  />
                                </Link>
                                {!unidad.deletedAt && (
                                  <Button
                                    type="button"
                                    callback={() => handleDeleteRegister(unidad.id as any)}
                                    content={<FontAwesomeIcon icon={faTrashCan} />}
                                    className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors`}
                                    title={'Eliminar Unidad de Medida'}
                                  />
                                )}
                                {unidad.deletedAt && (
                                  <Button
                                    type="button"
                                    callback={() => handleRestore(unidad.id as string)}
                                    content={<FontAwesomeIcon icon={faTrashArrowUp} />}
                                    className="text-accent-green hover:text-accent-green-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                    title="Restaurar Unidad de Medida"
                                  />
                                )}
                                <ConfirmationModal
                                  open={openConfirmId === unidad.id}
                                  onClose={() => { setOpenConfirmId(null); setDependencies(null); }}
                                  callback={async () => {
                                    // Ejecutar eliminación (cascada implícita por backend sobre insumos / manufacturados)
                                    try {
                                      const token = await getAccessTokenSilently();
                                      await unidadMedidaService.delete(String(unidad.id), token);
                                      getUnidadesDeMedida();
                                    } catch (err: any) {
                                      notify(err.message || 'Error al eliminar unidad', 'error');
                                    }
                                  }}
                                  contentText={`¿Eliminar la unidad de medida "${unidad.denominacion}"?`}
                                  confirmationText="Eliminar"
                                  aditionalInfo={(
                                    <div className="space-y-3 text-sm">
                                      {loadingDeps && <p className="animate-pulse text-text-dark-secondary">Cargando dependencias...</p>}
                                      {!loadingDeps && dependencies && (
                                        <div className="space-y-2">
                                          <p>Esta unidad está vinculada a:</p>
                                          <ul className="list-disc ml-5 space-y-1">
                                            <li><span className="text-text-dark-primary font-medium">{dependencies.insumos?.length || 0}</span> insumo(s)</li>
                                            <li><span className="text-text-dark-primary font-medium">{dependencies.manufacturados?.length || 0}</span> manufacturado(s)</li>
                                          </ul>
                                          {(dependencies.insumos?.length > 0 || dependencies.manufacturados?.length > 0) ? (
                                            <p className="text-amber-400/90 text-xs border border-amber-400/30 rounded-md p-2 bg-amber-400/5">Se eliminarán también los insumos y los productos manufacturados asociados (soft delete).</p>
                                          ) : (
                                            <p className="text-text-dark-secondary text-xs">No tiene dependencias. Se eliminará solo la unidad.</p>
                                          )}
                                        </div>
                                      )}
                                      {!loadingDeps && !dependencies && (
                                        <p className="text-text-dark-secondary text-xs">No se pudieron cargar dependencias. Podés continuar.</p>
                                      )}
                                    </div>
                                  )}
                                  variant="warning"
                                />
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {totalPages > 1 && (
                    <div className="border-t border-border-dark-subtle bg-dark-hover px-6 py-4">
                      <PaginationControls
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={setCurrentPage}
                        totalItems={totalItems}
                        itemsPerPage={ITEMS_PER_PAGE}
                      />
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
                {searchTerm ? (
                  <>
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron unidades de medida</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      No hay unidades de medida que coincidan con &quot;{searchTerm}&quot;. Intenta con otro término de búsqueda.
                    </p>
                    <Button
                      content="Limpiar búsqueda"
                      type="button"
                      callback={() => {
                        setSearchTerm('');
                        setCurrentPage(1);
                      }}
                      className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold"
                    />
                  </>
                ) : (
                  <>
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Unidades de Medida</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      Define cómo se miden tus insumos y productos. ¡Añade tu primera unidad!
                    </p>
                    <Link to={`/employee/ABM/UnidadDeMedida/newRegister`}>
                      <Button
                        content="Añadir Primera Unidad"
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
