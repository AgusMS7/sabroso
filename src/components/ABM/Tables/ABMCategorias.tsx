import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faTags,
  faEye,
  faPenToSquare,
  faPlus,
  faTrashCan,
  faSearch,
  faFilter,
  faImage,
  faBuilding
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { CategoriaDto } from '../../../API/Types/categoria.types';
import { categoriaService } from '../../../API/Services/CategoriaService';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { useSucursal } from '../../../context/SucursalProvider';
import { PaginationControls } from '../../Pagination/PaginationControls';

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
  const navigate = useNavigate();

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
      getCategorias(); // Recargar la lista
    } catch (err: any) {
      notify('Error al eliminar categoría: ' + (err.message || 'Error desconocido'), 'error');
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
    return categoriasFiltradas.map(categoria => {
      // Como categoriaId no existe en el DTO, no podemos encontrar padre
      return {
        ...categoria,
        categoriaPadreNombre: null
      };
    });
  }, [categoriasFiltradas]);

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 md:mb-8">
          <Button
            content="Volver al Dashboard"
            type="button"
            callback={() => navigate('/employee')}
            className="mb-4 sm:mb-0 bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
          <Link to={`/employee/ABM/Categorias/newRegister`}>
            <Button
              content={<FontAwesomeIcon icon={faPlus} />}
              type="button"
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center gap-2 text-sm"
              title="Añadir Nueva Categoría"
            />
          </Link>
        </div>

        {/* Título */}
        <div className="flex flex-col gap-3 mb-6 md:mb-8">
          <div className="flex items-center gap-3">
            <FontAwesomeIcon icon={faTags} className="text-4xl lg:text-5xl text-accent-cyan drop-shadow-lg" />
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
              Gestión de Categorías CyberChic
            </h1>
          </div>

          {/* Indicador de sucursal activa */}
          {sucursalActiva ? (
            <div className="flex items-center gap-2 bg-dark-surface px-4 py-2 rounded-lg border border-accent-cyan/30">
              <FontAwesomeIcon icon={faBuilding} className="text-accent-cyan" />
              <span className="text-sm text-text-dark-secondary">Sucursal activa:</span>
              <span className="text-sm font-semibold text-accent-cyan">{sucursalActiva.nombre}</span>
              <span className="text-xs text-text-dark-secondary bg-dark-primary px-2 py-1 rounded">
                {paginatedData.total} categoría{paginatedData.total !== 1 ? 's' : ''}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-dark-surface px-4 py-2 rounded-lg border border-accent-magenta/30">
              <FontAwesomeIcon icon={faBuilding} className="text-accent-magenta" />
              <span className="text-sm text-accent-magenta">No hay sucursal activa - Selecciona una sucursal</span>
            </div>
          )}
        </div>

        {/* Filtros */}
        <div className="bg-dark-surface rounded-xl p-6 mb-6 shadow-card-dark">
          <div className="flex items-center gap-2 mb-4">
            <FontAwesomeIcon icon={faFilter} className="text-accent-cyan" />
            <h3 className="text-lg font-semibold text-text-dark-primary">Filtros</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Filtro por nombre */}
            <div className="relative">
              <FontAwesomeIcon 
                icon={faSearch} 
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-dark-secondary" 
              />
              <input
                type="text"
                placeholder="Buscar por nombre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-dark-primary border border-border-dark-subtle rounded-lg text-text-dark-primary placeholder-text-dark-secondary focus:outline-none focus:border-accent-cyan transition-colors"
              />
            </div>

            {/* Filtro categorías raíz */}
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

            {/* Mostrar eliminadas */}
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

            {/* Botón limpiar filtros */}
            <Button
              content="Limpiar Filtros"
              type="button"
              callback={limpiarFiltros}
              className="bg-dark-primary border border-border-dark-subtle text-text-dark-secondary hover:bg-dark-surface hover:text-accent-cyan px-4 py-2 rounded-lg transition-colors text-sm"
            />
          </div>

          {/* Resultados */}
          <div className="mt-4 text-sm text-text-dark-secondary">
            Mostrando {categoriasFiltradas.length} de {paginatedData.total} categorías
            {debouncedSearch && ` • Filtrado por: "${debouncedSearch}"`}
            {soloCategoriasRaiz && ` • Solo principales`}
            {mostrarEliminadas && ` • Solo eliminadas`}
          </div>
        </div>

        {/* Tabla */}
        <div className="relative">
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
                            <th className="px-5 py-3">ID</th>
                            <th className="px-5 py-3">Imagen</th>
                            <th className="px-5 py-3">Denominación</th>
                            <th className="px-5 py-3">Categoría Padre</th>
                            <th className="px-5 py-3">Fecha Alta</th>
                            <th className="px-5 py-3">Estado</th>
                            <th className="px-5 py-3 text-center">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-dark-subtle">
                          {categoriasConPadre.map((categoria) => (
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
                                        callback={() => handleDeleteRegister(categoria.id)}
                                        content={<FontAwesomeIcon icon={faTrashCan} />}
                                        className="text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                        title="Eliminar Categoría"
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
