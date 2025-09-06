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
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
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
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 md:mb-8">
          <Button
            content="Volver al Dashboard"
            type="button"
            callback={() => navigate('/employee')}
            className="mb-4 sm:mb-0 bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
          <Link to={`/employee/ABM/Ingredientes/newRegister`}>
            <Button
              content={<FontAwesomeIcon icon={faPlus} />}
              type="button"
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center gap-2 text-sm"
              title="Añadir Nuevo Insumo"
            />
          </Link>
        </div>

        {/* Título */}
        <div className="flex flex-col gap-3 mb-6 md:mb-8">
          <div className="flex items-center gap-3">
            <FontAwesomeIcon icon={faCubesStacked} className="text-4xl lg:text-5xl text-accent-cyan drop-shadow-lg" />
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
              Gestión de Insumos CyberChic
            </h1>
          </div>

          {/* Indicador de sucursal activa */}
          {sucursalActiva ? (
            <div className="flex items-center gap-2 bg-dark-surface px-4 py-2 rounded-lg border border-accent-cyan/30">
              <FontAwesomeIcon icon={faBuilding} className="text-accent-cyan" />
              <span className="text-sm text-text-dark-secondary">Sucursal activa:</span>
              <span className="text-sm font-semibold text-accent-cyan">{sucursalActiva.nombre}</span>
              <span className="text-xs text-text-dark-secondary bg-dark-primary px-2 py-1 rounded">
                {totalItems} insumo{totalItems !== 1 ? 's' : ''} total{totalPages > 1 ? ` | Página ${currentPage} de ${totalPages}` : ''}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-dark-surface px-4 py-2 rounded-lg border border-accent-magenta/30">
              <FontAwesomeIcon icon={faBuilding} className="text-accent-magenta" />
              <span className="text-sm text-accent-magenta">No hay sucursal activa - Selecciona una sucursal</span>
            </div>
          )}
        </div>

        {/* Search Bar y Filtros */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            {/* Campo de búsqueda */}
            <div className="relative flex-1 max-w-md">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <FontAwesomeIcon icon={faSearch} className="text-text-dark-secondary" />
              </div>
              <input
                type="text"
                placeholder="Buscar por denominación..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-dark-surface border border-border-dark-subtle rounded-lg text-text-dark-primary placeholder-text-dark-secondary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent transition-colors"
              />
            </div>

            {/* Filtro por tipo de producto */}
            <div className="flex flex-col gap-2">
              <label className="text-sm text-text-dark-secondary font-medium">
                Filtrar por tipo:
              </label>
              <select
                value={filterParaElaborar}
                onChange={(e) => handleFilterChange(e.target.value as 'all' | 'para-elaborar' | 'no-para-elaborar')}
                className="px-3 py-2 bg-dark-surface border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent transition-colors min-w-[200px]"
              >
                <option value="all">Todos los insumos</option>
                <option value="para-elaborar">Solo para elaborar</option>
                <option value="no-para-elaborar">Solo productos terminados</option>
              </select>
            </div>
          </div>

          {/* Información de resultados */}
          <div className="mt-3 flex flex-wrap gap-2 text-sm text-text-dark-secondary">
            {searchTerm && (
              <span>
                Buscando "{searchTerm}"
              </span>
            )}
            {filterParaElaborar !== 'all' && (
              <span className="bg-accent-cyan/20 text-accent-cyan px-2 py-1 rounded">
                {filterParaElaborar === 'para-elaborar' ? 'Solo para elaborar' : 'Solo productos terminados'}
              </span>
            )}
            <span>
              {totalItems} resultado{totalItems !== 1 ? 's' : ''} encontrado{totalItems !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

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
                          <th className="px-5 py-3">Denominación</th>
                          <th className="px-5 py-3">Imagen</th>
                          <th className="px-5 py-3">Unidad</th>
                          <th className="px-5 py-3 text-center">Tipo</th>
                          <th className="px-5 py-3 text-right">Precio Compra</th>
                          <th className="px-5 py-3 text-right">Precio Venta</th>
                          <th className="px-5 py-3 text-center">Stock Actual</th>
                          <th className="px-5 py-3">Categoría</th>
                          <th className="px-5 py-3 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-dark-subtle">
                        {insumos.map((insumo) => {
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
                            <td className="px-5 py-3 text-center">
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
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              {typeof precioVentaNum === 'number' && !isNaN(precioVentaNum)
                                ? `$${precioVentaNum.toFixed(2)}`
                                : insumo.esParaElaborar 
                                  ? <span className="text-text-dark-secondary text-xs">Para elaborar</span>
                                  : <span className="text-accent-magenta text-xs">Sin precio</span>}
                            </td>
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
