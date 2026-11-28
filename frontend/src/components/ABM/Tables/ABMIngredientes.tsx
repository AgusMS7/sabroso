import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCubesStacked,
  faEye,
  faPenToSquare,
  faPlus,
  faTrashCan,
  faTriangleExclamation,
  faSearch,
  faBuilding,
  faSort,
  faSortUp,
  faSortDown,
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { InsumoDto } from '../../../Interfaces/ABM/Insumo';
import { Button } from '../../Botones/Button';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { MoonLoader } from 'react-spinners';
import { useSucursal } from '../../../context/SucursalProvider';
import { insumoService } from '../../../API/Services/InsumoService';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { AxiosError } from 'axios';
import { promotionCheckService } from '../../../API/Services/PromotionCheckService';
import { ABMPageHeader } from '../Common/ABMPageHeader';

export const ABMIngredientes = () => {
  const { sucursalActiva } = useSucursal();
  const { getAccessTokenSilently } = useAuth0();
  const [insumos, setInsumos] = useState<InsumoDto[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterParaElaborar, setFilterParaElaborar] = useState<'all' | 'para-elaborar' | 'no-para-elaborar'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage] = useState(10); // Fijo por simplicidad, se puede hacer configurable
  const [insumosInPromotions, setInsumosInPromotions] = useState<Map<string, boolean>>(new Map());
  const navigate = useNavigate();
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

  const getInsumos = useCallback(async (page = 1, search = '', filter = 'all') => {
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
    try {
      const token = await getAccessTokenSilently();
      await insumoService.deleteInsumo(id, token);
      notify('Ingrediente eliminado (soft delete) correctamente', 'success');
      // Recargar la página actual después de eliminar
      getInsumos(currentPage, searchTerm);
    } catch (err) {
      const error = err as AxiosError;
      notify(error.message || 'Error al eliminar insumo', 'error');
    }
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setCurrentPage(1); // Resetear a la primera página cuando se busca
    getInsumos(1, term, filterParaElaborar);
  };

  const handleFilterChange = (filter: 'all' | 'para-elaborar' | 'no-para-elaborar') => {
    setFilterParaElaborar(filter);
    setCurrentPage(1); // Resetear a la primera página cuando se cambia el filtro
    getInsumos(1, searchTerm, filter);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    getInsumos(page, searchTerm, filterParaElaborar);
  };

  useEffect(() => {
    getInsumos(1, '', 'all');
  }, [getInsumos]);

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
            <div className="grid grid-cols-1 sm:grid-cols-1 gap-3 w-full">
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
                                <Button
                                  type="button"
                                  callback={() => handleDeleteRegister(insumo.id)}
                                  content={<FontAwesomeIcon icon={faTrashCan} />}
                                  className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors ${
                                    insumo.deletedAt || (insumo.id ? insumosInPromotions.get(insumo.id) : false)
                                      ? 'opacity-50 cursor-not-allowed' 
                                      : ''
                                  }`}
                                  disabled={!!insumo.deletedAt || (insumo.id ? insumosInPromotions.get(insumo.id) : false) || false}
                                  title={
                                    insumo.deletedAt 
                                      ? "Ingrediente ya eliminado" 
                                      : (insumo.id ? insumosInPromotions.get(insumo.id) : false)
                                      ? "No se puede eliminar: insumo en promoción activa"
                                      : "Eliminar Insumo"
                                  }
                                />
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
                      No hay insumos que coincidan con "{searchTerm}". Intenta con otro término de búsqueda.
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
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Insumos CyberChic</h3>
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
    </div>
  );
};
