import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus,
  faSearch,
  faEdit,
  faTrash,
  faEye,
  faImage,
  faClock,
  faTag,
  faExclamationTriangle,
  faUndo,
  faChartBar,
  faTimes
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../components/Botones/Button';
import { Loader } from '../../components/Loader/Loader';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { useAuth0 } from '@auth0/auth0-react';
import { ArticulosManufacturadosService } from '../../API/Requests/ProductoRequests/ArticulosManufacturadosService';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import { ArticulosResponse, PaginationOptions, LoadingState } from '../../Interfaces/ABM/ArticuloManufacturadoInterfaces';

interface TabType {
  key: 'active' | 'deleted';
  label: string;
  icon: any;
}

const TABS: TabType[] = [
  { key: 'active', label: 'Productos Activos', icon: faTag },
  { key: 'deleted', label: 'Productos Eliminados', icon: faTrash }
];

export const ArticulosManufacturadosView: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, loginWithRedirect } = useAuth0();

  // Estados principales
  const [articulos, setArticulos] = useState<ArticuloManufacturado[]>([]);
  const [loadingState, setLoadingState] = useState<LoadingState>({
    loading: true,
    error: null,
    success: false
  });

  // Estados de paginación y filtros
  const [pagination, setPagination] = useState<PaginationOptions>({
    page: 0,
    size: 10
  });
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  // Estados de filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'active' | 'deleted'>('active');

  // Estado de operaciones
  const [operationLoading, setOperationLoading] = useState<string | null>(null);

  // Verificar autenticación
  useEffect(() => {
    if (!isAuthenticated || !user?.sub) {
      loginWithRedirect({ appState: { returnTo: '/articulos' } });
      return;
    }
  }, [isAuthenticated, user, loginWithRedirect]);

  // Cargar artículos
  const fetchArticulos = useCallback(async () => {
    if (!isAuthenticated) return;

    setLoadingState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const params = {
        page: pagination.page,
        limit: pagination.size,
        ...(searchTerm && { nombre: searchTerm })
      };

      const response = activeTab === 'active' 
        ? await ArticulosManufacturadosService.list(params)
        : await ArticulosManufacturadosService.getDeleted(params);      const data: ArticulosResponse = response.data;

      setArticulos(data.content || []);
      setTotalElements(data.totalElements || 0);
      setTotalPages(data.totalPages || 0);

      setLoadingState({
        loading: false,
        error: null,
        success: true
      });

    } catch (error: any) {
      console.error('Error al cargar artículos:', error);
      setLoadingState({
        loading: false,
        error: error.response?.data?.message || 'Error al cargar los productos',
        success: false
      });
      notify('Error al cargar los productos', 'error');
    }
  }, [isAuthenticated, pagination.page, pagination.size, searchTerm, activeTab]);

  // Efecto para cargar datos
  useEffect(() => {
    fetchArticulos();
  }, [fetchArticulos]);

  // Manejar búsqueda
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 0 }));
    fetchArticulos();
  };

  // Limpiar búsqueda
  const clearSearch = () => {
    setSearchTerm('');
    setPagination(prev => ({ ...prev, page: 0 }));
  };

  // Cambiar página
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  // Eliminar artículo (soft delete)
  const handleDelete = async (id: string, denominacion: string) => {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar "${denominacion}"?`)) {
      return;
    }

    setOperationLoading(id);
    try {
      await ArticulosManufacturadosService.softDelete(id);
      notify('Producto eliminado correctamente', 'success');
      fetchArticulos();
    } catch (error: any) {
      console.error('Error al eliminar producto:', error);
      notify(error.response?.data?.message || 'Error al eliminar el producto', 'error');
    } finally {
      setOperationLoading(null);
    }
  };

  // Restaurar artículo
  const handleRestore = async (id: string, denominacion: string) => {
    if (!window.confirm(`¿Estás seguro de que deseas restaurar "${denominacion}"?`)) {
      return;
    }

    setOperationLoading(id);
    try {
      await ArticulosManufacturadosService.restore(id);
      notify('Producto restaurado correctamente', 'success');
      fetchArticulos();
    } catch (error: any) {
      console.error('Error al restaurar producto:', error);
      notify(error.response?.data?.message || 'Error al restaurar el producto', 'error');
    } finally {
      setOperationLoading(null);
    }
  };

  // Eliminar definitivamente
  const handleHardDelete = async (id: string, denominacion: string) => {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar DEFINITIVAMENTE "${denominacion}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    setOperationLoading(id);
    try {
      await ArticulosManufacturadosService.hardDelete(id);
      notify('Producto eliminado definitivamente', 'success');
      fetchArticulos();
    } catch (error: any) {
      console.error('Error al eliminar definitivamente el producto:', error);
      notify(error.response?.data?.message || 'Error al eliminar definitivamente el producto', 'error');
    } finally {
      setOperationLoading(null);
    }
  };

  // Formatear precio
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2
    }).format(price);
  };

  // Renderizar imagen del producto
  const renderProductImage = (articulo: ArticuloManufacturado) => {
    if (!articulo.urlImagen) {
      return (
        <div className="w-16 h-16 bg-dark-surface rounded-lg flex items-center justify-center border border-border-dark-subtle">
          <FontAwesomeIcon icon={faImage} className="text-text-dark-tertiary text-xl" />
        </div>
      );
    }

    return (
      <img
        src={articulo.urlImagen}
        alt={articulo.denominacion || 'Producto'}
        className="w-16 h-16 rounded-lg object-cover border border-border-dark-subtle"
        onError={(e) => {
          const target = e.target as HTMLImageElement;
          target.style.display = 'none';
          target.parentNode?.appendChild(
            Object.assign(document.createElement('div'), {
              className: 'w-16 h-16 bg-dark-surface rounded-lg flex items-center justify-center border border-border-dark-subtle',
              innerHTML: `<i class="fas fa-image text-text-dark-tertiary text-xl"></i>`
            })
          );
        }}
      />
    );
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-dark-primary flex items-center justify-center">
        <Loader texto="Verificando autenticación..." />
      </div>
    );
  }

  if (loadingState.loading) {
    return (
      <div className="min-h-screen bg-dark-primary flex items-center justify-center">
        <Loader texto="Cargando productos..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-primary p-6">
      <ToastAlert />
      
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark p-6 mb-6">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div>
              <h1 className="text-3xl font-display text-accent-cyan mb-2">
                Gestión de Productos Manufacturados
              </h1>
              <p className="text-text-dark-secondary">
                Administra todos los productos manufacturados de tu local
              </p>
            </div>
            
            <div className="flex gap-3">
              <Button
                type="button"
                callback={() => navigate('/employee/Ranking/Productos')}
                content={
                  <>
                    <FontAwesomeIcon icon={faChartBar} className="mr-2" />
                    Ranking
                  </>
                }
                className="bg-accent-magenta hover:bg-accent-magenta-hover text-white font-semibold py-2 px-4 rounded-lg transition-all"
              />
              <Button
                type="button"
                callback={() => navigate('/articulos/nuevo')}
                content={
                  <>
                    <FontAwesomeIcon icon={faPlus} className="mr-2" />
                    Nuevo Producto
                  </>
                }
                className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2 px-4 rounded-lg transition-all"
              />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark mb-6">
          <div className="flex border-b border-border-dark-subtle">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  setPagination(prev => ({ ...prev, page: 0 }));
                }}
                className={`flex items-center px-6 py-4 font-medium transition-all ${
                  activeTab === tab.key
                    ? 'text-accent-cyan border-b-2 border-accent-cyan bg-dark-primary/50'
                    : 'text-text-dark-secondary hover:text-text-dark-primary'
                }`}
              >
                <FontAwesomeIcon icon={tab.icon} className="mr-2" />
                {tab.label}
                {tab.key === 'active' && totalElements > 0 && (
                  <span className="ml-2 bg-accent-cyan text-dark-primary text-xs px-2 py-1 rounded-full">
                    {totalElements}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Filtros y búsqueda */}
          <div className="p-6">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <FontAwesomeIcon
                    icon={faSearch}
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-dark-tertiary"
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por nombre..."
                    className="w-full pl-10 pr-10 py-2 bg-dark-primary border border-border-dark-subtle rounded-lg text-text-dark-primary placeholder-text-dark-tertiary focus:outline-none focus:border-accent-cyan transition-colors"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-text-dark-tertiary hover:text-text-dark-primary"
                    >
                      <FontAwesomeIcon icon={faTimes} />
                    </button>
                  )}
                </div>
              </div>
              
              <Button
                type="submit"
                content="Buscar"
                className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2 px-6 rounded-lg transition-all"
              />
            </form>
          </div>
        </div>

        {/* Lista de productos */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark">
          {loadingState.error ? (
            <div className="p-8 text-center">
              <FontAwesomeIcon icon={faExclamationTriangle} className="text-red-500 text-4xl mb-4" />
              <h3 className="text-xl font-semibold text-text-dark-primary mb-2">Error al cargar productos</h3>
              <p className="text-text-dark-secondary mb-4">{loadingState.error}</p>
              <Button
                type="button"
                callback={fetchArticulos}
                content="Reintentar"
                className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2 px-4 rounded-lg transition-all"
              />
            </div>
          ) : articulos.length === 0 ? (
            <div className="p-8 text-center">
              <FontAwesomeIcon icon={faTag} className="text-text-dark-tertiary text-4xl mb-4" />
              <h3 className="text-xl font-semibold text-text-dark-primary mb-2">
                {activeTab === 'active' ? 'No hay productos activos' : 'No hay productos eliminados'}
              </h3>
              <p className="text-text-dark-secondary mb-4">
                {activeTab === 'active' 
                  ? 'Comienza creando tu primer producto manufacturado'
                  : 'No tienes productos eliminados en este momento'
                }
              </p>
              {activeTab === 'active' && (
                <Button
                  type="button"
                  callback={() => navigate('/articulos/nuevo')}
                  content={
                    <>
                      <FontAwesomeIcon icon={faPlus} className="mr-2" />
                      Crear Primer Producto
                    </>
                  }
                  className="bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2 px-4 rounded-lg transition-all"
                />
              )}
            </div>
          ) : (
            <>
              {/* Tabla de productos */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-dark-primary border-b border-border-dark-subtle">
                    <tr>
                      <th className="text-left p-4 text-text-dark-secondary font-medium">Imagen</th>
                      <th className="text-left p-4 text-text-dark-secondary font-medium">Producto</th>
                      <th className="text-left p-4 text-text-dark-secondary font-medium">Precio</th>
                      <th className="text-left p-4 text-text-dark-secondary font-medium">Tiempo</th>
                      <th className="text-left p-4 text-text-dark-secondary font-medium">Categoría</th>
                      <th className="text-center p-4 text-text-dark-secondary font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {articulos.map((articulo) => (
                      <tr
                        key={articulo.id}
                        className="border-b border-border-dark-subtle hover:bg-dark-primary/50 transition-colors"
                      >
                        <td className="p-4">
                          {renderProductImage(articulo)}
                        </td>
                        <td className="p-4">
                          <div>
                            <h3 className="font-semibold text-text-dark-primary">
                              {articulo.denominacion}
                            </h3>
                            <p className="text-sm text-text-dark-secondary line-clamp-2">
                              {articulo.descripcion || 'Sin descripción'}
                            </p>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="font-semibold text-accent-cyan">
                            {formatPrice(articulo.precioVenta || 0)}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center text-text-dark-secondary">
                            <FontAwesomeIcon icon={faClock} className="mr-1" />
                            {articulo.tiempoEstimadoCocina || 0} min
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="text-text-dark-secondary">
                            {articulo.categoria?.denominacion || articulo.categoriaNombre || 'Sin categoría'}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex justify-center gap-2">
                            {/* Botón Ver */}
                            <button
                              onClick={() => navigate(`/articulos/${articulo.id}`)}
                              className="p-2 text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary rounded-lg transition-all"
                              title="Ver detalles"
                            >
                              <FontAwesomeIcon icon={faEye} />
                            </button>

                            {activeTab === 'active' ? (
                              <>
                                {/* Botón Editar */}
                                <button
                                  onClick={() => navigate(`/articulos/${articulo.id}/editar`)}
                                  className="p-2 text-accent-magenta hover:bg-accent-magenta hover:text-white rounded-lg transition-all"
                                  title="Editar"
                                >
                                  <FontAwesomeIcon icon={faEdit} />
                                </button>

                                {/* Botón Eliminar */}                                <button
                                  onClick={() => handleDelete(String(articulo.id!), articulo.denominacion!)}
                                  disabled={operationLoading === articulo.id}
                                  className="p-2 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-all disabled:opacity-50"
                                  title="Eliminar"
                                >
                                  <FontAwesomeIcon 
                                    icon={operationLoading === articulo.id ? faClock : faTrash} 
                                    className={operationLoading === articulo.id ? 'animate-spin' : ''}
                                  />
                                </button>
                              </>
                            ) : (
                              <>
                                {/* Botón Restaurar */}                                <button
                                  onClick={() => handleRestore(String(articulo.id!), articulo.denominacion!)}
                                  disabled={operationLoading === articulo.id}
                                  className="p-2 text-green-500 hover:bg-green-500 hover:text-white rounded-lg transition-all disabled:opacity-50"
                                  title="Restaurar"
                                >
                                  <FontAwesomeIcon 
                                    icon={operationLoading === articulo.id ? faClock : faUndo} 
                                    className={operationLoading === articulo.id ? 'animate-spin' : ''}
                                  />
                                </button>

                                {/* Botón Eliminar Definitivamente */}                                <button
                                  onClick={() => handleHardDelete(String(articulo.id!), articulo.denominacion!)}
                                  disabled={operationLoading === articulo.id}
                                  className="p-2 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-all disabled:opacity-50"
                                  title="Eliminar definitivamente"
                                >
                                  <FontAwesomeIcon 
                                    icon={operationLoading === articulo.id ? faClock : faTrash} 
                                    className={operationLoading === articulo.id ? 'animate-spin' : ''}
                                  />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="p-6 border-t border-border-dark-subtle">
                  <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="text-text-dark-secondary">
                      Mostrando {pagination.page * pagination.size + 1} - {Math.min((pagination.page + 1) * pagination.size, totalElements)} de {totalElements} productos
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        callback={() => handlePageChange(pagination.page - 1)}
                        content="Anterior"
                        disabled={pagination.page === 0}
                        className="bg-dark-primary hover:bg-dark-hover text-text-dark-primary font-semibold py-2 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      
                      {/* Números de página */}
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        const pageNumber = pagination.page - 2 + i < 0 
                          ? i 
                          : pagination.page - 2 + i >= totalPages 
                            ? totalPages - 5 + i 
                            : pagination.page - 2 + i;
                        
                        if (pageNumber < 0 || pageNumber >= totalPages) return null;
                        
                        return (
                          <Button
                            key={pageNumber}
                            type="button"
                            callback={() => handlePageChange(pageNumber)}
                            content={(pageNumber + 1).toString()}
                            className={`font-semibold py-2 px-4 rounded-lg transition-all ${
                              pagination.page === pageNumber
                                ? 'bg-accent-cyan text-dark-primary'
                                : 'bg-dark-primary hover:bg-dark-hover text-text-dark-primary'
                            }`}
                          />
                        );
                      })}
                      
                      <Button
                        type="button"
                        callback={() => handlePageChange(pagination.page + 1)}
                        content="Siguiente"
                        disabled={pagination.page >= totalPages - 1}
                        className="bg-dark-primary hover:bg-dark-hover text-text-dark-primary font-semibold py-2 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArticulosManufacturadosView;
