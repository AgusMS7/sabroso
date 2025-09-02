import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPenToSquare,
  faPlus,
  faRulerCombined,
  faTrashCan,
  faSearch,
  faGlobe,
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import { UnidadDeMedida } from '../../../Interfaces/ABM/UnidadDeMedida';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { useAuth0 } from '@auth0/auth0-react';
// import { apiService } from '../../../API/Services/ApiService';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { unidadMedidaService, PaginatedUnidadMedida } from '../../../API/Services/UnidadMedidaService';

export const ABMUnidadDeMedida = () => {
  const [unidadesMedida, setUnidadesMedida] = useState<UnidadDeMedida[]>([]);
  const [filteredUnidades, setFilteredUnidades] = useState<UnidadDeMedida[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingOverlay, setIsLoadingOverlay] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const ITEMS_PER_PAGE = 10;
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0();

  const getUnidadesDeMedida = useCallback(async () => {
    const loadingSetter = currentPage === 1 ? setIsLoading : setIsLoadingOverlay;
    loadingSetter(true);
    try {
      console.log('🔍 ABMUnidadDeMedida: Cargando unidades de medida paginadas');
      const token = await getAccessTokenSilently();
      const result: PaginatedUnidadMedida = await unidadMedidaService.getPaginated(
        currentPage,
        ITEMS_PER_PAGE,
        searchTerm,
        token
      );
      console.log('✅ ABMUnidadDeMedida: Datos paginados:', result);
      setUnidadesMedida(result.data);
      setFilteredUnidades(result.data); // Filtros en backend (search)
      setTotalPages(result.totalPages);
      setTotalItems(result.total);
    } catch (err: any) {
      console.error('❌ ABMUnidadDeMedida: Error al cargar unidades:', err);
      notify(err.message || 'Error al cargar unidades de medida', 'error');
      setUnidadesMedida([]);
      setFilteredUnidades([]);
      setTotalPages(0);
      setTotalItems(0);
    } finally {
      loadingSetter(false);
    }
  }, [getAccessTokenSilently, currentPage, searchTerm]);

  const handleDeleteRegister = async (id?: number | string) => {
    if (id === undefined) return;
    try {
      const token = await getAccessTokenSilently();
      await unidadMedidaService.delete(String(id), token);
      getUnidadesDeMedida();
    } catch (err: any) {
      console.error('❌ ABMUnidadDeMedida: Error al eliminar unidad:', err);
      notify(err.message || 'Error al eliminar unidad de medida', 'error');
    }
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setCurrentPage(1);
  };

  useEffect(() => {
    getUnidadesDeMedida();
  }, [getUnidadesDeMedida]);

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 md:mb-8">
          <Button
            content="Volver al Dashboard"
            type="button"
            callback={() => navigate('/employee')}
            className="mb-4 sm:mb-0 bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
          <Link to={`/employee/ABM/UnidadDeMedida/newRegister`}>
            <Button
              content={<FontAwesomeIcon icon={faPlus} />}
              type="button"
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center gap-2 text-sm"
              title="Añadir Nueva Unidad de Medida"
            />
          </Link>
        </div>

        {/* Título */}
        <div className="flex flex-col gap-3 mb-6 md:mb-8">
          <div className="flex items-center gap-3">
            <FontAwesomeIcon icon={faRulerCombined} className="text-4xl lg:text-5xl text-accent-cyan drop-shadow-lg" />
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
              Gestión de Unidades de Medida CyberChic
            </h1>
          </div>

          {/* Indicador de datos maestros globales */}
          <div className="flex items-center gap-2 bg-dark-surface px-4 py-2 rounded-lg border border-yellow-500/30">
            <FontAwesomeIcon icon={faGlobe} className="text-yellow-500" />
            <span className="text-sm text-text-dark-secondary">Datos maestros globales:</span>
            <span className="text-sm font-semibold text-yellow-500">Compartidos entre todas las sucursales</span>
            <span className="text-xs text-text-dark-secondary bg-dark-primary px-2 py-1 rounded">
              {unidadesMedida.length} unidad{unidadesMedida.length !== 1 ? 'es' : ''}
            </span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <FontAwesomeIcon icon={faSearch} className="text-text-dark-secondary" />
            </div>
            <input
              type="text"
              placeholder="Buscar por denominación o abreviatura..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-dark-surface border border-border-dark-subtle rounded-lg text-text-dark-primary placeholder-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent transition-colors"
            />
          </div>
          {searchTerm && (
            <p className="mt-2 text-sm text-text-dark-secondary">
              Mostrando {filteredUnidades.length} de {unidadesMedida.length} unidades de medida
            </p>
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
                          <th className="px-5 py-3">ID</th>
                          <th className="px-5 py-3">Denominación</th>
                          <th className="px-5 py-3">Abreviatura</th>
                          <th className="px-5 py-3 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-dark-subtle">
                        {filteredUnidades.map((unidad) => (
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
                                <Button
                                  type="button"
                                  callback={() => handleDeleteRegister(unidad.id)}
                                  content={<FontAwesomeIcon icon={faTrashCan} />}
                                  className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors ${unidad.deletedAt ? 'opacity-50 cursor-not-allowed' : ''}`}
                                  disabled={!!unidad.deletedAt}
                                  title={unidad.deletedAt ? 'Unidad ya eliminada' : 'Eliminar Unidad de Medida'}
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
                      No hay unidades de medida que coincidan con "{searchTerm}". Intenta con otro término de búsqueda.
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
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Unidades de Medida CyberChic</h3>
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
