import { Link, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getOne } from '../../../API/Requests/BaseRequests';
import { base_product } from '../../../Interfaces/ABM/InterfaceDelivery';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';
import { DetalleProducto } from '../../../Interfaces/ABM/DetalleProducto';
import { getDetalles } from '../../../API/Requests/ProductoRequests/DetalleProductoRequests';
import { ArticulosManufacturadosService } from '../../../API/Requests/ProductoRequests/ArticulosManufacturadosService';
import { articuloManufacturadoService } from '../../../API/Services/ArticuloManufacturadoService';
import { AxiosError } from 'axios';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { Button } from '../../Botones/Button';
import { MoonLoader } from 'react-spinners';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faBurger, faListAlt, faClock } from '@fortawesome/free-solid-svg-icons';

export const ProductoDetail = () => {
  const { id } = useParams();
  const [producto, setProducto] = useState<ArticuloManufacturado>(base_product);
  const [detalles, setDetalles] = useState<DetalleProducto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const getProductoData = async () => {
    if (!id) {
      notify("ID de producto no encontrado", "error");
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      // Intentar usar el nuevo endpoint que devuelve producto + detalles completos
      try {
        const productoCompletoData = await articuloManufacturadoService.getArticuloWithDetails(id);
        
        console.log('Datos completos del producto recibidos:', productoCompletoData);
        
        // Extraer los datos del producto
        const productoData = {
          id: productoCompletoData.id,
          denominacion: productoCompletoData.denominacion,
          descripcion: productoCompletoData.descripcion,
          tiempoEstimadoCocina: productoCompletoData.tiempoEstimadoCocina,
          precioVenta: productoCompletoData.precioVenta,
          costo: productoCompletoData.costo,
          urlImagen: productoCompletoData.urlImagen,
          categoriaId: productoCompletoData.categoriaId,
          categoria: productoCompletoData.categoria,
          fechaAlta: productoCompletoData.fechaAlta,
          fechaModificacion: productoCompletoData.fechaModificacion,
          fechaBaja: undefined // El DTO no tiene este campo por defecto
        };
        
        setProducto(productoData);
        
        // Procesar los detalles que vienen del nuevo endpoint
        let detalleData: DetalleProducto[] = [];
        if (productoCompletoData.detalles && productoCompletoData.detalles.length > 0) {
          console.log('Procesando detalles del producto:', productoCompletoData.detalles);
          
          // Convertir la estructura del backend a la estructura que espera el frontend
          detalleData = productoCompletoData.detalles.map((detalle: any) => ({
            id: detalle.id,
            cantidad: parseFloat(detalle.cantidad) || 0,
            idArticuloInsumo: detalle.articuloInsumo?.id,
            idArticuloManufacturado: productoCompletoData.id,
            denominacion: detalle.articuloInsumo?.denominacion,
            articuloInsumo: {
              id: detalle.articuloInsumo?.id,
              denominacion: detalle.articuloInsumo?.denominacion,
              precioCompra: parseFloat(detalle.articuloInsumo?.precioCompra) || 0,
              unidadMedida: detalle.articuloInsumo?.unidadMedida,
              // Agregar campos faltantes para evitar errores de tipo
              urlImagen: detalle.articuloInsumo?.urlImagen || '',
              stockActual: detalle.articuloInsumo?.stockActual || 0,
              stockMinimo: detalle.articuloInsumo?.stockMinimo || 0
            },
            unidadMedida: detalle.articuloInsumo?.unidadMedida
          })) as DetalleProducto[];
          
          console.log('Detalles procesados para el frontend:', detalleData);
        }
        
        setDetalles(detalleData);
        
      } catch (newEndpointError) {
        console.log('Endpoint /details no disponible, usando método tradicional...');
        
        // Fallback al método anterior
        const productoData = await getOne({
          id: id,
          endpoint: 'articulos-manufacturados',
        });
        setProducto(productoData);
        
        if (productoData && productoData.id) {
          try {
            const detallesData = await getDetalles({ id: String(productoData.id) });
            setDetalles(detallesData);
          } catch (err) {
            console.error("Error al obtener detalles:", err);
            setDetalles([]); 
          }
        }
      }
    } catch (err) {
      const error = err as AxiosError;
      if (error.response?.status === 404) {
        notify("El producto solicitado no existe", "error");
      } else {
        notify(`Error al cargar datos del producto: ${error.message}`, "error");
      }
      setProducto(base_product); 
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getProductoData();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[calc(100vh-200px)] bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="mt-4 text-text-dark-primary text-lg">Cargando detalles del producto...</p>
      </div>
    );
  }

  if (!producto || !producto.id) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[calc(100vh-200px)] bg-dark-primary p-8 text-center">
        <FontAwesomeIcon icon={faBurger} className="text-6xl text-accent-magenta mb-6" />
        <h2 className="text-2xl font-display text-text-dark-primary mb-3">Producto no Encontrado</h2>
        <p className="text-text-dark-secondary mb-6">No pudimos encontrar los detalles para el producto solicitado.</p>
        <Link to={`/employee/ABM/Productos`}>
          <Button 
            content={<span><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver a Productos</span>} 
            type="button" 
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md transition-colors"
          />
        </Link>
      </div>
    );
  }
  
  const productoConDates = producto as any;
  
  const infoItems = [
    { label: 'ID', value: producto.id },
    { label: 'Descripción', value: producto.descripcion || 'Sin descripción' },
    { label: 'Precio de Venta', value: `$${producto.precioVenta ? parseFloat(String(producto.precioVenta)).toFixed(2) : 'N/A'}`, className: 'text-accent-magenta font-bold' },
    { label: 'Tiempo Estimado Cocina', value: producto.tiempoEstimadoCocina ? `${producto.tiempoEstimadoCocina} min` : 'N/A',
      icon: faClock
    },
    { label: 'Categoría', value: producto.categoria?.denominacion || (producto as any).categoriaNombre || 'N/A' },
    { label: 'Fecha de Alta', value: productoConDates.createdAt ? new Date(productoConDates.createdAt).toLocaleDateString() : 'N/A' },
    { label: 'Estado', value: productoConDates.fechaBaja ? new Date(productoConDates.fechaBaja).toLocaleDateString() : 'Activo',
      className: productoConDates.fechaBaja ? 'text-accent-magenta' : 'text-green-400'
    }
  ];

  return (
    <div className="bg-dark-primary min-h-screen p-4 md:p-8 lg:p-12 font-body">
      <div className="max-w-4xl mx-auto bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
        <div className="flex flex-col sm:flex-row items-start justify-between mb-6 pb-6 border-b border-border-dark-subtle">
          <div>
            <h3 className="text-sm font-semibold tracking-wider text-accent-cyan uppercase mb-1">Detalle de Producto</h3>
            <h1 className="text-3xl lg:text-4xl font-display font-bold text-text-dark-primary break-words">
              {producto.denominacion}
            </h1>
          </div>
          <Link to={`/employee/ABM/Productos`} className="mt-4 sm:mt-0 self-start sm:self-center">
            <Button 
              content={<span><FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Volver</span>} 
              type="button" 
              className="bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 hover:text-accent-cyan px-4 py-2 rounded-lg shadow-sm transition-colors text-sm whitespace-nowrap"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-6 mb-8">
          <div>
            <img
              src={producto.urlImagen || "/burga.jpg"}
              alt={producto.denominacion?.toString() || 'Imagen del Producto'}
              className="w-full max-h-[450px] object-contain rounded-lg border border-border-dark-subtle bg-dark-primary p-2 shadow-md"
              onError={(e) => (e.currentTarget.src = '/burga.jpg')} 
            />
          </div>
          <div className="flex flex-col gap-y-1">
            {infoItems.map(item => (
              <div key={item.label} className="py-2.5 border-b border-border-dark-subtle last:border-b-0">
                <p className="text-xs font-medium text-text-dark-secondary uppercase tracking-wider flex items-center">
                  {item.icon && <FontAwesomeIcon icon={item.icon} className="mr-2 text-accent-cyan/80" />} 
                  {item.label}
                </p>
                <p className={`text-lg text-text-dark-primary ${item.className || ''}`}>{String(item.value)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-border-dark-subtle pt-8">
          <h2 className="text-xl font-display font-semibold text-text-dark-primary mb-4 flex items-center">
            <FontAwesomeIcon icon={faListAlt} className="mr-3 text-accent-magenta" />
            Ingredientes CyberChic
          </h2>
          {detalles && detalles.length > 0 ? (
            <ul className="space-y-3">
              {detalles.map((detalle, index) => (
                <li key={detalle.idArticuloInsumo || `detalle-${index}`} className="flex justify-between items-center p-3 bg-dark-primary rounded-md border border-border-dark-subtle hover:shadow-lg transition-shadow">
                  <span className="text-text-dark-primary">{detalle.articuloInsumo?.denominacion || detalle.denominacion}</span>
                  <span className="text-sm text-accent-cyan font-medium">
                    {detalle.cantidad} {detalle.articuloInsumo?.unidadMedida?.abreviatura || detalle.unidadMedida?.abreviatura || ''}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center text-text-dark-secondary py-4">No hay ingredientes registrados para este producto.</p>
          )}
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
