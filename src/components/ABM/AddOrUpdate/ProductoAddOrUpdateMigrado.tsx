import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useSucursal } from '../../../context/SucursalProvider';
import { Button } from '../../Botones/Button';
import { ClipLoader, MoonLoader } from 'react-spinners';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { AxiosError } from 'axios';
import { HardDeleteButton } from '../../Botones/HardDeleteButton';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';
import { articuloManufacturadoService } from '../../../API/Services/ArticuloManufacturadoService';
import { ArticuloManufacturadoDto, CreateArticuloManufacturadoDto } from '../../../API/Types/articulo.types';
import { apiService } from '../../../API/Services/ApiService';

interface ProductoFormData {
  denominacion: string;
  descripcion: string;
  tiempoEstimadoCocina: number | string;
  precioVenta: number | string;
  costo?: number | string;
  categoriaId: string;
  urlImagen?: string;
}

const initialFormData: ProductoFormData = {
  denominacion: '',
  descripcion: '',
  tiempoEstimadoCocina: '',
  precioVenta: '',
  costo: '',
  categoriaId: '',
  urlImagen: '',
};

export const ProductoAddOrUpdateMigrado = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0();
  const { sucursalActiva } = useSucursal();

  const [formData, setFormData] = useState<ProductoFormData>(initialFormData);
  const [imagen, setImagen] = useState<File | null>(null);
  const [categorias, setCategorias] = useState<{ id: string; denominacion: string }[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingPage, setIsLoadingPage] = useState(false);

  // Verificar que hay sucursal activa
  useEffect(() => {
    if (!sucursalActiva) {
      notify('Debe seleccionar una sucursal antes de gestionar productos', 'error');
      navigate('/employee/ABM/Productos');
    }
  }, [sucursalActiva, navigate]);

  // Cargar categorías
  useEffect(() => {
    const loadCategorias = async () => {
      if (!sucursalActiva) return;
      
      try {
        console.log('🏷️ ProductoAddOrUpdate: Cargando categorías...');
        const data = await apiService.get<{ id: string; denominacion: string }[]>('categorias');
        
        console.log('✅ ProductoAddOrUpdate: Categorías cargadas:', data?.length || 0);
        setCategorias(data || []);
      } catch (error: any) {
        console.error('❌ ProductoAddOrUpdate: Error al cargar categorías:', error);
        notify("Error al cargar categorías: " + error.message, "error");
        setCategorias([]);
      }
    };
    loadCategorias();
  }, [sucursalActiva]);

  // Cargar datos del producto para edición
  useEffect(() => {
    const loadProductoData = async () => {
      if (!id) return; // Modo creación

      setIsLoadingPage(true);
      try {
        console.log('🔍 ProductoAddOrUpdate: Cargando producto para edición:', id);
        const producto = await articuloManufacturadoService.getArticuloById(id);

        setFormData({
          denominacion: producto.denominacion || '',
          descripcion: producto.descripcion || '',
          tiempoEstimadoCocina: producto.tiempoEstimadoCocina || '',
          precioVenta: producto.precioVenta || '',
          costo: producto.costo || '',
          categoriaId: producto.categoriaId || '',
          urlImagen: producto.urlImagen || '',
        });

        console.log('✅ ProductoAddOrUpdate: Datos del producto cargados');
      } catch (error: any) {
        console.error('❌ ProductoAddOrUpdate: Error al cargar producto:', error);
        notify('Error al cargar datos del producto: ' + error.message, 'error');
        navigate('/employee/ABM/Productos');
      } finally {
        setIsLoadingPage(false);
      }
    };

    loadProductoData();
  }, [id, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImagen(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!sucursalActiva) {
      notify('Debe seleccionar una sucursal antes de continuar', 'error');
      setIsSubmitting(false);
      return;
    }

    try {
      // Validaciones básicas
      if (!formData.denominacion.trim()) {
        notify('La denominación es requerida', 'error');
        setIsSubmitting(false);
        return;
      }

      if (!formData.categoriaId) {
        notify('Debe seleccionar una categoría', 'error');
        setIsSubmitting(false);
        return;
      }

      const precioVentaNum = parseFloat(String(formData.precioVenta));
      const tiempoCocinaNúm = parseInt(String(formData.tiempoEstimadoCocina));

      if (isNaN(precioVentaNum) || precioVentaNum <= 0) {
        notify('El precio de venta debe ser un número mayor a 0', 'error');
        setIsSubmitting(false);
        return;
      }

      if (isNaN(tiempoCocinaNúm) || tiempoCocinaNúm < 0) {
        notify('El tiempo de cocina debe ser un número mayor o igual a 0', 'error');
        setIsSubmitting(false);
        return;
      }

      // Preparar datos para envío (sucursalId se maneja automáticamente por header X-Sucursal-Id)
      const productoData: CreateArticuloManufacturadoDto = {
        denominacion: formData.denominacion.trim(),
        descripcion: formData.descripcion.trim(),
        tiempoEstimadoCocina: tiempoCocinaNúm,
        precioVenta: precioVentaNum,
        costo: formData.costo ? parseFloat(String(formData.costo)) : undefined,
        categoriaId: formData.categoriaId,
        urlImagen: formData.urlImagen || undefined,
      };

      console.log('🚀 ProductoAddOrUpdate: Enviando datos:', productoData);

      let response: ArticuloManufacturadoDto;

      if (id) {
        // Actualizar producto existente
        response = await articuloManufacturadoService.updateArticulo(id, productoData);
        notify('Producto actualizado correctamente', 'success');
      } else {
        // Crear nuevo producto
        response = await articuloManufacturadoService.createArticulo(productoData);
        notify('Producto creado correctamente', 'success');
      }

      console.log('✅ ProductoAddOrUpdate: Operación exitosa:', response.id);

      // Redirigir después de un delay
      setTimeout(() => {
        navigate('/employee/ABM/Productos');
      }, DELAYED_REDIRECT_COMMON_TIME);

    } catch (error: any) {
      console.error('❌ ProductoAddOrUpdate: Error en submit:', error);
      const axiosError = error as AxiosError;
      const errorMsg = (axiosError.response?.data as { message?: string })?.message || axiosError.message || 'Error al procesar el producto';
      notify(errorMsg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingPage && id) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg">Cargando datos del producto...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="mx-auto max-w-screen-lg px-4 md:px-8">
        <div className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            content="Volver a Productos"
            callback={() => navigate('/employee/ABM/Productos')}
            className="bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2 rounded-lg"
          />
        </div>

        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          <div className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="mb-4 sm:mb-0">
              <h2 className="text-center sm:text-left text-2xl lg:text-3xl font-display font-bold text-text-dark-primary">
                {id ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <p className="text-center sm:text-left text-md text-accent-cyan font-medium">
                Gestión de Artículos Manufacturados
              </p>
            </div>
            {id && (
              <HardDeleteButton 
                id={id} 
                endpoint={'articulos-manufacturados'}
                onDeleteSuccess={() => navigate('/employee/ABM/Productos')}
              />
            )}
          </div>

          <form
            encType="multipart/form-data"
            className="grid grid-cols-1 sm:grid-cols-6 gap-x-6 gap-y-5 items-center text-text-dark-secondary"
            onSubmit={handleSubmit}
          >
            {/* Denominación */}
            <label htmlFor="denominacion" className="sm:col-span-2 sm:text-right text-sm font-medium">
              Denominación
            </label>
            <input
              name="denominacion"
              id="denominacion"
              type="text"
              placeholder="Ej: Hamburguesa Clásica"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleInputChange}
              value={formData.denominacion}
              required
            />

            {/* Descripción */}
            <label htmlFor="descripcion" className="sm:col-span-2 sm:text-right text-sm font-medium">
              Descripción
            </label>
            <textarea
              name="descripcion"
              id="descripcion"
              rows={3}
              placeholder="Ej: Hamburguesa con carne, queso y lechuga"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all resize-vertical"
              onChange={handleInputChange}
              value={formData.descripcion}
              required
            />

            {/* Precio de Venta */}
            <label htmlFor="precioVenta" className="sm:col-span-2 sm:text-right text-sm font-medium">
              Precio de Venta
            </label>
            <input
              name="precioVenta"
              id="precioVenta"
              type="number"
              placeholder="Ej: 2500.00"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleInputChange}
              value={formData.precioVenta}
              required
              step="0.01"
              min="0"
            />

            {/* Tiempo Estimado de Cocina */}
            <label htmlFor="tiempoEstimadoCocina" className="sm:col-span-2 sm:text-right text-sm font-medium">
              Tiempo de Cocina (min)
            </label>
            <input
              name="tiempoEstimadoCocina"
              id="tiempoEstimadoCocina"
              type="number"
              placeholder="Ej: 15"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleInputChange}
              value={formData.tiempoEstimadoCocina}
              required
              min="0"
            />

            {/* Costo (opcional) */}
            <label htmlFor="costo" className="sm:col-span-2 sm:text-right text-sm font-medium">
              Costo (opcional)
            </label>
            <input
              name="costo"
              id="costo"
              type="number"
              placeholder="Ej: 1500.00"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleInputChange}
              value={formData.costo}
              step="0.01"
              min="0"
            />

            {/* Categoría */}
            <label htmlFor="categoriaId" className="sm:col-span-2 sm:text-right text-sm font-medium">
              Categoría
            </label>
            <select
              name="categoriaId"
              id="categoriaId"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleInputChange}
              value={formData.categoriaId}
              required
            >
              <option value="">Seleccionar categoría</option>
              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.denominacion}
                </option>
              ))}
            </select>

            {/* URL de Imagen */}
            <label htmlFor="urlImagen" className="sm:col-span-2 sm:text-right text-sm font-medium">
              URL de Imagen (opcional)
            </label>
            <input
              name="urlImagen"
              id="urlImagen"
              type="url"
              placeholder="https://ejemplo.com/imagen.jpg"
              className="sm:col-span-4 w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all"
              onChange={handleInputChange}
              value={formData.urlImagen}
            />

            {/* Vista previa de imagen */}
            {formData.urlImagen && (
              <>
                <span className="sm:col-span-2 sm:text-right text-sm font-medium">Vista previa</span>
                <div className="sm:col-span-4">
                  <img
                    src={formData.urlImagen}
                    alt="Vista previa"
                    className="w-32 h-32 object-cover rounded-lg border border-border-dark-subtle"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              </>
            )}

            {/* Botones de Acción */}
            <div className="sm:col-span-6 flex flex-col sm:flex-row justify-end items-center gap-3 pt-4 border-t border-border-dark-subtle/50 mt-4">
              <Button
                type="button"
                content="Cancelar"
                callback={() => navigate('/employee/ABM/Productos')}
                className="w-full sm:w-auto bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 px-6 py-2.5 rounded-lg shadow-sm hover:shadow-md transition-all text-sm font-medium"
              />
              <Button
                type="submit"
                content={
                  isSubmitting ? (
                    <ClipLoader size={20} color="#121212" />
                  ) : (
                    id ? 'Actualizar Producto' : 'Crear Producto'
                  )
                }
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all text-sm font-semibold flex items-center justify-center"
              />
            </div>
          </form>
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
