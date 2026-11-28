import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect, useMemo, useRef } from 'react';
import { base_ingredient, base_product } from '../../../Interfaces/ABM/InterfaceDelivery';
import { ArticuloInsumo } from '../../../Interfaces/ABM/ArticuloInsumo';
import { ArticuloManufacturado } from '../../../Interfaces/ABM/ArticuloManufacturado';
import { IngredienteModal } from './Modal/IngredienteModal';
import TablaIngredientes from './Tables/TablaIngredientes';
import { DetalleProducto } from '../../../Interfaces/ABM/DetalleProducto';
// updateProducto removido - ahora usamos ArticulosManufacturadosService.updateCompleto
import { getDetalles } from '../../../API/Requests/ProductoRequests/DetalleProductoRequests';
import { ArticulosManufacturadosService } from '../../../API/Requests/ProductoRequests/ArticulosManufacturadosService';
import { articuloManufacturadoService } from '../../../API/Services/ArticuloManufacturadoService';
import { handleChange, handleImageChange } from '../../../Utils/FormUtils';
import { Button } from '../../Botones/Button';
import { ClipLoader } from 'react-spinners';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import axios, { AxiosError } from 'axios';

import { getOne, getAll } from '../../../API/Requests/BaseRequests';
import { Loader } from '../../Loader/Loader';
import { calcularCostoEstimado } from '../../../Utils/CalculosUtils';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';
import { useAuth0 } from '@auth0/auth0-react';
import { useSucursal } from '../../../context/SucursalProvider';
import { ABMFormHeader } from '../Common/ABMFormHeader';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faImage, faTrash, faTags } from '@fortawesome/free-solid-svg-icons';

export const ProductoAddOrUpdate = () => {
  const { id } = useParams();
  const [imagen, setImagen] = useState<File | null>(null);
  const [detalle, setDetalle] = useState<DetalleProducto[]>([]);
  const [cantidad, setCantidad] = useState(0);
  const [producto, setProducto] = useState<ArticuloManufacturado>(base_product);
  const [ingrediente, setIngrediente] = useState<ArticuloInsumo>(base_ingredient);
  const [loading, setLoading] = useState(false);
  const [categorias, setCategorias] = useState<{ id: string; denominacion: string }[]>([]);
  // Estado para búsqueda de categorías
  const [categoriaSearch, setCategoriaSearch] = useState('');
  const [showCategoriaList, setShowCategoriaList] = useState(false);
  const categoriaInputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();
  const { getAccessTokenSilently } = useAuth0();
  const { sucursalActiva, getSucursalHeader } = useSucursal();

  const formRef = useRef<HTMLFormElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);

  const serializeState = () => JSON.stringify({ producto, detalle, hasImage: !!imagen });

  useEffect(() => {
    const loadCategorias = async () => {
      try {
        const token = await getAccessTokenSilently();
        const data = await getAll({ endpoint: 'categorias', token });
        // data puede ser un array o un objeto con data: []
        let categoriasArray = [];
        if (Array.isArray(data)) {
          categoriasArray = data;
        } else if (data && typeof data === 'object' && Array.isArray(data.data)) {
          categoriasArray = data.data;
        }
        setCategorias(categoriasArray);
        console.log('Categorías cargadas:', categoriasArray);
      } catch (error: any) {
        console.error('Error al cargar categorías:', error);
        notify('Error al cargar categorías', 'error');
        setCategorias([]);
      }
    };
    loadCategorias();
  }, [getAccessTokenSilently]);

  // Derivar nombre de categoría seleccionada si estamos editando o cambió lista
  const selectedCategoria = useMemo(() => categorias.find(c => c.id === producto.categoriaId) || null, [categorias, producto.categoriaId]);

  // Filtrado de categorías basado en texto buscado
  const filteredCategorias = useMemo(() => {
    if (!categoriaSearch.trim()) return categorias;
    const term = categoriaSearch.trim().toLowerCase();
    return categorias.filter(c => (c.denominacion || '').toLowerCase().includes(term));
  }, [categorias, categoriaSearch]);

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!categoriaInputRef.current) return;
      if (e.target instanceof Node && categoriaInputRef.current.parentElement && !categoriaInputRef.current.parentElement.contains(e.target)) {
        setShowCategoriaList(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const highlight = (text: string) => {
    if (!categoriaSearch.trim()) return text;
    const term = categoriaSearch.trim().toLowerCase();
    const idx = text.toLowerCase().indexOf(term);
    if (idx === -1) return text;
    const before = text.slice(0, idx);
    const match = text.slice(idx, idx + term.length);
    const after = text.slice(idx + term.length);
    return (<span>{before}<span className="text-accent-cyan font-semibold">{match}</span>{after}</span>);
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    try {
      console.log('=== INICIANDO ENVÍO DE FORMULARIO ===');
      console.log('Datos del producto:', producto);
      console.log('Detalles (ingredientes):', detalle);
      console.log('Cantidad de ingredientes:', detalle.length);
      console.log('Hay imagen nueva:', !!imagen);
      console.log('ID del producto (modo edición):', id);

      // Validar que tengamos datos básicos
      if (!producto.denominacion?.trim()) {
        notify('La denominación del producto es requerida', 'error');
        setLoading(false);
        return;
      }
      if (
        !producto.precioVenta ||
        isNaN(Number(producto.precioVenta)) ||
        Number(producto.precioVenta) <= 0
      ) {
        notify('El precio de venta debe ser un número mayor a 0', 'error');
        setLoading(false);
        return;
      }
      if (!producto.categoriaId?.trim()) {
        notify('Debe seleccionar una categoría para el producto', 'error');
        setLoading(false);
        return;
      }
      if (
        !producto.tiempoEstimadoCocina ||
        isNaN(Number(producto.tiempoEstimadoCocina)) ||
        Number(producto.tiempoEstimadoCocina) < 0
      ) {
        notify('El tiempo estimado de cocina debe ser un número mayor o igual a 0', 'error');
        setLoading(false);
        return;
      }

      // Construir array de insumos para el backend
      console.log('=== PROCESANDO DETALLES PARA INSUMOS ===');
      console.log('Detalles originales:', detalle);

      const insumos = detalle
        .filter((d) => {
          const hasId = d.idArticuloInsumo || d.articuloInsumo?.id;
          const cantidad = Number(d.cantidad);
          const hasValidQuantity = !isNaN(cantidad) && cantidad > 0;
          console.log(
            `Detalle ${
              d.denominacion
            }: hasId=${!!hasId}, cantidad=${cantidad}, hasValidQuantity=${hasValidQuantity}`
          );
          return hasId && hasValidQuantity;
        })
        .map((d) => {
          const insumoId = d.idArticuloInsumo || d.articuloInsumo?.id;
          const cantidad = Number(d.cantidad);

          if (!insumoId) {
            throw new Error(`Insumo ${d.denominacion} no tiene ID válido`);
          }
          if (isNaN(cantidad) || cantidad <= 0) {
            throw new Error(`Insumo ${d.denominacion} no tiene cantidad válida`);
          }

          const insumo = {
            insumoId: String(insumoId),
            cantidad: cantidad,
          };
          console.log('Insumo procesado:', insumo);
          return insumo;
        });

      console.log('Array final de insumos:', insumos);
      console.log('Cantidad de insumos a enviar:', insumos.length);

      // Calcular costo estimado
      const costo = calcularCostoEstimado(detalle);

      if (!sucursalActiva?.id) {
        notify('Debe seleccionar una sucursal activa antes de guardar', 'error');
        setLoading(false);
        return;
      }

      const sucursalHeader = getSucursalHeader();
      let result;
      if (id) {
        // ACTUALIZACIÓN: Usar endpoint moderno y enviar insumos correctamente
        const data = {
          denominacion: producto.denominacion,
          descripcion: producto.descripcion,
          tiempoEstimadoCocina: Number(producto.tiempoEstimadoCocina),
          precioVenta: Number(producto.precioVenta),
          categoriaId: producto.categoriaId,
          costo,
          insumos,
        };
  result = await ArticulosManufacturadosService.updateCompleto(id, data, imagen || undefined, sucursalHeader as Record<string,string>);
        if (!result || !result.data || !result.data.id) {
          notify('No se pudo actualizar el producto. Intente nuevamente.', 'error');
          setLoading(false);
          return;
        }
        console.log('Producto actualizado exitosamente:', result.data);
      } else {
        // CREACIÓN: Usar endpoint moderno y enviar insumos correctamente
        const data = {
          denominacion: producto.denominacion,
          descripcion: producto.descripcion,
          tiempoEstimadoCocina: Number(producto.tiempoEstimadoCocina),
          precioVenta: Number(producto.precioVenta),
          categoriaId: producto.categoriaId,
          costo,
          insumos,
        };
  result = await ArticulosManufacturadosService.createCompleto(data, imagen || undefined, sucursalHeader as Record<string,string>);
        if (!result || !result.data || !result.data.id) {
          notify('No se pudo crear el producto. Intente nuevamente.', 'error');
          setLoading(false);
          return;
        }
        console.log('Producto creado exitosamente:', result.data);
      }
      notify('Operación completada con éxito', 'success');
      setTimeout(() => {
        navigate('/employee/ABM/Productos');
      }, Math.max(DELAYED_REDIRECT_COMMON_TIME, 2000));
    } catch (err) {
      console.error('=== ERROR EN ENVÍO DE FORMULARIO ===');
      console.error('Error completo:', err);
      const error = err as AxiosError;

      let errorMessage = 'Error desconocido al procesar el producto';

      if (error.response) {
        console.error('Respuesta del servidor:', error.response.data);
        console.error('Status del error:', error.response.status);

        if (error.response.status === 400) {
          errorMessage =
            'Error en los datos enviados. Verifique que todos los campos sean válidos.';
        } else if (error.response.status === 404) {
          errorMessage = 'El producto o algún recurso relacionado no fue encontrado.';
        } else if (error.response.status === 500) {
          errorMessage = 'Error interno del servidor. Intente nuevamente en unos momentos.';
        } else {
          errorMessage = `Error del servidor: ${error.response.status}`;
        }

        // Si hay un mensaje específico del servidor, usarlo
        if (error.response.data && typeof error.response.data === 'object') {
          const serverData = error.response.data as any;
          if (serverData.message) {
            errorMessage = `${errorMessage} - ${serverData.message}`;
          }
        }
      } else if (error.message) {
        errorMessage = error.message;
      }

      notify(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleIngredientesList(e: React.ChangeEvent<HTMLInputElement>) {
    setIngrediente({
      ...ingrediente,
      [e.target.name]: e.target.value,
    });
  }

  const confirmarIngrediente = () => {
    // Validaciones antes de proceder
    if (!ingrediente || !ingrediente.id) {
      notify('Debe seleccionar un ingrediente válido', 'error');
      return;
    }

    if (!cantidad || cantidad <= 0) {
      notify('Debe ingresar una cantidad válida mayor a 0', 'error');
      return;
    }

    console.log('Confirmando ingrediente:', { ingrediente, cantidad });

    // Verificar si el ingrediente ya existe en la lista
    const ingredienteExistente = detalle.find(
      (d) => d.idArticuloInsumo === ingrediente.id || d.articuloInsumo?.id === ingrediente.id
    );

    if (ingredienteExistente) {
      // Si el ingrediente ya existe, actualizar su cantidad
      const nuevosDetalles = detalle.map((d) => {
        if (d.idArticuloInsumo === ingrediente.id || d.articuloInsumo?.id === ingrediente.id) {
          // Convertir explícitamente a número para asegurar una suma numérica
          const cantidadActual = parseFloat(d.cantidad?.toString() || '0');
          const cantidadNueva = parseFloat(cantidad?.toString() || '0');

          return {
            ...d,
            cantidad: cantidadActual + cantidadNueva,
          };
        }
        return d;
      });

      setDetalle(nuevosDetalles);
      notify('Se actualizó la cantidad del ingrediente existente', 'success');
    } else {
      // Si es un ingrediente nuevo, agregarlo a la lista
      const nuevoDetalle: DetalleProducto = {
        idArticuloInsumo: ingrediente.id,
        denominacion: ingrediente.denominacion,
        cantidad: cantidad,
        articuloInsumo: ingrediente,
        unidadMedida: ingrediente.unidadMedida,
      };

      console.log('Nuevo detalle a agregar:', nuevoDetalle);
      setDetalle([...detalle, nuevoDetalle]);
      notify('Se agregó el ingrediente', 'success');
    }

    // Resetear los campos
    setCantidad(0);
    setIngrediente(base_ingredient);
  };

  const setPropsOfExistentProduct = async () => {
    try {
      setLoading(true);
      if (!id) {
        throw new Error('ID de producto no proporcionado');
      }

      console.log('Cargando producto con ID:', id);

      // Intentar primero con el nuevo endpoint que devuelve el producto con sus detalles completos
      let response;
      let fallbackUsed = false;

      try {
        console.log('🔄 Intentando con endpoint /details...');
        response = await articuloManufacturadoService.getArticuloWithDetails(id);
        console.log('✅ Endpoint /details funciona correctamente');
      } catch (detailsError) {
        console.log('❌ Endpoint /details falló, usando fallback inmediatamente');
        fallbackUsed = true;

        // Fallback directo al m��todo anterior
        const productoData = await getOne({
          id: id,
          endpoint: 'articulos-manufacturados',
        });

        // Simular la estructura de respuesta esperada
        response = { data: productoData };
      }

      const productoCompletoData = fallbackUsed ? (response as any).data : response;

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
        fechaAlta: productoCompletoData.createdAt,
        fechaModificacion: productoCompletoData.updatedAt,
        fechaBaja: productoCompletoData.deletedAt,
      };

      // Verificar y limpiar la URL de imagen si es necesario
      if (productoData && productoData.urlImagen) {
        // Asegurarnos de que sea una string
        productoData.urlImagen = String(productoData.urlImagen);

        // Verificar si necesita URL completa
        if (
          !productoData.urlImagen.startsWith('http') &&
          !productoData.urlImagen.startsWith('data:image')
        ) {
          // Si la URL es relativa, convertirla a absoluta
          const baseUrl = import.meta.env.VITE_API_SERVER_URL || 'http://localhost:3000/api';
          productoData.urlImagen = `${baseUrl}${productoData.urlImagen.startsWith('/') ? '' : '/'}${
            productoData.urlImagen
          }`;
        }
      }

      // Procesar los detalles según el método usado
      let detalleData: DetalleProducto[] = [];

      if (
        !fallbackUsed &&
        productoCompletoData.detalles &&
        productoCompletoData.detalles.length > 0
      ) {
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
          },
          unidadMedida: detalle.articuloInsumo?.unidadMedida,
        }));

        console.log('Detalles procesados para el frontend:', detalleData);
      } else if (fallbackUsed) {
        console.log('Usando fallback - obteniendo detalles por separado...');
        try {
          detalleData = await getDetalles({ id });
          console.log('Detalles obtenidos con fallback:', detalleData);
        } catch (detallesError) {
          console.error('Error al obtener detalles con fallback:', detallesError);
          detalleData = [];
        }
      } else {
        console.log('No se encontraron detalles para este producto');
        detalleData = [];
      }

      // Actualizar los estados
      setProducto(productoData);
      setDetalle(detalleData);

      // snapshot inicial para dirty-check
      try {
        setInitialSnapshot(JSON.stringify({ producto: productoData, detalle: detalleData, hasImage: !!productoData.urlImagen }));
      } catch (e) {
        setInitialSnapshot(null);
      }

      console.log('Producto y detalles cargados exitosamente');
    } catch (err) {
      console.error('Error al cargar el producto:', err);
      const error = err as AxiosError;

      // Si el nuevo endpoint falla, intentar con el método anterior como fallback
      if (error.response?.status === 404) {
        console.log('❌ Error 404 en endpoint /details');
        console.log('📊 Información del error:');
        console.log('  - URL que falló:', error.config?.url);
        console.log('  - ID del producto:', id);
        console.log('  - Status:', error.response?.status);
        console.log('  - Response data:', error.response?.data);

        // Probar endpoint de diagnóstico primero
        try {
          console.log('🔧 Probando endpoint de diagnóstico...');
          const testResponse = await axios.get(
            `http://localhost:3000/api/articulos-manufacturados/test-details/${id}`
          );
          console.log('✅ Endpoint de diagnóstico funciona:', testResponse.data);
        } catch (testError) {
          console.log('❌ Endpoint de diagnóstico también falla:', testError);
        }

        console.log('🔄 Intentando con método anterior como fallback...');
        try {
          // Fallback al método anterior
          const productoData = await getOne({
            id: id,
            endpoint: 'articulos-manufacturados',
          });

          console.log('Datos del producto recibidos (fallback):', productoData);

          // Verificar y limpiar la URL de imagen si es necesario
          if (productoData && productoData.urlImagen) {
            productoData.urlImagen = String(productoData.urlImagen);
            if (
              !productoData.urlImagen.startsWith('http') &&
              !productoData.urlImagen.startsWith('data:image')
            ) {
              const baseUrl = import.meta.env.VITE_API_SERVER_URL || 'http://localhost:3000/api';
              productoData.urlImagen = `${baseUrl}${
                productoData.urlImagen.startsWith('/') ? '' : '/'
              }${productoData.urlImagen}`;
            }
          }

          // Obtener detalles por separado
          let detalleData: DetalleProducto[] = [];
          try {
            detalleData = await getDetalles({ id });
            console.log('Detalles del producto recibidos (fallback):', detalleData);
          } catch (detallesError) {
            console.error('Error al obtener detalles del producto (fallback):', detallesError);
            notify('No se pudieron cargar los ingredientes del producto', 'warning');
            detalleData = [];
          }

          // Para cada detalle, asegurarse de que tenga toda la información necesaria
          if (detalleData && detalleData.length > 0) {
            const detallesCompletos = await Promise.all(
              detalleData.map(async (detalle: DetalleProducto) => {
                if (!detalle.articuloInsumo || !detalle.articuloInsumo.precioCompra) {
                  try {
                    const articuloId = detalle.idArticuloInsumo || detalle.articuloInsumo?.id;
                    if (articuloId) {
                      console.log(`Obteniendo información completa del artículo ${articuloId}`);

                      const articuloCompleto = await getOne({
                        id: articuloId,
                        endpoint: 'articulos-insumo',
                      });

                      console.log('Artículo completo obtenido:', articuloCompleto);
                      return {
                        ...detalle,
                        articuloInsumo: articuloCompleto,
                        denominacion: articuloCompleto.denominacion || detalle.denominacion,
                      };
                    }
                  } catch (error) {
                    console.error('Error al obtener información del artículo:', error);
                  }
                }
                return detalle;
              })
            );

            console.log('Detalles completos con información de artículos:', detallesCompletos);
            setDetalle(detallesCompletos.filter(Boolean));
          } else {
            setDetalle([]);
          }

          setProducto(productoData);
        } catch (fallbackError) {
          console.error('Error en fallback:', fallbackError);
          notify(`Error al cargar el producto: ${error.message}`, 'error');
        }
      } else {
        notify(`Error al cargar el producto: ${error.message}`, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      setPropsOfExistentProduct();
    }
  }, [id]);

  return (
    <div className="font-body py-8 sm:py-12 lg:py-16">
      <div className="mx-auto mb-6 max-w-screen-xl px-4 md:px-8 lg:px-20">
        {(() => {
          const currentSnapshot = serializeState();
          var isDirty = initialSnapshot ? currentSnapshot !== initialSnapshot : false;
          return null;
        })()}
        <ABMFormHeader
          title={id === undefined ? 'Nuevo Producto' : `Editar Producto - ${producto.denominacion || ''}`}
          backPath={'/employee/ABM/Productos'}
          onSave={() => formRef.current?.requestSubmit()}
          saving={loading}
          confirmOnBack={initialSnapshot ? (serializeState() !== initialSnapshot) : false}
          confirmOnSave={true}
        />
      </div>

      {/* Mostrar advertencia si no hay categorías */}
      {categorias.length === 0 && (
        <div className="mx-auto mb-4 max-w-screen-xl px-4 md:px-8 lg:px-20">
          <div className="rounded-lg border border-red-500/50 bg-red-900/30 p-4 text-center text-red-300">
            No hay categorías disponibles. No puedes crear productos hasta que exista al menos una
            categoría.
          </div>
        </div>
      )}

      {loading ? (
        <Loader texto="Cargando registros" closeLoading={setLoading} />
      ) : (
        <div className="mx-auto max-w-screen-xl px-4 md:px-8 lg:px-20">
          <div className="rounded-xl bg-dark-surface p-6 shadow-card-dark md:p-8">


            <form
              ref={formRef}
              encType="multipart/form-data"
              className="grid grid-cols-1 gap-x-6 gap-y-5 text-text-dark-secondary md:grid-cols-2"
              onSubmit={(e) => handleSubmit(e)}
            >
              <h2 className="md:col-span-2 text-lg font-display font-semibold text-text-dark-primary mb-3">Información General</h2>
              <div className="md:col-span-1 flex flex-col gap-2">
              <label htmlFor="denominacion" className="text-sm font-medium">Denominación</label>
              <input
                name={'denominacion'}
                id={'denominacion'}
                type="text"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/60 focus:border-accent-cyan focus:ring-2 focus:ring-accent-cyan"
                onChange={(e) => handleChange(e, producto, setProducto)}
                placeholder="Denominación del producto..."
                value={producto.denominacion || ''}
                required
              />
              <p className="text-xs text-text-dark-secondary/70 italic">Ej: Hamburguesa Clásica</p>
            </div>

              <div className="md:col-span-1 flex flex-col gap-2">
              <label htmlFor="descripcion" className="text-sm font-medium">Descripción</label>
              <input
                name={'descripcion'}
                id={'descripcion'}
                type="text"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/60 focus:border-accent-cyan focus:ring-2 focus:ring-accent-cyan"
                onChange={(e) => handleChange(e, producto, setProducto)}
                value={producto.descripcion || ''}
                placeholder="Descripción del producto..."
                required
              />
              <p className="text-xs text-text-dark-secondary/70 italic">Ej: Con queso, tomate y lechuga</p>
            </div>

              <div className="md:col-span-1 flex flex-col gap-2">
              <label htmlFor="tiempoEstimadoCocina" className="text-sm font-medium">Tiempo estimado (Min)</label>
              <input
                name={'tiempoEstimadoCocina'}
                id={'tiempoEstimadoCocina'}
                type="number"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/60 focus:border-accent-cyan focus:ring-2 focus:ring-accent-cyan"
                onChange={(e) => handleChange(e, producto, setProducto)}
                placeholder="Tiempo estimado en minutos..."
                value={producto.tiempoEstimadoCocina || ''}
                required
              />
              <p className="text-xs text-text-dark-secondary/70 italic">Ej: 15</p>
            </div>

              <div className="md:col-span-1 flex flex-col gap-2">
              <label htmlFor="precioVenta" className="text-sm font-medium">Precio de Venta</label>
              <input
                name={'precioVenta'}
                id={'precioVenta'}
                type="number"
                className="w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/60 focus:border-accent-cyan focus:ring-2 focus:ring-accent-cyan"
                onChange={(e) => handleChange(e, producto, setProducto)}
                placeholder="Precio de venta..."
                value={producto.precioVenta || ''}
                required
              />
              <p className="text-xs text-text-dark-secondary/70 italic">Ej: 1500.50</p>
            </div>

              <div className="md:col-span-1 flex flex-col gap-2">
              <label htmlFor="urlImagen" className="text-sm font-medium">Imagen del producto</label>
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    {producto.urlImagen ? (
                      <img src={producto.urlImagen} alt={producto.denominacion || 'Imagen del producto'} className="w-36 h-36 rounded-lg border-2 border-border-dark-subtle object-cover shadow-md" onError={(e)=>{e.currentTarget.src='/burga.jpg'}} />
                    ) : (
                      <div className="w-36 h-36 rounded-lg border-2 border-border-dark-subtle bg-dark-primary flex items-center justify-center">
                        <FontAwesomeIcon icon={faImage} className="text-3xl text-text-dark-secondary/60" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-start gap-2">
                    <input ref={fileInputRef} id="imagenFile" name="imagenFile" type="file" accept="image/*" className="hidden" onChange={(e)=>{ const f = e.target.files?.[0]; if(f){ setImagen(f); setProducto(prev=>({...prev, urlImagen: ''})); } }} />
                    <div className="flex items-center gap-2">
                      <Button callback={()=>fileInputRef.current?.click()} type="button" content={<FontAwesomeIcon icon={faImage} />} className="p-3 w-12 h-12 rounded-md bg-accent-cyan/10 text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary transition-colors" title="Seleccionar imagen" />
                      {(producto.urlImagen || imagen) && (
                        <Button callback={()=>{ setImagen(null); setProducto(prev=>({...prev, urlImagen: ''})); }} type="button" content={<FontAwesomeIcon icon={faTrash} />} className="p-3 w-12 h-12 rounded-md bg-accent-magenta/10 text-accent-magenta hover:bg-accent-magenta hover:text-dark-primary transition-colors" title="Eliminar imagen" />
                      )}
                    </div>
                    <p className="text-xs text-text-dark-secondary">{id ? 'Sube una nueva imagen solo si deseas cambiar la actual.' : 'Selecciona una imagen para el producto.'}</p>
                  </div>
                </div>
              </div>
            </div>

              <div className="md:col-span-1 flex flex-col gap-2">
              <label htmlFor="categoriaId" className="text-sm font-medium">Categoría</label>
              <div className="relative">
                <input
                  ref={categoriaInputRef}
                  id="categoriaId"
                  type="text"
                  className={`w-full rounded-lg border ${showCategoriaList ? 'border-accent-cyan ring-2 ring-accent-cyan' : 'border-border-dark-subtle'} bg-dark-primary px-4 py-2.5 pr-20 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/60 focus:border-accent-cyan focus:ring-2 focus:ring-accent-cyan`}
                  placeholder="Buscar y seleccionar categoría..."
                  value={categoriaSearch || selectedCategoria?.denominacion || ''}
                  onChange={(e) => {
                    setCategoriaSearch(e.target.value);
                    setShowCategoriaList(true);
                    if (producto.categoriaId) setProducto({ ...producto, categoriaId: '' });
                  }}
                  onFocus={() => setShowCategoriaList(true)}
                  autoComplete="off"
                  required={!producto.categoriaId}
                  disabled={categorias.length === 0}
                />
                { (categoriaSearch || producto.categoriaId) && (
                  <button
                    type="button"
                    onClick={() => { setCategoriaSearch(''); setProducto({ ...producto, categoriaId: '' }); setShowCategoriaList(true); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-dark-primary px-2 py-1 text-xs text-text-dark-secondary hover:text-accent-magenta"
                  >
                    Limpiar
                  </button>
                ) }
                {showCategoriaList && (
                  <div className="absolute z-40 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-border-dark-subtle bg-dark-surface shadow-xl">
                    {filteredCategorias.length === 0 && (
                      <div className="px-4 py-3 text-sm text-text-dark-secondary">Sin coincidencias</div>
                    )}
                    {filteredCategorias.map(cat => (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => {
                          setProducto({ ...producto, categoriaId: cat.id });
                          setCategoriaSearch('');
                          setShowCategoriaList(false);
                        }}
                        className={`flex w-full items-start gap-2 px-4 py-2 text-left text-sm transition-colors hover:bg-dark-primary ${producto.categoriaId === cat.id ? 'bg-dark-primary/70 text-accent-cyan' : 'text-text-dark-secondary'}`}
                      >
                        {highlight(cat.denominacion)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-xs text-text-dark-secondary/70 italic mt-1">Busca por nombre y selecciona una categoría</p>
            </div>

              <h2 className="md:col-span-2 text-lg font-display font-semibold text-text-dark-primary mb-3">Ingredientes</h2>
              <label
                htmlFor="idRubroArticulo"
                className="text-sm font-medium"
              >
                Agregar Ingrediente
              </label>
              <div className="flex items-center gap-3 md:col-span-2">
                {(!ingrediente.id || ingrediente.id === null) && (
                  <IngredienteModal setInsumo={setIngrediente} />
                )}
                {ingrediente.id && ingrediente.id !== null && (
                  <div className="flex w-full flex-col gap-3">
                    <div className="flex w-full flex-wrap gap-3">
                      <span className="flex-grow rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary">
                        {ingrediente.denominacion || 'Ingrediente seleccionado'}
                      </span>
                      <input
                        name={'cantidad'}
                        id={'cantidad'}
                        type="number"
                        className="w-32 rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary outline-none transition-all placeholder:text-text-dark-secondary/60 focus:border-accent-cyan focus:ring-2 focus:ring-accent-cyan"
                        onChange={(e) => {
                          const nuevaCantidad = Number(e.target.value);
                          console.log('Cantidad ingresada:', nuevaCantidad);
                          setCantidad(nuevaCantidad);
                        }}
                        placeholder="Cantidad..."
                        step="0.01"
                        min="0.01"
                        value={cantidad || ''}
                        required
                      />
                    </div>
                    <input
                      name={'id'}
                      id={'idRubroArticulo'}
                      className="hidden"
                      onChange={(e) => handleIngredientesList(e)}
                      value={ingrediente?.id || 0}
                      required
                    />
                    {ingrediente.id && ingrediente.id !== null && cantidad > 0 && (
                      <div className="flex w-full gap-3">
                        <Button
                          callback={() => {
                            console.log('Botón confirmar ingrediente presionado');
                            confirmarIngrediente();
                          }}
                          type="button"
                          content="Confirmar Ingrediente"
                          className="flex-grow rounded-lg bg-accent-cyan px-4 py-2 font-medium text-dark-primary transition-colors hover:bg-accent-cyan-hover"
                        />
                        <Button
                          callback={() => {
                            console.log('Cancelando selección de ingrediente');
                            setIngrediente(base_ingredient);
                            setCantidad(0);
                          }}
                          type="button"
                          content="✕"
                          className="rounded-lg bg-accent-magenta px-4 py-2 text-dark-primary transition-colors hover:bg-accent-magenta-hover"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>


            </form>

            {/* Separación clara entre el formulario y la tabla de ingredientes */}
            <div className="mt-12">
              <TablaIngredientes detalles={detalle} setDetalle={setDetalle} />
            </div>
            <ToastAlert />
          </div>
        </div>
      )}
    </div>
  );
};
