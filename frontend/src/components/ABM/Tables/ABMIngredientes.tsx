import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCubesStacked,
  faEye,
  faPenToSquare,
  faTrashCan,
  faTriangleExclamation,
  faSortUp,
  faSortDown,
} from '@fortawesome/free-solid-svg-icons';
import { Link } from 'react-router-dom';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { InsumoDto } from '../../../Interfaces/ABM/Insumo';
import { Button } from '../../Botones/Button';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { useSucursal } from '../../../context/SucursalProvider';
import { insumoService } from '../../../API/Services/InsumoService';
import { PaginationControls } from '../../Pagination/PaginationControls';
// import { AxiosError } from 'axios'; // eliminado por no uso
import { promotionCheckService } from '../../../API/Services/PromotionCheckService';
import { ABMPageHeader } from '../Common/ABMPageHeader';
// import React from 'react'; // no necesario en React 17+

export const ABMIngredientes = () => {
  const { sucursalActiva } = useSucursal();
  const { getAccessTokenSilently } = useAuth0();
  const [insumos, setInsumos] = useState<InsumoDto[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterParaElaborar, setFilterParaElaborar] = useState<'all' | 'para-elaborar' | 'no-para-elaborar'>('all');
  const [mostrarEliminados, setMostrarEliminados] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage] = useState(10); // Fijo por simplicidad, se puede hacer configurable
  const [insumosInPromotions, setInsumosInPromotions] = useState<Map<string, boolean>>(new Map());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [dependencies, setDependencies] = useState<{ manufacturados: any[]; promociones: any[] } | null>(null);
  const [loadingDependencies, setLoadingDependencies] = useState(false);
  const porcentajeStockMinimo = 1.2;

  // Sorting for table headers
  const [sortField, setSortField] = useState<'denominacion' | 'unidad' | 'tipo' | 'precioCompra' | 'precioVenta' | 'stock'>('denominacion');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const insumosSorted = useMemo(() => {
    const arr = (insumos || []).slice();
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'denominacion') cmp = (a.denominacion || '').localeCompare(b.denominacion || '', 'es', { sensitivity: 'base' });
      else if (sortField === 'unidad') cmp = (a.unidadMedida?.denominacion || '').localeCompare(b.unidadMedida?.denominacion || '', 'es', { sensitivity: 'base' });
      else if (sortField === 'tipo') cmp = Number(a.esParaElaborar ? 0 : 1) - Number(b.esParaElaborar ? 0 : 1);
      else if (sortField === 'precioCompra') cmp = (Number(a.precioCompra) || 0) - (Number(b.precioCompra) || 0);
      else if (sortField === 'precioVenta') cmp = (Number(a.precioVenta) || 0) - (Number(b.precioVenta) || 0);
      else if (sortField === 'stock') cmp = (Number(a.stockActual) || 0) - (Number(b.stockActual) || 0);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [insumos, sortField, sortDir]);

  const checkPromotionsForInsumos = useCallback(async (insumos: InsumoDto[]) => {
    try {
      const token = await getAccessTokenSilently();
      const insumoIds = insumos.map(i => i.id).filter((id): id is string => id !== undefined);
            
      const promotionMap = await promotionCheckService.checkMultipleInsumosInPromotions(
        insumoIds, 
        token
      );
      
      setInsumosInPromotions(promotionMap);
          
    } catch (error) {
      console.error('❌ Error al verificar promociones:', error);
      // En caso de error, limpiar el mapa para no bloquear eliminaciones
      setInsumosInPromotions(new Map());
    } finally {
      // Limpieza opcional
    }
  }, [getAccessTokenSilently]);

  const getInsumos = useCallback(async (page = 1, search = '', filter = 'all', includeDeleted = mostrarEliminados) => {
    // No cargar si no hay sucursal activa
    if (!sucursalActiva) {
      console.log('⏳ ABMIngredientes: No hay sucursal activa, esperando...');
      setIsLoading(false);
      setInsumos([]);
      setTotalItems(0);
      setTotalPages(1);
      return;
    }

    setIsLoading(true);
    try {
      console.log('🔍 ABMIngredientes: Cargando insumos para sucursal:', sucursalActiva.nombre);
      console.log('📄 Página:', page, 'Búsqueda:', search, 'Filtro:', filter);

      const token = await getAccessTokenSilently();
      
      // Preparar parámetros para el servicio
      const params: any = {
        page,
        limit: itemsPerPage,
        search: search.trim() || undefined
      };

      // Agregar filtro de esParaElaborar si no es 'all'
      if (filter === 'para-elaborar') {
        params.esParaElaborar = true;
      } else if (filter === 'no-para-elaborar') {
        params.esParaElaborar = false;
      }

  params.includeDeleted = includeDeleted || undefined;
  const response = await insumoService.getInsumosPaginated(params, token);

      console.log('✅ ABMIngredientes: Insumos paginados cargados:', {
        total: response.total,
        page: response.page,
        limit: response.limit,
        count: response.data?.length || 0,
        filter: filter
      });

      setInsumos(response.data || []);
      setTotalItems(response.total);
      setTotalPages(Math.ceil(response.total / response.limit));
      setCurrentPage(response.page);

      // Verificar promociones para los insumos cargados
      if (response.data && response.data.length > 0) {
        await checkPromotionsForInsumos(response.data);
      }
    } catch (err: any) {
      console.error('❌ ABMIngredientes: Error al cargar insumos:', err);
      notify(err.message || 'Error al cargar insumos', 'error');
      setInsumos([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, [sucursalActiva, itemsPerPage]);

  const handleDeleteRegister = async (id?: string) => {
    if (id === undefined) {
      notify('ID de ingrediente no válido para eliminar', 'error');
      return;
    }
    setConfirmDeleteId(id);
    setDependencies(null);
    setLoadingDependencies(true);
    try {
      const token = await getAccessTokenSilently();
      const deps = await insumoService.getDependencies(id, token);
      setDependencies(deps);
    } catch (err) {
      notify('No se pudieron cargar dependencias', 'error');
    } finally {
      setLoadingDependencies(false);
    }
  };

  const executeCascadeDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      const token = await getAccessTokenSilently();
      if (dependencies && (dependencies.manufacturados.length > 0 || dependencies.promociones.length > 0)) {
        await insumoService.deleteInsumoCascade(confirmDeleteId, token);
      } else {
        await insumoService.deleteInsumo(confirmDeleteId, token);
      }
      setConfirmDeleteId(null);
      getInsumos(currentPage, searchTerm, filterParaElaborar, mostrarEliminados);
    } catch (e: any) {
      notify(e.message || 'Error al eliminar', 'error');
    }
  };

  const cancelDelete = () => {
    setConfirmDeleteId(null);
    setDependencies(null);
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setCurrentPage(1); // Resetear a la primera página cuando se busca
  getInsumos(1, term, filterParaElaborar, mostrarEliminados);
  };

  const handleFilterChange = (filter: 'all' | 'para-elaborar' | 'no-para-elaborar') => {
    setFilterParaElaborar(filter);
    setCurrentPage(1); // Resetear a la primera página cuando se cambia el filtro
  getInsumos(1, searchTerm, filter, mostrarEliminados);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  getInsumos(page, searchTerm, filterParaElaborar, mostrarEliminados);
  };

  useEffect(() => {
    getInsumos(1, searchTerm, filterParaElaborar, mostrarEliminados);
  }, [getInsumos, mostrarEliminados]);

  const handleRestore = async (id?: string) => {
    if (!id) return;
    try {
      const token = await getAccessTokenSilently();
      await insumoService.restoreInsumo(id, token);
      getInsumos(currentPage, searchTerm, filterParaElaborar, mostrarEliminados);
    } catch (e:any) {
      notify(e.message || 'Error al restaurar insumo', 'error');
    }
  };

  return (
    <div className="bg-dark-primary p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <ABMPageHeader
          title="Gestión de Insumos"
          subtitle="Artículos insumo y materias primas"
          addLink={`/employee/ABM/Ingredientes/newRegister`}
          addTitle="Nuevo Insumo"
          icon={faCubesStacked}
          backPath="/employee"
          totalLabel={`Mostrando ${insumos.length} de ${totalItems}`}
          searchValue={searchTerm}
          onSearchChange={(v) => handleSearch(v)}
          filtersContent={(
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              <div className="flex items-center gap-2">
                <label className="text-sm text-text-dark-secondary mr-2">Filtro:</label>
                <select
                  value={filterParaElaborar}
                  onChange={(e) => handleFilterChange(e.target.value as any)}
                  className="px-3 py-2 bg-dark-surface border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent"
                >
                  <option value="all">Todos los insumos</option>
                  <option value="para-elaborar">Solo para elaborar</option>
                  <option value="no-para-elaborar">Solo productos terminados</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-text-dark-secondary">Apartados:</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMostrarEliminados(v => !v)}
                    className={`px-3 py-2 rounded-lg border text-sm transition-colors ${mostrarEliminados ? 'bg-accent-magenta text-dark-primary border-accent-magenta' : 'bg-dark-surface border-border-dark-subtle text-text-dark-primary hover:bg-dark-primary/60'}`}
                    title={mostrarEliminados ? 'Ocultar eliminados inline' : 'Mostrar eliminados inline'}
                  >
                    {mostrarEliminados ? 'Ocultar inline' : 'Inline eliminados'}
                  </button>
                  <Link to="/employee/ABM/Ingredientes/eliminados" className="px-3 py-2 rounded-lg border text-sm bg-dark-surface border-border-dark-subtle text-text-dark-primary hover:bg-dark-primary/60 transition-colors">
                    Ver apartado
                  </Link>
                </div>
              </div>
            </div>
          )}
        />



        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando insumos...</p>
          </div>
        ) : (
          <>
            {insumos && insumos.length > 0 ? (
              <>
                <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm text-left text-text-dark-secondary">
                      <thead className="bg-dark-primary/50 uppercase font-semibold">
                        <tr className="border-b border-border-dark-subtle">
                          <th className="px-5 py-3">
                            <button onClick={() => toggleSort('denominacion')} className="flex items-center gap-2">
                              <span className={`${sortField === 'denominacion' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Denominación</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'denominacion' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'denominacion' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3">Imagen</th>
                          <th className="px-5 py-3">
                            <button onClick={() => toggleSort('unidad')} className="flex items-center gap-2">
                              <span className={`${sortField === 'unidad' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Unidad</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'unidad' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'unidad' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3 text-center min-w-[140px]">
                            <button onClick={() => toggleSort('tipo')} className="flex items-center gap-2 justify-center">
                              <span className={`${sortField === 'tipo' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Tipo</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'tipo' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'tipo' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3 text-right">
                            <button onClick={() => toggleSort('precioCompra')} className="flex items-center gap-2 justify-end">
                              <span className={`${sortField === 'precioCompra' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Precio Compra</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'precioCompra' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'precioCompra' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          {filterParaElaborar !== 'para-elaborar' && (
                          <th className="px-5 py-3 text-right">
                            <button onClick={() => toggleSort('precioVenta')} className="flex items-center gap-2 justify-end">
                              <span className={`${sortField === 'precioVenta' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Precio Venta</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'precioVenta' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'precioVenta' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          )}
                          <th className="px-5 py-3 text-center">
                            <button onClick={() => toggleSort('stock')} className="flex items-center gap-2 justify-center">
                              <span className={`${sortField === 'stock' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Stock Actual</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'stock' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'stock' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3">Categoría</th>
                          <th className="px-5 py-3 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-dark-subtle">
                        {insumosSorted.map((insumo) => {
                        const stockActualNum = Number(insumo.stockActual);
                        const stockMinimoNum = Number(insumo.stockMinimo);
                        const isStockLow =
                          typeof insumo.stockActual === 'number' &&
                          typeof insumo.stockMinimo === 'number' &&
                          stockActualNum <= stockMinimoNum * porcentajeStockMinimo;
                        
                        const precioCompraNum = typeof insumo.precioCompra === 'string' 
                                              ? parseFloat(insumo.precioCompra) 
                                              : insumo.precioCompra;

                        const precioVentaNum = typeof insumo.precioVenta === 'string' 
                                             ? parseFloat(insumo.precioVenta) 
                                             : insumo.precioVenta;

                        return (
                          <tr
                            key={insumo.id}
                            className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                              insumo.deletedAt != null ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                            }`}
                          >
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2">
                                <span className="text-text-dark-primary whitespace-nowrap">
                                  {insumo.denominacion}
                                </span>
                                {insumo.id && insumosInPromotions.get(insumo.id) && (
                                  <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-accent-magenta/20 text-accent-magenta rounded-full border border-accent-magenta/30">
                                    📢 En promoción
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <img
                                src={insumo.urlImagen?.toString() || '/placeholder-image.svg'}
                                alt={insumo.denominacion?.toString()}
                                className="w-16 h-16 object-cover rounded-md bg-dark-primary p-1 border border-border-dark-subtle"
                                onError={(e) => (e.currentTarget.src = '/placeholder-image.svg')}
                              />
                            </td>
                            <td className="px-5 py-3 whitespace-nowrap">{insumo.unidadMedida?.denominacion || 'N/A'}</td>
                            <td className="px-5 py-3 text-center min-w-[140px]">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                insumo.esParaElaborar
                                  ? 'bg-accent-orange/20 text-accent-orange'
                                  : 'bg-accent-cyan/20 text-accent-cyan'
                              }`}>
                                {insumo.esParaElaborar ? 'Para Elaborar' : 'Producto Final'}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              {typeof precioCompraNum === 'number' && !isNaN(precioCompraNum)
                                ? `$${precioCompraNum.toFixed(2)}`
                                : 'N/A'}
                            </td>
                            {filterParaElaborar !== 'para-elaborar' && (
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              {typeof precioVentaNum === 'number' && !isNaN(precioVentaNum)
                                ? `$${precioVentaNum.toFixed(2)}`
                                : insumo.esParaElaborar
                                  ? <span className="text-text-dark-secondary text-xs">Para elaborar</span>
                                  : <span className="text-accent-magenta text-xs">Sin precio</span>}
                            </td>
                            )}
                            <td className={`px-5 py-3 text-center whitespace-nowrap font-medium ${isStockLow ? 'text-accent-magenta' : 'text-text-dark-primary'}`}>
                              {insumo.stockActual}
                              {isStockLow && (
                                <FontAwesomeIcon icon={faTriangleExclamation} className="ml-2 text-accent-magenta" title="Stock bajo" />
                              )}
                            </td>
                            <td className="px-5 py-3 whitespace-nowrap">{insumo.rubroArticulo?.denominacion || 'N/A'}</td>
                            <td className="px-5 py-3">
                              <div className="flex items-center justify-center gap-2">
                                <Link to={`/employee/ABM/Ingredientes/${insumo.id}/agregarStock`}>
                                  <Button
                                    content={'Stock'}
                                    type="button"
                                    className="bg-accent-cyan/20 text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary px-2.5 py-1 rounded-md text-xs transition-colors"
                                    title="Ajustar Stock"
                                  />
                                </Link>
                                <Link to={`/employee/ABM/Ingredientes/edit/${insumo.id}`}>
                                  <Button
                                    type="button"
                                    content={<FontAwesomeIcon icon={faPenToSquare} />}
                                    className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                    title="Editar Insumo"
                                  />
                                </Link>
                                <Link to={`/employee/ABM/Ingredientes/${insumo.id}`}>
                                  <Button
                                    type="button"
                                    content={<FontAwesomeIcon icon={faEye} />}
                                    className="text-text-dark-secondary hover:text-accent-cyan p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                    title="Ver Detalles del Insumo"
                                  />
                                </Link>
                                {insumo.deletedAt ? (
                                  <Button
                                    type="button"
                                    callback={() => handleRestore(insumo.id)}
                                    content={<span className="text-xs font-semibold">Activar</span>}
                                    className="bg-green-500/20 text-green-400 hover:bg-green-500/40 px-2 py-1 rounded-md transition-colors"
                                    title="Restaurar insumo"
                                  />
                                ) : (
                                  <Button
                                    type="button"
                                    callback={() => handleDeleteRegister(insumo.id)}
                                    content={<FontAwesomeIcon icon={faTrashCan} />}
                                    className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors ${
                                      (insumo.id ? insumosInPromotions.get(insumo.id) : false)
                                        ? 'opacity-50 cursor-not-allowed' 
                                        : ''
                                    }`}
                                    disabled={(insumo.id ? insumosInPromotions.get(insumo.id) : false) || false}
                                    title={
                                      (insumo.id ? insumosInPromotions.get(insumo.id) : false)
                                        ? "No se puede eliminar: insumo en promoción activa"
                                        : "Eliminar Insumo"
                                    }
                                  />
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Controles de paginación */}
                <div className="mt-6">
                  <PaginationControls
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={totalItems}
                    itemsPerPage={itemsPerPage}
                    onPageChange={handlePageChange}
                  />
                </div>
              </>
            ) : (
              <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
                {searchTerm ? (
                  <>
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron insumos</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      No hay insumos que coincidan con &quot;{searchTerm}&quot;. Intenta con otro término de búsqueda.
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
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Insumos</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      Parece que la despensa digital está vacía. ¡Añade tu primer insumo para empezar!
                    </p>
                    <Link to={`/employee/ABM/Ingredientes/newRegister`}>
                      <Button
                        content="Añadir Primer Insumo"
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
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-dark-surface border border-border-dark-subtle rounded-xl shadow-xl w-full max-w-lg animate-fade-in">
            <div className="p-5 border-b border-border-dark-subtle">
              <h3 className="text-lg font-semibold text-text-dark-primary">Confirmar eliminación de insumo</h3>
              <p className="text-sm text-text-dark-secondary mt-1">Esta acción realizará un borrado lógico. {dependencies && (dependencies.manufacturados.length>0 || dependencies.promociones.length>0) ? 'Se aplicará una cascada.' : ''}</p>
            </div>
            <div className="p-5 max-h-[60vh] overflow-y-auto space-y-4">
              {loadingDependencies && (
                <p className="text-text-dark-secondary text-sm">Cargando dependencias...</p>
              )}
              {!loadingDependencies && dependencies && (
                <>
                  {(dependencies.manufacturados.length > 0 || dependencies.promociones.length > 0) ? (
                    <div className="space-y-3">
                      {dependencies.manufacturados.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-accent-cyan mb-1">Artículos Manufacturados afectados ({dependencies.manufacturados.length})</h4>
                          <ul className="text-xs list-disc pl-4 space-y-0.5 text-text-dark-secondary">
                            {dependencies.manufacturados.map(m => (
                              <li key={m.id}>{m.denominacion}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {dependencies.promociones.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-accent-magenta mb-1">Promociones desactivadas ({dependencies.promociones.length})</h4>
                          <ul className="text-xs list-disc pl-4 space-y-0.5 text-text-dark-secondary">
                            {dependencies.promociones.map(p => (
                              <li key={p.id}>{p.denominacion}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className="p-3 rounded-md bg-dark-primary/40 border border-border-dark-subtle text-xs text-text-dark-secondary">
                        Se realizará: <strong className="text-text-dark-primary">Soft delete</strong> del insumo, soft delete de manufacturados listados y <strong className="text-text-dark-primary">desactivación</strong> de promociones.
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-text-dark-secondary">No hay dependencias. Se eliminará solo el insumo.</p>
                  )}
                </>
              )}
            </div>
            <div className="p-5 border-t border-border-dark-subtle flex justify-end gap-3">
              <Button type="button" content="Cancelar" callback={cancelDelete} className="bg-dark-primary/40 hover:bg-dark-primary text-text-dark-secondary hover:text-text-dark-primary px-4 py-2 rounded-md text-sm" />
              <Button type="button" content={dependencies && (dependencies.manufacturados.length>0 || dependencies.promociones.length>0) ? 'Eliminar en cascada' : 'Eliminar'} callback={executeCascadeDelete} className="bg-accent-magenta text-dark-primary hover:bg-accent-magenta-hover px-4 py-2 rounded-md text-sm font-semibold" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
