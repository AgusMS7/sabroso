import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEye,
  faPenToSquare,
  faBoxesStacked,
  faPlus,
  faTrashCan,
} from '@fortawesome/free-solid-svg-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getAll, softDelete } from '../../../API/Requests/BaseRequests';
import { AxiosError } from 'axios';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';

export const ABMProductos = () => {
  const [productos, setProductos] = useState<ArticuloManufacturado[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categorias, setCategorias] = useState<{ id: string; denominacion: string }[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const navigate = useNavigate();

  const getProductos = async () => {
    setIsLoading(true);
    try {
      const response = await getAll({
        endpoint: 'articulos-manufacturados',
      });
      let productosArray = [];
      if (Array.isArray(response)) {
        productosArray = response;
      } else if (response && typeof response === 'object') {
        const dataSources = [response.data, response.content, response.items, response.results];
        const foundArray = dataSources.find(Array.isArray);
        productosArray = foundArray || [];
      } else {
        productosArray = [];
      }
      setProductos(productosArray);
    } catch (err) {
      const error = err as AxiosError;
      notify(error.message, 'error');
      setProductos([]);
    } finally {
      setIsLoading(false);
    }
  };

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
      getProductos();
    } catch (err) {
      const error = err as AxiosError;
      notify(error.message, 'error');
    }
  };

  useEffect(() => {
    getProductos();
  }, []);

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

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentProductos = productos.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(productos.length / itemsPerPage);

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

        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-96 bg-dark-surface rounded-xl shadow-card-dark p-8">
            <MoonLoader size={50} color="#00E0FF" />
            <p className="mt-4 text-text-dark-secondary">Cargando productos...</p>
          </div>
        ) : (
          <>
            {currentProductos && currentProductos.length > 0 ? (
              <>
                <div className="bg-dark-surface shadow-card-dark rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm text-left text-text-dark-secondary">
                      <thead className="bg-dark-primary/50 uppercase font-semibold">
                        <tr className="border-b border-border-dark-subtle">
                          <th className="px-5 py-3">ID</th>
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
                        {currentProductos.map((producto) => {
                          const categoriaId = producto.categoriaId || producto.categoria?.id;
                          const categoriaNombre = categorias.find(cat => cat.id === categoriaId)?.denominacion || 'N/A';
                          return (
                            <tr
                              key={producto.id}
                              className={`hover:bg-dark-primary/30 transition-colors duration-150 ${
                                producto.fechaBaja != null ? 'bg-red-900/30 hover:bg-red-800/50 opacity-70' : 'even:bg-dark-primary/10'
                              }`}
                            >
                              <td className="px-5 py-3 font-medium text-text-dark-primary whitespace-nowrap">{producto.id}</td>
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
                                    className={`text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors ${producto.fechaBaja ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    disabled={!!producto.fechaBaja}
                                    title={producto.fechaBaja ? "Producto ya eliminado" : "Eliminar Producto"}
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
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-3 mt-6 pt-4 border-t border-border-dark-subtle">
                    <Button
                      type="button"
                      content="Anterior"
                      callback={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${currentPage === 1 ? 'bg-dark-primary text-text-dark-secondary/50 cursor-not-allowed' : 'bg-dark-primary text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary'}`}
                    />
                    <span className="text-sm text-text-dark-secondary">
                      Página {currentPage} de {totalPages}
                    </span>
                    <Button
                      type="button"
                      content="Siguiente"
                      callback={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${currentPage === totalPages ? 'bg-dark-primary text-text-dark-secondary/50 cursor-not-allowed' : 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover'}`}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 bg-dark-surface rounded-xl shadow-card-dark">
                <img src="/no-results.svg" alt="No hay productos" className="mx-auto mb-6 h-32 w-32 opacity-60" />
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
              </div>
            )}
          </>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
