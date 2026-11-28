import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEye,
  faPenToSquare,
  faBoxesStacked,
  faTrashCan,
  faSortUp,
  faSortDown,
} from '@fortawesome/free-solid-svg-icons';
import { Link } from 'react-router-dom';
import { useEffect, useState, useCallback, useRef } from 'react';
import { AxiosError } from 'axios';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { PaginationControls } from '../../Pagination/PaginationControls';
import { useAuth0 } from '@auth0/auth0-react';
import { useSucursal } from '../../../context/SucursalProvider';
import { ArticuloManufacturadoService } from '../../../API/Services/ArticuloManufacturadoService';
import { ProductoDependenciesModal } from '../Modals/ProductoDependenciesModal';
import { ArticuloManufacturadoDto } from '../../../API/Types/articulo.types';
import { apiService } from '../../../API/Services/ApiService';
import { promotionCheckService } from '../../../API/Services/PromotionCheckService';
import { ABMPageHeader } from '../Common/ABMPageHeader';

const ITEMS_PER_PAGE = 10;

export const ABMProductos = () => {
  const { sucursalActiva } = useSucursal();
  const [productos, setProductos] = useState<ArticuloManufacturadoDto[]>([]);
  const [filteredProductos, setFilteredProductos] = useState<ArticuloManufacturadoDto[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [categorias, setCategorias] = useState<{ id: string; denominacion: string }[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [filterCategoria, setFilterCategoria] = useState<string>('');
  const [productsInPromotions, setProductsInPromotions] = useState<Map<string, boolean>>(new Map());
  const [sortField, setSortField] = useState<'denominacion' | 'precio' | 'tiempo' | 'categoria'>('denominacion');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  // const navigate = useNavigate(); // reservado para futuras redirecciones
  const { getAccessTokenSilently } = useAuth0();
  const service = ArticuloManufacturadoService.getInstance();
  const [showDependenciesModal, setShowDependenciesModal] = useState(false);
  const [dependenciesLoading, setDependenciesLoading] = useState(false);
  const [currentDependencies, setCurrentDependencies] = useState<{ articulo?: { id: string; denominacion: string }; promociones?: any[] }>({});
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const checkPromotionsForProducts = useCallback(async (products: ArticuloManufacturadoDto[]) => {
    try {
      const token = await getAccessTokenSilently();
      const productIds = products.map(p => p.id);
            
      const promotionMap = await promotionCheckService.checkMultipleArticulosManufacturadosInPromotions(
        productIds, 
        token
      );
      
      setProductsInPromotions(promotionMap);
  
      
    } catch (error) {
      console.error('❌ ABMProductos: Error al verificar promociones:', error);
      // En caso de error, limpiar el mapa para no bloquear eliminaciones
      setProductsInPromotions(new Map());
    } finally {
      // Limpieza opcional
    }
  }, [getAccessTokenSilently]);

  const getProductos = useCallback(async (page: number = 1) => {
    // No cargar si no hay sucursal activa
    if (!sucursalActiva) {
      console.log('⏳ ABMProductos: No hay sucursal activa, esperando...');
      setIsLoading(false);
      setProductos([]);
      setFilteredProductos([]);
      return;
    }

    setIsLoading(true);
    try {
      console.log('🔍 ABMProductos: Cargando productos para sucursal:', sucursalActiva.nombre);

  const response = await service.getArticulos({
        page: page,
        limit: ITEMS_PER_PAGE,
        nombre: (searchTerm || '').trim() || undefined,
      });

      const { data, total, page: currentPageFromAPI } = response;

      console.log('✅ ABMProductos: Productos cargados:', data?.length || 0);
      console.log('📊 ABMProductos: Total productos:', total);
      console.log('📄 ABMProductos: Página actual:', currentPageFromAPI);

      setProductos(data || []);
      setFilteredProductos(data || []);
      setTotalItems(total || 0);
      setTotalPages(Math.ceil((total || 0) / ITEMS_PER_PAGE));
      setCurrentPage(currentPageFromAPI || page);

      // Verificar promociones para los productos cargados
      if (data && data.length > 0) {
        await checkPromotionsForProducts(data);
      }

    } catch (err) {
      const error = err as AxiosError;
      console.error('❌ ABMProductos: Error al cargar productos:', error);
      notify(error.message || 'Error al cargar productos', 'error');
      setProductos([]);
      setFilteredProductos([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, [sucursalActiva]);

  const handleDeleteRegister = async (id?: number | string) => {
    if (id === undefined) {
      notify('ID de producto no válido para eliminar', 'error');
      return;
    }
    try {
      const token = await getAccessTokenSilently();
      await service.deleteArticulo(String(id), token);
      // Recargar la página actual después de eliminar
      await getProductos(currentPage);
    } catch (err: any) {
      console.error('❌ ABMProductos: Error al eliminar producto:', err);
      notify(err.message || 'Error al eliminar producto', 'error');
    }
  };

  const openDependencies = async (id: string) => {
    try {
      setPendingDeleteId(id);
      setDependenciesLoading(true);
      setShowDependenciesModal(true);
      const token = await getAccessTokenSilently();
      const deps = await service.getDependencies(id, token);
      setCurrentDependencies({ articulo: deps.articulo, promociones: deps.promociones });
    } catch (e: any) {
      notify(e.message || 'Error obteniendo dependencias', 'error');
      setShowDependenciesModal(false);
    } finally {
      setDependenciesLoading(false);
    }
  };

  const confirmDeleteWithDependencies = async () => {
    if (!pendingDeleteId) return;
    setShowDependenciesModal(false);
    await handleDeleteRegister(pendingDeleteId);
    setPendingDeleteId(null);
    setCurrentDependencies({});
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    getProductos(newPage);
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      setCurrentPage(1);
      getProductos(1);
    }, 300);
  };

  useEffect(() => {
    getProductos(currentPage);
  }, [getProductos, currentPage]);

  useEffect(() => {
    const term = (searchTerm || '').trim().toLowerCase();
    const filtered = productos.filter(producto => {
      const matchesSearch = !term || (producto.denominacion || '').toLowerCase().includes(term);
      const categoriaId = producto.categoriaId || producto.categoria?.id || '';
      const matchesCategoria = !filterCategoria || String(categoriaId) === String(filterCategoria);
      return matchesSearch && matchesCategoria;
    });
    setFilteredProductos(filtered);
  }, [productos, searchTerm, filterCategoria]);

  useEffect(() => {
    const loadCategorias = async () => {
      if (!sucursalActiva) return;

      try {
        console.log('🏷️ ABMProductos: Cargando categorías...');
        const data = await apiService.get<{ id: string; denominacion: string }[]>('categorias');

        console.log('✅ ABMProductos: Categorías cargadas:', data?.length || 0);
        setCategorias(data || []);
      } catch (error: any) {
        console.error('❌ ABMProductos: Error al cargar categorías:', error);
        notify("Error al cargar categorías: " + error.message, "error");
        setCategorias([]);
      }
    };
    loadCategorias();
  }, [sucursalActiva]);

  const filtersContent = (
    <select
      value={filterCategoria}
      onChange={(e) => setFilterCategoria(e.target.value)}
      className="bg-dark-primary border border-border-dark-subtle text-text-dark-primary rounded-md px-3 py-2 text-sm"
    >
      <option value="">Todas las categorías</option>
      {categorias.map(c => (
        <option key={c.id} value={c.id}>{c.denominacion}</option>
      ))}
    </select>
  );

  return (
    <div className="p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-screen-xl mx-auto">
        <div className="mb-6 md:mb-8">
          <ABMPageHeader
            title="Gestión de Productos"
            icon={faBoxesStacked}
            addLink={`/employee/ABM/Productos/newRegister`}
            addTitle="Añadir Nuevo Producto"
            totalLabel={`Mostrando ${filteredProductos.length} de ${totalItems || 0}`}
            searchValue={searchTerm}
            onSearchChange={handleSearch}
            backPath={'/employee'}
            filtersContent={filtersContent}
          />
          <div className="mt-2 flex justify-end">
            <Link to="/employee/ABM/Productos/eliminados" className="text-sm text-accent-cyan hover:underline">Ver Productos Eliminados</Link>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando productos...</p>
          </div>
        ) : (
          <>
            {filteredProductos && filteredProductos.length > 0 ? (
              <>
                <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm text-left text-text-dark-secondary">
                      <thead className="bg-dark-primary/50 uppercase font-semibold">
                        <tr className="border-b border-border-dark-subtle">
                          <th className="px-5 py-3">
                            <button onClick={() => { setSortDir(prev => (sortField==='denominacion' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('denominacion'); }} className="flex items-center gap-2">
                              <span className={`${sortField === 'denominacion' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Denominación</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'denominacion' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'denominacion' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3">Imagen</th>
                          <th className="px-5 py-3">Descripción</th>
                          <th className="px-5 py-3 text-right">
                            <button onClick={() => { setSortDir(prev => (sortField==='precio' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('precio'); }} className="flex items-center gap-2 ml-auto">
                              <span className={`${sortField === 'precio' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Precio</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'precio' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'precio' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3 text-center">
                            <button onClick={() => { setSortDir(prev => (sortField==='tiempo' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('tiempo'); }} className="flex items-center gap-2 mx-auto">
                              <span className={`${sortField === 'tiempo' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Tiempo Estimado</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'tiempo' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'tiempo' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3">
                            <button onClick={() => { setSortDir(prev => (sortField==='categoria' ? (prev==='asc'?'desc':'asc') : 'asc')); setSortField('categoria'); }} className="flex items-center gap-2">
                              <span className={`${sortField === 'categoria' ? 'text-accent-cyan' : 'text-text-dark-primary'}`}>Categoría</span>
                              <span className="inline-flex flex-col items-center leading-none -my-1">
                                <FontAwesomeIcon icon={faSortUp} className={`text-[11px] ${sortField === 'categoria' ? (sortDir === 'asc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                                <FontAwesomeIcon icon={faSortDown} className={`-mt-1 text-[11px] ${sortField === 'categoria' ? (sortDir === 'desc' ? 'text-accent-cyan' : 'text-text-dark-secondary') : 'text-text-dark-secondary'}`} />
                              </span>
                            </button>
                          </th>
                          <th className="px-5 py-3 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-dark-subtle">
                        {filteredProductos.slice().sort((a, b) => {
                          let cmp = 0;
                          if (sortField === 'denominacion') {
                            const aName = (a.denominacion || '').toString();
                            const bName = (b.denominacion || '').toString();
                            cmp = aName.localeCompare(bName, 'es', { sensitivity: 'base' });
                          } else if (sortField === 'precio') {
                            const aPrecio = parseFloat(String(a.precioVenta || 0));
                            const bPrecio = parseFloat(String(b.precioVenta || 0));
                            cmp = aPrecio - bPrecio;
                          } else if (sortField === 'tiempo') {
                            const aTiempo = Number(a.tiempoEstimadoCocina || 0);
                            const bTiempo = Number(b.tiempoEstimadoCocina || 0);
                            cmp = aTiempo - bTiempo;
                          } else if (sortField === 'categoria') {
                            const getCatName = (p: any) => {
                              const catId = p.categoriaId || p.categoria?.id || '';
                              const cat = categorias.find(cc => cc.id === catId);
                              return (cat?.denominacion || '').toString();
                            };
                            cmp = getCatName(a).localeCompare(getCatName(b), 'es', { sensitivity: 'base' });
                          }
                          return sortDir === 'asc' ? cmp : -cmp;
                        }).map((producto) => {
                          const categoriaId = producto.categoriaId || producto.categoria?.id;
                          const categoriaNombre = categorias.find(cat => cat.id === categoriaId)?.denominacion || 'N/A';
                          return (
                            <tr
                              key={producto.id}
                              className={`hover:bg-dark-primary/30 transition-colors duration-150 even:bg-dark-primary/10`}
                            >
                             
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-text-dark-primary whitespace-nowrap">
                                    {producto.denominacion}
                                  </span>
                                  {productsInPromotions.get(producto.id) && (
                                    <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-accent-magenta/20 text-accent-magenta rounded-full border border-accent-magenta/30">
                                      📢 En promoción
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-5 py-3">
                                <img
                                  src={producto.urlImagen || "/burga.jpg"}
                                  alt={producto.denominacion?.toString()}
                                  className="w-16 h-16 object-cover rounded-md bg-dark-primary p-1 border border-border-dark-subtle"
                                  onError={(e) => (e.currentTarget.src = '/burga.jpg')}
                                />
                              </td>
                              <td className="px-5 py-3 max-w-xs truncate" title={producto.descripcion || undefined}>{producto.descripcion}</td>
                              <td className="px-5 py-3 text-right whitespace-nowrap text-accent-magenta font-semibold">
                                {typeof producto.precioVenta === 'number'
                                  ? `$${producto.precioVenta.toFixed(2)}`
                                  : producto.precioVenta && !isNaN(parseFloat(String(producto.precioVenta)))
                                  ? `$${parseFloat(String(producto.precioVenta)).toFixed(2)}`
                                  : 'N/A'}
                              </td>
                              <td className="px-5 py-3 text-center whitespace-nowrap">{producto.tiempoEstimadoCocina} min</td>
                              <td className="px-5 py-3 whitespace-nowrap">{categoriaNombre}</td>
                              <td className="px-5 py-3">
                                <div className="flex items-center justify-center gap-2">
                                  <Link to={`/employee/ABM/Productos/edit/${producto.id}`}>
                                    <Button
                                      type="button"
                                      content={<FontAwesomeIcon icon={faPenToSquare} />}
                                      className="text-accent-cyan hover:text-accent-cyan-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                      title="Editar Producto"
                                    />
                                  </Link>
                                  <Link to={`/employee/ABM/Productos/${producto.id}`}>
                                    <Button
                                      type="button"
                                      content={<FontAwesomeIcon icon={faEye} />}
                                      className="text-text-dark-secondary hover:text-accent-cyan p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors"
                                      title="Ver Detalles del Producto"
                                    />
                                  </Link>
                                  <Button
                                    type="button"
                                    callback={() => openDependencies(String(producto.id))}
                                    content={<FontAwesomeIcon icon={faTrashCan} />}
                                    className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors`}
                                    title={"Eliminar (ver dependencias)"}
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  
                  {/* Controles de paginación mejorados */}
                  {totalPages > 0 && !searchTerm && (
                    <PaginationControls
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={handlePageChange}
                      itemsPerPage={ITEMS_PER_PAGE}
                      totalItems={totalItems}
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
                {searchTerm ? (
                  <>
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">No se encontraron productos</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      No hay productos que coincidan con &quot;{searchTerm}&quot;. Intenta con otro término de búsqueda.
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
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Productos</h3>
                    <p className="text-text-dark-secondary max-w-md mx-auto mb-6">
                      La cocina futurista espera tus creaciones. ¡Añade tu primer producto!
                    </p>
                    <Link to={`/employee/ABM/Productos/newRegister`}>
                      <Button
                        content="Añadir Primer Producto"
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
      <ProductoDependenciesModal
        open={showDependenciesModal}
        onClose={() => { setShowDependenciesModal(false); setPendingDeleteId(null); }}
        loading={dependenciesLoading}
        productoNombre={currentDependencies.articulo?.denominacion}
        promociones={currentDependencies.promociones as any[]}
        onConfirmDelete={confirmDeleteWithDependencies}
      />
    </div>
  );
};
