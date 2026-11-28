import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTags,
  faEye,
  faPenToSquare,
  faTrashCan,
  faImage,
  faSort,
  faSortUp,
  faSortDown
} from '@fortawesome/free-solid-svg-icons';
import { Link } from 'react-router-dom';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { CategoriaDto } from '../../../API/Types/categoria.types';
import { categoriaService } from '../../../API/Services/CategoriaService';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { useSucursal } from '../../../context/SucursalProvider';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { ABMPageHeader } from '../Common/ABMPageHeader';
import { ConfirmationModal } from '../../Modal/ConfirmationModal';


interface PaginatedData {
  data: CategoriaDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const ABMCategorias = () => {
  const { sucursalActiva } = useSucursal();
  const [paginatedData, setPaginatedData] = useState<PaginatedData>({
    data: [],
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });
  const [categoriasOriginales, setCategoriasOriginales] = useState<CategoriaDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingOverlay, setIsLoadingOverlay] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [soloCategoriasRaiz, setSoloCategoriasRaiz] = useState(false);
  const [mostrarEliminadas, setMostrarEliminadas] = useState(false);

  // Debounce para la búsqueda
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Resetear página cuando cambia la búsqueda
  useEffect(() => {
    if (debouncedSearch !== '') {
      setCurrentPage(1);
    }
  }, [debouncedSearch]);

  const getCategorias = useCallback(async () => {
    // No cargar si no hay sucursal activa
    if (!sucursalActiva) {
      console.log('⏳ ABMCategorias: No hay sucursal activa, esperando...');
      setIsLoading(false);
      setPaginatedData({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });
      setCategoriasOriginales([]);
      return;
    }

    const loadingState = currentPage === 1 ? setIsLoading : setIsLoadingOverlay;
    loadingState(true);

    try {
      console.log('🔍 ABMCategorias: Cargando categorías paginadas para sucursal:', sucursalActiva.nombre);

      if (mostrarEliminadas) {
        // Para eliminadas, usar el método anterior (no paginado por ahora)
        const categoriasData = await categoriaService.getCategoriasEliminadas();
        setCategoriasOriginales(categoriasData);
        setPaginatedData({
          data: categoriasData,
          total: categoriasData.length,
          page: 1,
          limit: categoriasData.length,
          totalPages: 1,
        });
      } else {
        // Usar el nuevo endpoint paginado
        const result = await categoriaService.getCategoriasPaginated(
          currentPage,
          10,
          debouncedSearch
        );
        
        console.log('✅ ABMCategorias: Categorías paginadas cargadas:', result);
        setPaginatedData(result);
        
        // Solo actualizar categorías originales en la primera carga
        if (currentPage === 1 && !debouncedSearch) {
          setCategoriasOriginales(result.data);
        }
      }
    } catch (err: any) {
      console.error('❌ ABMCategorias: Error al cargar categorías:', err);
      notify('Error al cargar categorías: ' + (err.message || 'Error desconocido'), 'error');
      setPaginatedData({
        data: [],
        total: 0,
        page: currentPage,
        limit: 10,
        totalPages: 0,
      });
      setCategoriasOriginales([]);
    } finally {
      loadingState(false);
    }
  }, [mostrarEliminadas, sucursalActiva, currentPage, debouncedSearch]);

  const handleDeleteRegister = async (id: string) => {
    try {
      await categoriaService.deleteCategoria(id);
      getCategorias();
    } catch (err: any) {
      const backendMsg: string = err?.response?.data?.message || err?.message || '';
      if (backendMsg && /no se puede eliminar|productos asociados/i.test(backendMsg)) {
        setOpenBlockedId(id);
        return;
      }
      notify('Error al eliminar categoría: ' + (backendMsg || 'Error desconocido'), 'error');
    }
  };

  const [openConfirmId, setOpenConfirmId] = useState<string | null>(null);
  const [openBlockedId, setOpenBlockedId] = useState<string | null>(null);

  const onTryDelete = async (categoria: CategoriaDto) => {
    try {
      const tiene = await categoriaService.tieneArticulos(categoria.id);
      if (tiene) setOpenBlockedId(categoria.id);
      else setOpenConfirmId(categoria.id);
    } catch {
      setOpenConfirmId(categoria.id);
    }
  };

  const handleRestoreRegister = async (id: string) => {
    try {
      await categoriaService.restoreCategoria(id);
      getCategorias(); // Recargar la lista
    } catch (err: any) {
      notify('Error al restaurar categoría: ' + (err.message || 'Error desconocido'), 'error');
    }
  };

  const limpiarFiltros = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setSoloCategoriasRaiz(false);
    setMostrarEliminadas(false);
    setCurrentPage(1);
  };

  useEffect(() => {
    getCategorias();
  }, [getCategorias]);

  // Filtrar por categorías raíz en el frontend si está activado el filtro
  const categoriasFiltradas = useMemo(() => {
    let categorias = paginatedData.data;
    
    if (soloCategoriasRaiz) {
      // Filtrar categorías que no tienen categoría padre
      // Como categoriaId no existe en el DTO, por ahora mostramos todas
      categorias = categorias.filter(() => true);
    }

    return categorias;
  }, [paginatedData.data, soloCategoriasRaiz]);

  const categoriasConPadre = useMemo(() => {
    return categoriasFiltradas.map(categoria => ({
      ...categoria,
      categoriaPadreNombre: null
    }));
  }, [categoriasFiltradas]);

  const [sortField, setSortField] = useState<'id' | 'denominacion' | 'padre' | 'fecha' | 'estado'>('denominacion');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const toggleSort = (field: 'id' | 'denominacion' | 'padre' | 'fecha' | 'estado') => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const categoriasOrdenadas = useMemo(() => {
    const arr = categoriasConPadre.slice();
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'id') cmp = (a.id || '').localeCompare(b.id || '', 'es', { sensitivity: 'base' });
      else if (sortField === 'denominacion') cmp = (a.denominacion || '').localeCompare(b.denominacion || '', 'es', { sensitivity: 'base' });
      else if (sortField === 'padre') cmp = (a.categoriaPadreNombre || '').localeCompare(b.categoriaPadreNombre || '', 'es', { sensitivity: 'base' });
      else if (sortField === 'fecha') cmp = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      else if (sortField === 'estado') cmp = Number(!!a.eliminado) - Number(!!b.eliminado);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [categoriasConPadre, sortField, sortDir]);

  return (
    <div className="bg-dark-primary p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <ABMPageHeader
          title="Gestión de Categorías"
          subtitle="Colecciones de productos"
          addLink={`/employee/ABM/Categorias/newRegister`}
          addTitle="Nueva Categoría"
          totalLabel={`Mostrando ${categoriasFiltradas.length} de ${paginatedData.total}`}
          icon={faTags}
          backPath="/employee"
          searchValue={searchTerm}
          onSearchChange={(v) => setSearchTerm(v)}
          filtersContent={(
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="soloRaiz"
                  checked={soloCategoriasRaiz}
                  onChange={(e) => setSoloCategoriasRaiz(e.target.checked)}
                  className="w-4 h-4 text-accent-cyan bg-dark-primary border-border-dark-subtle rounded focus:ring-accent-cyan focus:ring-2"
                />
                <label htmlFor="soloRaiz" className="text-sm text-text-dark-secondary">
                  Solo categorías principales
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="eliminadas"
                  checked={mostrarEliminadas}
                  onChange={(e) => setMostrarEliminadas(e.target.checked)}
                  className="w-4 h-4 text-accent-magenta bg-dark-primary border-border-dark-subtle rounded focus:ring-accent-magenta focus:ring-2"
                />
                <label htmlFor="eliminadas" className="text-sm text-text-dark-secondary">
                  Mostrar eliminadas
                </label>
              </div>
              <div className="flex sm:justify-end">
                <Button
                  content="Limpiar Filtros"
                  type="button"
                  callback={limpiarFiltros}
                  className="bg-dark-primary border border-border-dark-subtle text-text-dark-secondary hover:bg-dark-surface hover:text-accent-cyan px-4 py-2 rounded-lg transition-colors text-sm"
                />
              </div>
            </div>
          )}
        />

        {/* Tabla */}
        <div className="relative">
          {/* Resumen filtros */}
        <div className="mt-2 mb-4 text-sm text-text-dark-secondary">
          Mostrando {categoriasFiltradas.length} de {paginatedData.total} categorías
          {debouncedSearch && ` • Filtrado por: "${debouncedSearch}"`}
          {soloCategoriasRaiz && ` • Solo principales`}
          {mostrarEliminadas && ` • Solo eliminadas`}
        </div>

        {isLoading ? (
            <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
              <MoonLoader size={50} color="#00E0FF" />
              <p className="mt-4 text-text-dark-secondary">Cargando categorías...</p>
            </div>
          ) : (
            <>
              {/* Loading overlay para paginación */}
              {isLoadingOverlay && (
                <div className="absolute inset-0 bg-dark-primary/50 backdrop-blur-sm rounded-xl z-10 flex items-center justify-center">
                  <div className="bg-dark-surface rounded-lg p-4 shadow-lg">
                    <MoonLoader size={30} color="#00E0FF" />
                  </div>
                </div>
              )}

              {categoriasConPadre && categoriasConPadre.length > 0 ? (
                <>
                  <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm text-left text-text-dark-secondary">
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
                            <th className="px-5 py-3">Imagen</th>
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
                                <span className={`${sortField === 'padre' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Categoría Padre</span>
                                <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'padre' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'padre' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                              </button>
                            </th>
                            <th className="px-5 py-3">
                              <button onClick={() => toggleSort('fecha')} className="flex items-center gap-2">
                                <span className={`${sortField === 'fecha' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Fecha Alta</span>
                                <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'fecha' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'fecha' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                              </button>
                            </th>
                            <th className="px-5 py-3">
                              <button onClick={() => toggleSort('estado')} className="flex items-center gap-2">
                                <span className={`${sortField === 'estado' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Estado</span>
                                <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'estado' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'estado' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                              </button>
                            </th>
                            <th className="px-5 py-3 text-center">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-dark-subtle">
                          {categoriasOrdenadas.map((categoria) => (
                            <tr
                              key={categoria.id}
                              className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                                categoria.eliminado ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                              }`}
                            >
                              <td className="px-5 py-3 font-medium text-text-dark-primary whitespace-nowrap">
                                {categoria.id.substring(0, 8).toUpperCase()}
                              </td>
                              <td className="px-5 py-3">
                                <div className="w-12 h-12 rounded-lg overflow-hidden bg-dark-primary border border-border-dark-subtle">
                                  {categoria.urlImagen ? (
                                    <img
                                      src={categoria.urlImagen}
                                      alt={categoria.denominacion}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        const target = e.target as HTMLImageElement;
                                        target.src = "/placeholder-category.svg";
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <FontAwesomeIcon icon={faImage} className="text-text-dark-secondary text-lg" />
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-5 py-3 text-text-dark-primary whitespace-nowrap">
                                <div>
                                  <div className="font-medium">{categoria.denominacion}</div>
                                  {categoria.descripcion && (
                                    <div className="text-text-dark-secondary text-sm truncate max-w-xs">
                                      {categoria.descripcion}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-5 py-3 whitespace-nowrap">
                                {categoria.categoriaPadreNombre ? (
                                  <span className="text-accent-cyan">{categoria.categoriaPadreNombre}</span>
                                ) : (
                                  <span className="text-accent-magenta/70">Categoría Principal</span>
                                )}
                              </td>
                              <td className="px-5 py-3 whitespace-nowrap">
                                {categoria.createdAt ? new Date(categoria.createdAt).toLocaleDateString('es-ES', { 
                                  year: 'numeric', 
                                  month: 'short', 
                                  day: 'numeric'
                                }) : 'N/A'}
                              </td>
                              <td className="px-5 py-3 whitespace-nowrap">
                                {categoria.eliminado ? (
                                  <span className="px-2 py-1 bg-red-900/50 text-red-300 rounded-full text-xs font-medium">
                                    Eliminada
                                  </span>
                                ) : (
                                  <span className="px-2 py-1 bg-green-900/50 text-green-300 rounded-full text-xs font-medium">
                                    Activa
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-3">
                                <div className="flex items-center justify-center gap-2">
                                  {!categoria.eliminado && (
                                    <>
                                      <Link to={`/employee/ABM/Categorias/edit/${categoria.id}`}>
                                        <Button
                                          type="button"
                                          content={<FontAwesomeIcon icon={faPenToSquare} />}
                                          className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                          title="Editar Categoría"
                                        />
                                      </Link>
                                      <Link to={`/employee/ABM/Categorias/${categoria.id}`}>
                                        <Button
                                          type="button"
                                          content={<FontAwesomeIcon icon={faEye} />}
                                          className="text-text-dark-secondary hover:text-accent-cyan p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                          title="Ver Detalles de la Categoría"
                                        />
                                      </Link>
                                      <Button
                                        type="button"
                                        callback={() => onTryDelete(categoria)}
                                        content={<FontAwesomeIcon icon={faTrashCan} />}
                                        className="text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                        title="Eliminar Categoría"
                                      />
                                      <ConfirmationModal
                                        open={openConfirmId === categoria.id}
                                        onClose={() => setOpenConfirmId(null)}
                                        callback={() => { setOpenConfirmId(null); handleDeleteRegister(categoria.id); }}
                                        contentText={`¿Eliminar la categoría "${categoria.denominacion}"?`}
                                        confirmationText="Eliminar"
                                        aditionalInfo={`Esta acción eliminará la categoría y no se puede deshacer.`}
                  />
                                      <ConfirmationModal
                                        open={openBlockedId === categoria.id}
                                        onClose={() => setOpenBlockedId(null)}
                                        callback={() => setOpenBlockedId(null)}
                                        contentText={`No se puede eliminar "${categoria.denominacion}"`}
                                        confirmationText="Entendido"
                                        aditionalInfo={`Esta categoría tiene productos asociados. Primero elimina o reasigna los productos a otra categoría.`}
                                        hideCancel
                                        variant="warning"
                                      />
                                    </>
                                  )}
                                  {categoria.eliminado && (
                                    <Button
                                      type="button"
                                      callback={() => handleRestoreRegister(categoria.id)}
                                      content="Restaurar"
                                      className="text-green-400 hover:text-green-300 px-3 py-1 rounded-md hover:bg-dark-primary/50 transition-colors text-xs"
                                      title="Restaurar Categoría"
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

                  {/* Controles de paginación */}
                  {!mostrarEliminadas && paginatedData.totalPages > 1 && (
                    <div className="mt-6">
                      <PaginationControls
                        currentPage={paginatedData.page}
                        totalPages={paginatedData.totalPages}
                        onPageChange={setCurrentPage}
                        totalItems={paginatedData.total}
                        itemsPerPage={paginatedData.limit}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
                  <h3 className="text-xl font-display text-text-dark-primary mb-2">
                    {mostrarEliminadas ? 'No hay categorías eliminadas' : 'Aún no hay Categorías CyberChic'}
                  </h3>
                  <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                    {mostrarEliminadas 
                      ? 'No se encontraron categorías eliminadas en el sistema.'
                      : 'Organiza tus productos en categorías futuristas. ¡Añade tu primera categoría!'
                    }
                  </p>
                  {!mostrarEliminadas && (
                    <Link to={`/employee/ABM/Categorias/newRegister`}>
                      <Button
                        content="Añadir Primera Categoría"
                        type="button"
                        className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold"
                      />
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
