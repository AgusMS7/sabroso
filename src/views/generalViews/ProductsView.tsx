import { useEffect, useState, useMemo } from 'react';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
import '../../utils/ViteFix';
import { ProductCard } from '../../components/ProductCard/ProductCard';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch } from '@fortawesome/free-solid-svg-icons';
import { MoonLoader } from 'react-spinners';
import { useLocation } from 'react-router-dom';
import { Disclosure } from '@headlessui/react';
import { ChevronUpIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { PaginationControls } from '../../components/Pagination/PaginationControls';
import { ProductionCalculatorService } from '../../API/Services/ProductionCalculatorService';
import axios, { AxiosError } from 'axios';
import { backend_url } from '../../Utils/ConstUtils';
import { PromocionDto } from '../../API/Services/PromocionService';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { useCart } from '../../context/CarritoProvider';
import { useAuth0 } from '@auth0/auth0-react';
import { ShoppingCartIcon } from '@heroicons/react/24/outline';
import {
  InsumosVendiblesService,
  InsumoVendibleParaProducto,
} from '../../API/Services/InsumosVendiblesService';
import { SeccionPromociones } from '../../components/Promociones/SeccionPromociones';
import { ItemCarrito } from '../../Interfaces/ClientSide/CarritoItem';

// Interfaz extendida para manejar promociones en el carrito
interface DetallePedidoPromocion {
  idArticuloManufacturado: string;
  cantidad: number;
  esPromocion?: boolean;
  esDescuentoPromocion?: boolean;
  promocion?: PromocionDto;
  precioUnitario?: number;
}

// Interfaces para capacidad de producción (solo para uso interno)
interface InsumoProduccion {
  articuloInsumoId: string;
  nombre: string;
  cantidadRequerida: number;
  cantidadDisponible: number;
  unidadMedida: string;
  maxProduccionPorInsumo: number;
  esLimitante: boolean;
}

interface CapacidadProduccion {
  articuloManufacturadoId: string;
  nombre: string;
  maxProduccion: number;
  puedeSerFabricado: boolean;
  insumos: InsumoProduccion[];
  insumosLimitantes: InsumoProduccion[];
  mensaje?: string;
}

interface ProductoConCapacidad extends ArticuloManufacturado {
  capacidadProduccion: CapacidadProduccion;
}

// Tipo unificado para productos (manufacturados + insumos vendibles)
type ProductoUnificado = ProductoConCapacidad | InsumoVendibleParaProducto;

// Funciones auxiliares para type guards
const esProductoManufacturado = (producto: ProductoUnificado): producto is ProductoConCapacidad => {
  return 'capacidadProduccion' in producto;
};

const esInsumoVendible = (producto: ProductoUnificado): producto is InsumoVendibleParaProducto => {
  return 'stockActual' in producto;
};

const ITEMS_PER_PAGE = 12; // Productos por página

export const ProductsView = () => {
  // Estados principales
  const [todosLosProductos, setTodosLosProductos] = useState<ProductoConCapacidad[]>([]);
  const [todosLosInsumos, setTodosLosInsumos] = useState<InsumoVendibleParaProducto[]>([]);
  const [productosVisibles, setProductosVisibles] = useState<ProductoUnificado[]>([]);
  const [categorias, setCategorias] = useState<{ id: string; denominacion: string }[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingCategorias, setLoadingCategorias] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estados de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Estados de filtros
  const [filtros, setFiltros] = useState<{ [key: string]: string[] }>({});
  const [precioMin, setPrecioMin] = useState('');
  const [precioMax, setPrecioMax] = useState('');
  const [orden, setOrden] = useState('mas-vendidos');

  // Estados para promociones
  const [promociones, setPromociones] = useState<PromocionDto[]>([]);
  const [loadingPromociones, setLoadingPromociones] = useState(false);

  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const filtro = queryParams.get('filtro');

  // Instancia del servicio
  const productionService = ProductionCalculatorService.getInstance();
  const insumosVendiblesService = InsumosVendiblesService.getInstance();

  // Hooks para carrito y autenticación
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth0();

  // Filtros dinámicos basados en categorías del backend
  const filtrosGenericos = useMemo(
    () => [
      {
        nombre: 'Categoría',
        key: 'categoria',
        opciones: categorias.map((cat) => cat.denominacion),
      },
      {
        nombre: 'Precio',
        key: 'precio',
        opciones: [], // Usado para inputs
      },
    ],
    [categorias]
  );

  // Función para cargar categorías desde el backend
  const getCategorias = async () => {
    console.log('📂 Iniciando carga de categorías...');
    console.log('🌐 URL de categorías:', `${backend_url}/categorias`);
    setLoadingCategorias(true);
    try {
      const res = await axios.get(`${backend_url}/categorias`);
      console.log('���� Respuesta de categorías:', res.data);

      let categoriasArray = [];
      if (Array.isArray(res.data)) {
        categoriasArray = res.data;
      } else if (res.data && typeof res.data === 'object') {
        const dataSources = [res.data.data, res.data.content, res.data.items, res.data.results];
        const foundArray = dataSources.find(Array.isArray);
        categoriasArray = foundArray || [];
      }

      console.log('✅ Categorías procesadas:', categoriasArray.length);
      setCategorias(categoriasArray);
    } catch (err) {
      const error = err as AxiosError;
      console.error('❌ Error al cargar categorías:', error);
      // Don't show notification for categories error, just log it
      console.warn('Las categorías no se pudieron cargar, continuando sin filtros de categoría');
      setCategorias([]);
    } finally {
      setLoadingCategorias(false);
    }
  };

  // Función para cargar promociones
  const cargarPromociones = async () => {
    console.log('🎉 Iniciando carga de promociones...');
    setLoadingPromociones(true);
    try {
      // Usar el servicio estándar de promociones vigentes
      const promocionesData = await PromocionService.getPromocionesVigentes();

      // Convertir promociones a formato ProductoPromocion
      const promocionesComoProductos = promocionesData.map((promocion) => ({
        id: promocion.id,
        tipo: 'PROMOCION' as const,
        denominacion: promocion.denominacion,
        descripcion: promocion.descripcion || '',
        precio: promocion.precioPromocional || 0,
        precioOriginal: 0, // Se calculará si es necesario
        urlImagen: promocion.urlImagen || '/burga.jpg',
        descuento: {
          porcentaje: 0, // Se calculará si es necesario
          mensaje: 'Promoción especial',
          ahorro: 0,
          precioOriginal: 0,
          precioPromocional: promocion.precioPromocional || 0,
        },
        stock: {
          disponible: promocion.activa,
          cantidad: 100, // Mock
          articulosSinStock: [],
        },
        detalles:
          promocion.detalles?.map((detalle) => ({
            articulo: detalle.articuloManufacturado?.denominacion || '',
            articuloId: detalle.articuloManufacturado?.id || '',
            cantidad: detalle.cantidad,
            precioUnitario: detalle.articuloManufacturado?.precioVenta || 0,
            subtotal: (detalle.articuloManufacturado?.precioVenta || 0) * detalle.cantidad,
          })) || [],
        vigencia: {
          fechaDesde: promocion.fechaDesde,
          fechaHasta: promocion.fechaHasta,
          horaDesde: promocion.horaDesde,
          horaHasta: promocion.horaHasta,
          vigente: promocion.activa,
          enHorario: true, // Mock
          diasRestantes: 0, // Mock
        },
        sucursal: promocion.sucursal
          ? {
              id: promocion.sucursal.id,
              nombre: promocion.sucursal.nombre,
            }
          : undefined,
      }));

      console.log('✅ Promociones cargadas exitosamente:', promocionesComoProductos.length);
      setPromociones(promocionesComoProductos);
      setLoadingPromociones(false);
    } catch (error) {
      console.error('❌ Error al cargar promociones:', error);
      setPromociones([]);
      setLoadingPromociones(false);
    }
  };

  // Función para cargar insumos vendibles
  const cargarInsumosVendibles = async () => {
    console.log('🛒 Iniciando carga de insumos vendibles...');
    try {
      console.log('📞 Llamando al servicio de insumos vendibles...');
      insumosVendiblesService.getInsumosVendiblesParaProductos().subscribe({
        next: (insumosData) => {
          console.log('✅ Insumos vendibles cargados exitosamente:', insumosData.length);
          setTodosLosInsumos(insumosData);
        },
        error: (error) => {
          console.error('❌ Error en observable de insumos vendibles:', error);
          setTodosLosInsumos([]);
        },
      });
    } catch (error) {
      console.error('❌ Error general al cargar insumos vendibles:', error);
      setTodosLosInsumos([]);
    }
  };

  // Función para obtener productos (fallback a método básico)
  const cargarProductosConCapacidad = async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('🔄 Iniciando carga de productos...');

      // Intentar primero con el servicio de producción avanzado
      try {
        console.log('📊 Intentando servicio de producción avanzado...');
        const productosConCapacidad = await productionService.getAllWithProductionCapacity();

        if (productosConCapacidad && productosConCapacidad.length > 0) {
          console.log(
            '✅ Productos cargados con capacidad de producción:',
            productosConCapacidad.length
          );
          setTodosLosProductos(productosConCapacidad);
          return;
        }
      } catch (prodError) {
        console.warn('⚠️ Error con servicio de producción, usando método alternativo:', prodError);
      }

      console.log('📦 Cargando productos desde API básica...');
      console.log('🌐 URL del backend:', `${backend_url}/articulos-manufacturados`);
      const response = await axios.get(`${backend_url}/articulos-manufacturados`);

      let productos = [];
      if (Array.isArray(response.data)) {
        productos = response.data;
      } else if (response.data && typeof response.data === 'object') {
        const dataSources = [
          response.data.data,
          response.data.content,
          response.data.items,
          response.data.results,
        ];
        const foundArray = dataSources.find(Array.isArray);
        productos = foundArray || [];
      }

      console.log('📋 Productos obtenidos de la API:', productos.length);

      // Convertir a formato con capacidad de producción mock
      const productosConCapacidadMock = productos.map((producto) => ({
        ...producto,
        capacidadProduccion: {
          articuloManufacturadoId: String(producto.id),
          nombre: producto.denominacion,
          maxProduccion: 100, // Mock: siempre disponible
          puedeSerFabricado: true, // Mock: siempre fabricable
          insumos: [],
          insumosLimitantes: [],
          mensaje: 'Disponible',
        },
      }));

      setTodosLosProductos(productosConCapacidadMock);
      console.log('✅ Productos procesados y guardados exitosamente');
    } catch (error) {
      console.error('❌ Error al cargar productos:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Error desconocido al cargar productos';
      setError(errorMessage);
      notify('Error al cargar productos', 'error');
      setTodosLosProductos([]);
    } finally {
      setLoading(false);
      console.log('🏁 Carga de productos finalizada');
    }
  };

  // Función para convertir promociones a formato de producto
  const convertirPromocionesAProductos = () => {
    return promociones.map((promocion) => ({
      id: `promo-${promocion.id}`,
      denominacion: promocion.denominacion,
      descripcion: promocion.descripcion || '',
      precioVenta: promocion.precio,
      urlImagen: promocion.urlImagen || '/burga.jpg',
      tiempoEstimadoCocina: 15,
      categoria: null,
      activo: true,
      fechaAlta: '',
      fechaBaja: '',
      detalles: [],
      imagenes: [],
      esPromocion: true,
      promocion: promocion,
      capacidadProduccion: {
        articuloManufacturadoId: `promo-${promocion.id}`,
        nombre: promocion.denominacion,
        maxProduccion: 100,
        puedeSerFabricado: true,
        insumos: [],
        insumosLimitantes: [],
        mensaje: 'Promoción disponible',
      },
    }));
  };

  // Función para aplicar todos los filtros y paginación
  const aplicarFiltrosYPaginacion = () => {
    console.log(
      '🔍 Aplicando filtros y paginación. Productos totales:',
      todosLosProductos.length,
      'Promociones:',
      promociones.length
    );

    // Combinar productos manufacturados y promociones (NO insumos)
    let filtrados: ProductoUnificado[] = [];

    // Agregar productos manufacturados que se pueden fabricar
    const productosDisponibles = todosLosProductos.filter(
      (p) => p.capacidadProduccion.puedeSerFabricado
    );
    filtrados = [...productosDisponibles];

    // NO agregar insumos vendibles - solo productos manufacturados

    // Agregar promociones convertidas a productos
    const promocionesComoProductos = convertirPromocionesAProductos();
    filtrados = [...filtrados, ...(promocionesComoProductos as any)];

    // Filtro por búsqueda de texto
    if (inputValue) {
      filtrados = filtrados.filter((product) =>
        (product?.denominacion || '').toLowerCase().includes(inputValue.toLowerCase())
      );
    }

    // Filtro por categoría
    if (filtros.categoria && filtros.categoria.length > 0) {
      filtrados = filtrados.filter(
        (p) =>
          p.categoria &&
          p.categoria.denominacion &&
          filtros.categoria.includes(p.categoria.denominacion)
      );
    }

    // Filtro por precio
    if (precioMin) {
      filtrados = filtrados.filter((p) => Number(p.precioVenta) >= Number(precioMin));
    }
    if (precioMax) {
      filtrados = filtrados.filter((p) => Number(p.precioVenta) <= Number(precioMax));
    }

    // Aplicar ordenamiento
    switch (orden) {
      case 'mas-vendidos':
        // Ordenar por capacidad de producción para manufacturados, por stock para insumos
        filtrados = filtrados.sort((a, b) => {
          if (esProductoManufacturado(a) && esProductoManufacturado(b)) {
            return b.capacidadProduccion.maxProduccion - a.capacidadProduccion.maxProduccion;
          } else if (esInsumoVendible(a) && esInsumoVendible(b)) {
            return b.stockActual - a.stockActual;
          } else if (esProductoManufacturado(a) && esInsumoVendible(b)) {
            return 1; // Productos manufacturados primero
          } else {
            return -1; // Insumos después
          }
        });
        break;
      case 'precio-asc':
        filtrados = filtrados.sort((a, b) => Number(a.precioVenta) - Number(b.precioVenta));
        break;
      case 'precio-desc':
        filtrados = filtrados.sort((a, b) => Number(b.precioVenta) - Number(a.precioVenta));
        break;
      case 'nombre-az':
        filtrados = filtrados.sort((a, b) => a.denominacion.localeCompare(b.denominacion));
        break;
      case 'nombre-za':
        filtrados = filtrados.sort((a, b) => b.denominacion.localeCompare(a.denominacion));
        break;
    }

    // Calcular totales
    setTotalItems(filtrados.length);
    const totalPagesCalc = Math.ceil(filtrados.length / ITEMS_PER_PAGE);
    setTotalPages(totalPagesCalc);

    // Asegurar que la página actual sea válida
    if (currentPage > totalPagesCalc && totalPagesCalc > 0) {
      setCurrentPage(1);
      return; // Esto triggereará otro useEffect con currentPage actualizado
    }

    // Aplicar paginación
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const paginados = filtrados.slice(startIndex, endIndex);

    setProductosVisibles(paginados);
    console.log(
      `📄 Paginación aplicada: Página ${currentPage}/${totalPagesCalc}, mostrando ${paginados.length} de ${filtrados.length} productos`
    );
  };

  // Handlers para filtros
  const toggleFiltro = (key: string, value: string) => {
    setFiltros((prev) => {
      const currentValues = prev[key] || [];
      const newValues = currentValues.includes(value)
        ? currentValues.filter((v) => v !== value)
        : [...currentValues, value];

      return { ...prev, [key]: newValues };
    });
    setCurrentPage(1); // Resetear a primera página al filtrar
  };

  const limpiarFiltros = () => {
    setFiltros({});
    setPrecioMin('');
    setPrecioMax('');
    setInputValue('');
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    setCurrentPage(1); // Resetear a primera página al buscar
  };

  const handleOrderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setOrden(e.target.value);
    setCurrentPage(1); // Resetear a primera página al cambiar orden
  };

  // Efectos
  useEffect(() => {
    console.log('🚀 ProductsView montado, iniciando carga de datos...');
    cargarProductosConCapacidad();
    getCategorias(); // Cargar categorías al montar el componente
    cargarPromociones(); // Cargar promociones al montar el componente
  }, []);

  useEffect(() => {
    if (filtro && categorias.length > 0) {
      const categoriaEncontrada = categorias.find((cat) => cat.denominacion === filtro);
      if (categoriaEncontrada) {
        setFiltros((prev) => ({ ...prev, categoria: [filtro] }));
      }
    }
  }, [filtro, categorias]);

  // Aplicar filtros y paginación cuando cambien las dependencias
  useEffect(() => {
    aplicarFiltrosYPaginacion();
  }, [
    todosLosProductos,
    promociones,
    currentPage,
    inputValue,
    filtros,
    precioMin,
    precioMax,
    orden,
  ]);

  // Función para agregar item unificado al carrito
  const handleAgregarItemAlCarrito = (item: ItemCarrito) => {
    if (!isAuthenticated) {
      notify('Debes iniciar sesión para agregar productos al carrito', 'warning');
      return;
    }

    try {
      // Convertir ItemCarrito a DetallePedido extendido para compatibilidad
      if (item.tipo === 'PROMOCION') {
        // Para promociones
        const detallePedido = {
          tipo: 'PROMOCION' as const,
          idPromocion: item.id,
          cantidad: item.cantidad,
          esPromocion: true,
          promocion: item.promocion,
          precioUnitario: item.precio,
          descuentoInfo: item.descuentoInfo,
        };
        addToCart(detallePedido as any);
        notify(`Promoción "${item.denominacion}" agregada al carrito`, 'success');
      } else {
        // Para productos normales
        const detallePedido = {
          tipo: 'ARTICULO' as const,
          idArticuloManufacturado: item.idArticuloManufacturado,
          cantidad: item.cantidad,
          producto: item.producto,
        };
        addToCart(detallePedido as any);
        notify(`"${item.denominacion}" agregado al carrito`, 'success');
      }
    } catch (error) {
      console.error('Error al agregar item al carrito:', error);
      notify('Error al agregar el item al carrito', 'error');
    }
  };

  // Función para agregar promoción al carrito (retrocompatibilidad)
  const handleAgregarPromocionAlCarrito = (promocion: PromocionDto) => {
    if (!isAuthenticated) {
      notify('Debes iniciar sesión para agregar promociones al carrito', 'warning');
      return;
    }

    if (!promocion.id) {
      notify('Error: Información de promoción incompleta', 'error');
      return;
    }

    try {
      // Simplificar la lógica - usar la nueva función
      const itemCarrito: ItemCarrito = {
        id: String(promocion.id),
        tipo: 'PROMOCION',
        denominacion: promocion.denominacion,
        precio: promocion.precioPromocional || 0,
        cantidad: 1,
        promocion: promocion,
        descuentoInfo: {
          esDescuento: true,
          montoDescuento: 0, // Se calculará internamente
        },
      };

      handleAgregarItemAlCarrito(itemCarrito);
    } catch (error) {
      console.error('❌ Error al agregar promoción:', error);
      notify('Error al agregar promoción al carrito', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-200px)] items-center justify-center bg-dark-primary">
        <div className="text-center">
          <MoonLoader size={100} color="#00E0FF" />
          <p className="mt-4 text-text-dark-secondary">Cargando productos...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[calc(100vh-200px)] items-center justify-center bg-dark-primary">
        <div className="max-w-md text-center">
          <h2 className="mb-4 text-2xl font-bold text-text-dark-primary">
            Error al cargar productos
          </h2>
          <p className="mb-6 text-text-dark-secondary">{error}</p>
          <button
            onClick={() => {
              setError(null);
              cargarProductosConCapacidad();
              getCategorias();
              cargarPromociones();
              cargarInsumosVendibles();
            }}
            className="rounded-lg bg-accent-cyan px-6 py-2 text-dark-primary transition-colors hover:bg-accent-cyan-hover"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container font-body bg-dark-primary pb-6">
      <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 overflow-hidden md:px-8 lg:flex-row">
        <aside className="mt-8 h-fit w-full self-start rounded-xl bg-dark-surface p-6 shadow-card-dark lg:w-72 lg:min-w-[250px] lg:max-w-xs">
          <h3 className="mb-5 border-b border-border-dark-subtle pb-3 font-display text-2xl font-bold text-text-dark-primary">
            Filtros
          </h3>

          {/* Filtros activos */}
          {(Object.values(filtros).some((arr) => arr.length > 0) || precioMin || precioMax) && (
            <div className="mb-4 border-b border-border-dark-subtle pb-4">
              <h4 className="mb-2 text-sm font-semibold text-text-dark-secondary">Activos:</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(filtros).flatMap(([key, values]) =>
                  values.map((val) => (
                    <span
                      key={key + val}
                      className="inline-flex items-center gap-1.5 rounded-full bg-accent-cyan/20 px-2.5 py-1 text-xs font-semibold text-accent-cyan"
                    >
                      {val}
                      <button
                        onClick={() => toggleFiltro(key, val)}
                        className="hover:text-accent-cyan-hover"
                      >
                        <XMarkIcon className="h-4 w-4" />
                      </button>
                    </span>
                  ))
                )}
                {(precioMin || precioMax) && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-magenta/20 px-2.5 py-1 text-xs font-semibold text-accent-magenta">
                    Precio: {precioMin && `$${precioMin}`} {precioMax && `- $${precioMax}`}
                    <button
                      onClick={() => {
                        setPrecioMin('');
                        setPrecioMax('');
                      }}
                      className="hover:text-accent-magenta-hover"
                    >
                      <XMarkIcon className="h-4 w-4" />
                    </button>
                  </span>
                )}
                <button
                  className="ml-auto text-xs font-semibold text-accent-magenta underline hover:text-accent-magenta-hover"
                  onClick={limpiarFiltros}
                >
                  Limpiar Filtros
                </button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {filtrosGenericos.map((filtroItem) => (
              <Disclosure key={filtroItem.key} defaultOpen>
                {({ open }) => (
                  <div className="border-b border-border-dark-subtle pb-3 last:border-b-0">
                    <Disclosure.Button className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-text-dark-primary transition-colors hover:bg-dark-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan/70">
                      <span>{filtroItem.nombre}</span>
                      <ChevronUpIcon
                        className={`h-5 w-5 text-text-dark-secondary transition-transform duration-200 ${
                          open ? '' : 'rotate-180'
                        }`}
                      />
                    </Disclosure.Button>
                    <Disclosure.Panel className="px-3 pb-1 pt-3 text-sm text-text-dark-secondary">
                      {filtroItem.key === 'precio' ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            placeholder="Mín"
                            className="w-full rounded-md border border-border-dark-subtle bg-dark-primary px-2.5 py-1.5 text-sm text-text-dark-primary outline-none transition-colors placeholder:text-text-dark-secondary/70 focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan"
                            value={precioMin}
                            onChange={(e) => setPrecioMin(e.target.value)}
                          />
                          <span className="text-text-dark-secondary">-</span>
                          <input
                            type="number"
                            placeholder="Máx"
                            className="w-full rounded-md border border-border-dark-subtle bg-dark-primary px-2.5 py-1.5 text-sm text-text-dark-primary outline-none transition-colors placeholder:text-text-dark-secondary/70 focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan"
                            value={precioMax}
                            onChange={(e) => setPrecioMax(e.target.value)}
                          />
                        </div>
                      ) : (
                        <ul className="flex flex-col gap-2.5">
                          {filtroItem.opciones.map((op) => (
                            <li key={op}>
                              <label className="group flex cursor-pointer items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={filtros[filtroItem.key]?.includes(op) || false}
                                  onChange={() => toggleFiltro(filtroItem.key, op)}
                                  className="h-4 w-4 rounded border-border-dark-subtle bg-dark-primary text-accent-cyan transition-colors focus:ring-accent-cyan focus:ring-offset-dark-surface"
                                />
                                <span className="transition-colors group-hover:text-accent-cyan">
                                  {op}
                                </span>
                              </label>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Disclosure.Panel>
                  </div>
                )}
              </Disclosure>
            ))}
          </div>
        </aside>

        <div className="mt-0 flex flex-1 flex-col p-3 lg:mt-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border-dark-subtle pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold text-text-dark-primary lg:text-4xl">
                Nuestra Selección CyberChic
              </h2>
              <p className="mt-1 text-text-dark-secondary">
                {totalItems} productos disponibles (
                {todosLosProductos.filter((p) => p.capacidadProduccion.puedeSerFabricado).length}{' '}
                manufacturados + {promociones.length} promociones)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-grow sm:flex-grow-0">
                <input
                  type="text"
                  className="w-full rounded-md border border-border-dark-subtle bg-dark-surface px-3 py-2 pl-10 text-sm text-text-dark-primary outline-none transition-colors placeholder:text-text-dark-secondary/70 focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan sm:w-auto"
                  placeholder="Buscar delicias..."
                  value={inputValue}
                  onChange={handleSearchChange}
                />
                <FontAwesomeIcon
                  icon={faSearch}
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform text-text-dark-secondary/70"
                />
              </div>
              <div className="relative flex-grow sm:flex-grow-0">
                <label htmlFor="sortOrder" className="sr-only">
                  Ordenar por:
                </label>
                <select
                  id="sortOrder"
                  className="w-full appearance-none rounded-md border border-border-dark-subtle bg-dark-surface px-3 py-2 pr-8 text-sm text-text-dark-primary outline-none transition-colors focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan"
                  value={orden}
                  onChange={handleOrderChange}
                >
                  <option value="mas-vendidos">Más vendidos</option>
                  <option value="precio-asc">Precio: Menor a Mayor</option>
                  <option value="precio-desc">Precio: Mayor a Menor</option>
                  <option value="nombre-az">Nombre: A-Z</option>
                  <option value="nombre-za">Nombre: Z-A</option>
                </select>
                <ChevronUpIcon className="pointer-events-none absolute right-2 top-1/2 h-5 w-5 -translate-y-1/2 rotate-180 transform text-text-dark-secondary" />
              </div>
            </div>
          </div>

          {productosVisibles.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {productosVisibles.map((producto) => (
                  <ProductCard key={producto.id} producto={producto as any} />
                ))}
              </div>

              {/* Controles de paginación */}
              {totalPages > 1 && (
                <PaginationControls
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  itemsPerPage={ITEMS_PER_PAGE}
                  totalItems={totalItems}
                />
              )}
            </>
          ) : (
            <div className="py-12 text-center">
              <img
                src="/no-results.svg"
                alt="No hay productos"
                className="mx-auto mb-6 h-40 w-40 opacity-70"
              />
              <h3 className="mb-2 font-display text-2xl text-text-dark-primary">
                Sin Delicias CyberChic por Aquí
              </h3>
              <p className="mx-auto max-w-md text-text-dark-secondary">
                Parece que tu búsqueda no encontró resultados, o no hay productos que coincidan con
                los filtros seleccionados. ¡Intenta con otros términos o ajusta los filtros!
              </p>
            </div>
          )}
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
