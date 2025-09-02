import { Link, useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faArrowLeft, 
  faBurger, 
  faListAlt, 
  faClock, 
  faDollarSign,
  faBuilding,
  faPenToSquare,
  faImage,
  faTag
} from '@fortawesome/free-solid-svg-icons';
import { useSucursal } from '../../../context/SucursalProvider';
import { articuloManufacturadoService } from '../../../API/Services/ArticuloManufacturadoService';
import { ArticuloManufacturadoDto } from '../../../API/Types/articulo.types';
import { apiService } from '../../../API/Services/ApiService';

export const ProductoDetailMigrado = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { sucursalActiva } = useSucursal();
  const [producto, setProducto] = useState<ArticuloManufacturadoDto | null>(null);
  const [categoria, setCategoria] = useState<{ id: string; denominacion: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const getProductoData = async () => {
      if (!id) {
        notify("ID de producto no encontrado", "error");
        setIsLoading(false);
        return;
      }

      if (!sucursalActiva) {
        notify("Debe seleccionar una sucursal", "error");
        setIsLoading(false);
        return;
      }
      
      setIsLoading(true);
      try {
        console.log('🔍 ProductoDetail: Cargando producto con detalles:', id);
        
        // Cargar datos del producto CON DETALLES usando el nuevo método
        const productoData = await articuloManufacturadoService.getArticuloWithDetails(id);
        setProducto(productoData);
        
        console.log('✅ ProductoDetail: Producto cargado:', productoData.denominacion);
        console.log('🔍 ProductoDetail: Detalles de insumos:', productoData.detalles);

        // Cargar datos de la categoría si existe
        if (productoData.categoriaId) {
          try {
            const categoriasData = await apiService.get<{ id: string; denominacion: string }[]>('categorias');
            const categoriaEncontrada = categoriasData?.find(cat => cat.id === productoData.categoriaId);
            if (categoriaEncontrada) {
              setCategoria(categoriaEncontrada);
              console.log('✅ ProductoDetail: Categoría cargada:', categoriaEncontrada.denominacion);
            }
          } catch (catError) {
            console.warn('⚠️ ProductoDetail: No se pudo cargar la categoría:', catError);
          }
        }

      } catch (error: any) {
        console.error('❌ ProductoDetail: Error al cargar producto:', error);
        notify("Error al cargar el producto: " + error.message, "error");
        navigate('/employee/ABM/Productos');
      } finally {
        setIsLoading(false);
      }
    };

    getProductoData();
  }, [id, sucursalActiva, navigate]);

  if (isLoading) {
    return (
      <div className="bg-dark-primary min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <MoonLoader size={60} color="#00E0FF" />
          <p className="text-text-dark-primary text-lg mt-4">Cargando datos del producto...</p>
        </div>
      </div>
    );
  }

  if (!producto) {
    return (
      <div className="bg-dark-primary min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <FontAwesomeIcon icon={faBurger} className="text-accent-red text-5xl mb-4" />
          <h2 className="text-2xl font-display text-text-dark-primary mb-2">Producto no encontrado</h2>
          <p className="text-text-dark-secondary mb-6">No se pudo cargar la información del producto</p>
          <Button
            type="button"
            content="Volver a Productos"
            callback={() => navigate('/employee/ABM/Productos')}
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 min-h-screen px-4">
      <div className="max-w-4xl mx-auto">
        {/* Navegación */}
        <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <Button
            type="button"
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Productos</>}
            callback={() => navigate('/employee/ABM/Productos')}
            className="bg-dark-surface text-text-dark-secondary hover:bg-dark-surface/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm"
          />
          
          <Link to={`/employee/ABM/Productos/edit/${producto.id}`}>
            <Button
              type="button"
              content={<><FontAwesomeIcon icon={faPenToSquare} className="mr-2" />Editar Producto</>}
              className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all text-sm"
            />
          </Link>
        </div>

        {/* Información de la sucursal */}
        {sucursalActiva && (
          <div className="mb-6 bg-dark-surface px-4 py-2 rounded-lg border border-accent-cyan/30">
            <div className="flex items-center gap-2">
              <FontAwesomeIcon icon={faBuilding} className="text-accent-cyan" />
              <span className="text-sm text-text-dark-secondary">Sucursal:</span>
              <span className="text-sm font-semibold text-accent-cyan">{sucursalActiva.nombre}</span>
            </div>
          </div>
        )}

        {/* Contenido principal */}
        <div className="bg-dark-surface rounded-xl shadow-card-dark overflow-hidden">
          {/* Header con imagen y datos básicos */}
          <div className="lg:flex">
            {/* Imagen del producto */}
            <div className="lg:w-1/3">
              <div className="aspect-square lg:aspect-auto lg:h-full">
                <img
                  src={producto.urlImagen || "/burga.jpg"}
                  alt={producto.denominacion}
                  className="w-full h-full object-cover"
                  onError={(e) => (e.currentTarget.src = '/burga.jpg')}
                />
              </div>
            </div>

            {/* Información básica */}
            <div className="lg:w-2/3 p-6 lg:p-8">
              <div className="mb-6">
                <h1 className="text-3xl lg:text-4xl font-display font-bold text-text-dark-primary mb-2">
                  {producto.denominacion}
                </h1>
                
                {categoria && (
                  <div className="flex items-center gap-2 mb-4">
                    <FontAwesomeIcon icon={faTag} className="text-accent-cyan" />
                    <span className="text-sm text-text-dark-secondary">Categoría:</span>
                    <span className="text-sm font-medium text-accent-cyan bg-accent-cyan/10 px-2 py-1 rounded">
                      {categoria.denominacion}
                    </span>
                  </div>
                )}

                {producto.descripcion && (
                  <p className="text-text-dark-secondary text-lg leading-relaxed">
                    {producto.descripcion}
                  </p>
                )}
              </div>

              {/* Métricas principales */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="bg-dark-primary p-4 rounded-lg border border-border-dark-subtle">
                  <div className="flex items-center gap-3">
                    <FontAwesomeIcon icon={faDollarSign} className="text-accent-green text-xl" />
                    <div>
                      <p className="text-text-dark-secondary text-sm">Precio de Venta</p>
                      <p className="text-accent-green text-2xl font-bold">
                        ${typeof producto.precioVenta === 'number' 
                          ? producto.precioVenta.toFixed(2) 
                          : parseFloat(String(producto.precioVenta) || '0').toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-dark-primary p-4 rounded-lg border border-border-dark-subtle">
                  <div className="flex items-center gap-3">
                    <FontAwesomeIcon icon={faClock} className="text-accent-cyan text-xl" />
                    <div>
                      <p className="text-text-dark-secondary text-sm">Tiempo de Cocina</p>
                      <p className="text-accent-cyan text-2xl font-bold">
                        {producto.tiempoEstimadoCocina} min
                      </p>
                    </div>
                  </div>
                </div>

                {producto.costo && (
                  <div className="bg-dark-primary p-4 rounded-lg border border-border-dark-subtle">
                    <div className="flex items-center gap-3">
                      <FontAwesomeIcon icon={faDollarSign} className="text-accent-magenta text-xl" />
                      <div>
                        <p className="text-text-dark-secondary text-sm">Costo</p>
                        <p className="text-accent-magenta text-2xl font-bold">
                          ${typeof producto.costo === 'number' 
                            ? producto.costo.toFixed(2) 
                            : parseFloat(String(producto.costo) || '0').toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {producto.costo && producto.precioVenta && (
                  <div className="bg-dark-primary p-4 rounded-lg border border-border-dark-subtle">
                    <div className="flex items-center gap-3">
                      <FontAwesomeIcon icon={faListAlt} className="text-accent-orange text-xl" />
                      <div>
                        <p className="text-text-dark-secondary text-sm">Margen</p>
                        <p className="text-accent-orange text-2xl font-bold">
                          {(() => {
                            const precio = typeof producto.precioVenta === 'number' 
                              ? producto.precioVenta 
                              : parseFloat(String(producto.precioVenta) || '0');
                            const costo = typeof producto.costo === 'number' 
                              ? producto.costo 
                              : parseFloat(String(producto.costo) || '0');
                            const margen = precio > 0 ? ((precio - costo) / precio * 100) : 0;
                            return margen.toFixed(1);
                          })()}%
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sección de Ingredientes/Insumos */}
          {producto.detalles && producto.detalles.length > 0 && (
            <div className="border-t border-border-dark-subtle p-6 lg:p-8">
              <h3 className="text-lg font-semibold text-text-dark-primary mb-6 flex items-center gap-3">
                <FontAwesomeIcon icon={faListAlt} className="text-accent-cyan" />
                Ingredientes del Producto
              </h3>
              
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-border-dark-subtle">
                      <th className="text-left py-3 px-4 text-text-dark-secondary font-semibold">Ingrediente</th>
                      <th className="text-center py-3 px-4 text-text-dark-secondary font-semibold">Cantidad</th>
                      <th className="text-center py-3 px-4 text-text-dark-secondary font-semibold">Unidad</th>
                      <th className="text-right py-3 px-4 text-text-dark-secondary font-semibold">Precio Unit.</th>
                      <th className="text-right py-3 px-4 text-text-dark-secondary font-semibold">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-dark-subtle">
                    {producto.detalles.map((detalle, index) => {
                      const cantidad = parseFloat(String(detalle.cantidad || 0));
                      const precioUnitario = parseFloat(String(detalle.articuloInsumo?.precioCompra || 0));
                      const subtotal = cantidad * precioUnitario;
                      
                      return (
                        <tr key={detalle.id || index} className="hover:bg-dark-surface/30 transition-colors">
                          <td className="py-4 px-4">
                            <div className="flex flex-col">
                              <span className="text-text-dark-primary font-medium">
                                {detalle.articuloInsumo?.denominacion || 'Ingrediente desconocido'}
                              </span>
                              {detalle.articuloInsumo?.id && (
                                <span className="text-text-dark-secondary text-xs font-mono">
                                  ID: {detalle.articuloInsumo.id.slice(-8)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className="text-accent-cyan font-semibold">
                              {cantidad.toFixed(2)}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className="text-text-dark-primary">
                              {detalle.unidadMedida?.denominacion || 
                               detalle.articuloInsumo?.unidadMedida?.denominacion || 
                               'N/A'}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right">
                            <span className="text-text-dark-primary">
                              ${precioUnitario.toFixed(2)}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right">
                            <span className="text-accent-cyan font-semibold">
                              ${subtotal.toFixed(2)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-accent-cyan/30 bg-dark-surface/20">
                      <td colSpan={4} className="py-4 px-4 text-right font-semibold text-text-dark-primary">
                        Costo Total Estimado:
                      </td>
                      <td className="py-4 px-4 text-right">
                        <span className="text-accent-cyan font-bold text-lg">
                          ${producto.detalles.reduce((total, detalle) => {
                            const cantidad = parseFloat(String(detalle.cantidad || 0));
                            const precio = parseFloat(String(detalle.articuloInsumo?.precioCompra || 0));
                            return total + (cantidad * precio);
                          }, 0).toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              
              {producto.detalles.length === 0 && (
                <div className="text-center py-8">
                  <FontAwesomeIcon icon={faListAlt} className="text-text-dark-secondary text-4xl mb-4" />
                  <p className="text-text-dark-secondary">Este producto no tiene ingredientes configurados</p>
                </div>
              )}
            </div>
          )}

          {/* Información adicional */}
          <div className="border-t border-border-dark-subtle p-6 lg:p-8">
            <h3 className="text-lg font-semibold text-text-dark-primary mb-4">
              Información Adicional
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-text-dark-secondary">ID del Producto:</span>
                <span className="text-text-dark-primary font-mono ml-2">{producto.id}</span>
              </div>
              
              {producto.fechaAlta && (
                <div>
                  <span className="text-text-dark-secondary">Fecha de Creación:</span>
                  <span className="text-text-dark-primary ml-2">
                    {new Date(producto.fechaAlta).toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              )}

              {producto.fechaModificacion && (
                <div>
                  <span className="text-text-dark-secondary">Última Modificación:</span>
                  <span className="text-text-dark-primary ml-2">
                    {new Date(producto.fechaModificacion).toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              )}

              {producto.categoriaId && (
                <div>
                  <span className="text-text-dark-secondary">ID de Categoría:</span>
                  <span className="text-text-dark-primary font-mono ml-2">{producto.categoriaId}</span>
                </div>
              )}

              {producto.urlImagen && (
                <div className="md:col-span-2">
                  <span className="text-text-dark-secondary">URL de Imagen:</span>
                  <div className="mt-1">
                    <a 
                      href={producto.urlImagen} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-accent-cyan hover:text-accent-cyan-hover break-all text-xs"
                    >
                      {producto.urlImagen}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
