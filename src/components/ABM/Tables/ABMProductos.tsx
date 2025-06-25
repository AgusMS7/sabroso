import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEye,
  faPenToSquare,
  faBoxesStacked,
  faPlus,
  faTrashCan,
  faSearch,
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import { getAll, softDelete } from '../../../API/Requests/BaseRequests';
import { AxiosError } from 'axios';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { ArticulosManufacturadosService } from '../../../API/Requests/ProductoRequests/ArticulosManufacturadosService';
import { PaginationControls } from '../../Pagination/PaginationControls';

const ITEMS_PER_PAGE = 10;

export const ABMProductos = () => {
  const [productos, setProductos] = useState<ArticuloManufacturado[]>([]);
  const [filteredProductos, setFilteredProductos] = useState<ArticuloManufacturado[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [categorias, setCategorias] = useState<{ id: string; denominacion: string }[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const navigate = useNavigate();

  const getProductos = useCallback(async (page: number = 1) => {
    setIsLoading(true);
    try {
      const response = await ArticulosManufacturadosService.list({
        page: page,
        limit: ITEMS_PER_PAGE
      });
      
      // La respuesta del API incluye: data, total, page, limit
      const { data, total, page: currentPageFromAPI, limit } = response.data;
      
      setProductos(data || []);
      setFilteredProductos(data || []);
      setTotalItems(total || 0);
      setTotalPages(Math.ceil((total || 0) / limit));
      setCurrentPage(currentPageFromAPI || page);
      
    } catch (err) {
      const error = err as AxiosError;
      notify(error.message || 'Error al cargar productos', 'error');
      setProductos([]);
      setFilteredProductos([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleDeleteRegister = async (id?: number | string) => {
    if (id === undefined) {
      notify('ID de producto no válido para eliminar', 'error');
      return;
    }
    try {
      await softDelete({
        endpoint: 'articulos-manufacturados',
        id: id,
      });
      notify('Producto eliminado (soft delete) correctamente', 'success');
      // Recargar la página actual después de eliminar
      await getProductos(currentPage);
    } catch (err) {
      const error = err as AxiosError;
      notify(error.message || 'Error al eliminar producto', 'error');
    }
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    getProductos(newPage);
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (term.trim() === '') {
      setFilteredProductos(productos);
    } else {
      const filtered = productos.filter(producto =>
        producto.denominacion?.toLowerCase().includes(term.toLowerCase())
      );
      setFilteredProductos(filtered);
    }
  };

  useEffect(() => {
    getProductos(currentPage);
  }, [getProductos, currentPage]);

  useEffect(() => {
    // Aplicar filtro cuando cambien los productos
    handleSearch(searchTerm);
  }, [productos, searchTerm]);

  useEffect(() => {
    getAll({ endpoint: 'rubros-articulos' }).then((data) => {
      let categoriasArray = [];
      if (Array.isArray(data)) {
        categoriasArray = data;
      } else if (data && typeof data === 'object') {
        const dataSources = [data.data, data.content, data.items, data.results];
        const foundArray = dataSources.find(Array.isArray);
        categoriasArray = foundArray || [];
      }
      setCategorias(categoriasArray);
    }).catch(error => {
      notify("Error al cargar categorías: " + error.message, "error");
      setCategorias([]);
    });
  }, []);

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
          <Link to={`/employee/ABM/Productos/newRegister`}>
            <Button
              content={<FontAwesomeIcon icon={faPlus} />}
              type="button"
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 flex items-center gap-2 text-sm"
              title="Añadir Nuevo Producto"
            />
          </Link>
        </div>
        <div className="flex items-center gap-3 mb-6 md:mb-8">
          <FontAwesomeIcon icon={faBoxesStacked} className="text-4xl lg:text-5xl text-accent-cyan drop-shadow-lg" />
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
            Gestión de Productos CyberChic
          </h1>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative max-w-md">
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
          {searchTerm && (
            <p className="mt-2 text-sm text-text-dark-secondary">
              Mostrando {filteredProductos.length} de {productos.length} productos en esta página
            </p>
          )}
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
                          <th className="px-5 py-3">Denominación</th>
                          <th className="px-5 py-3">Imagen</th>
                          <th className="px-5 py-3">Descripción</th>
                          <th className="px-5 py-3 text-right">Precio</th>
                          <th className="px-5 py-3 text-center">Tiempo Estimado</th>
                          <th className="px-5 py-3">Categoría</th>
                          <th className="px-5 py-3 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-dark-subtle">
                        {filteredProductos.map((producto) => {
                          const categoriaId = producto.categoriaId || producto.categoria?.id;
                          const categoriaNombre = categorias.find(cat => cat.id === categoriaId)?.denominacion || 'N/A';
                          return (
                            <tr
                              key={producto.id}
                              className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                                producto.deletedAt != null ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                              }`}
                            >
                             
                              <td className="px-5 py-3 text-text-dark-primary whitespace-nowrap">{producto.denominacion}</td>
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
                                    callback={() => handleDeleteRegister(producto.id)}
                                    content={<FontAwesomeIcon icon={faTrashCan} />}
                                    className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors ${producto.deletedAt ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    disabled={!!producto.deletedAt}
                                    title={producto.deletedAt ? "Producto ya eliminado" : "Eliminar Producto"}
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
                      No hay productos que coincidan con "{searchTerm}". Intenta con otro término de búsqueda.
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
                    <h3 className="text-xl font-display text-text-dark-primary mb-2">Aún no hay Productos CyberChic</h3>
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
    </div>
  );
};
