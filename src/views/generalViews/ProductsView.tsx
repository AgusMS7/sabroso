import { useEffect, useState, useMemo } from 'react';
import { ArticuloManufacturado } from '../../Interfaces/ABM/ArticuloManufacturado';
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
import { PromocionService, PromocionDto } from '../../API/Services/PromocionService';
import { useCart } from '../../context/CarritoProvider';
import { useAuth0 } from '@auth0/auth0-react';
import { ShoppingCartIcon } from '@heroicons/react/24/outline';
import { InsumosVendiblesService, InsumoVendibleParaProducto } from '../../API/Services/InsumosVendiblesService';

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
  const promocionService = PromocionService.getInstance();
  const insumosVendiblesService = InsumosVendiblesService.getInstance();

  // Hooks para carrito y autenticación
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth0();

  // Filtros dinámicos basados en categorías del backend
  const filtrosGenericos = useMemo(() => [
    {
      nombre: 'Categoría',
      key: 'categoria',
      opciones: categorias.map(cat => cat.denominacion),
    },
    {
      nombre: 'Precio',
      key: 'precio',
      opciones: [], // Usado para inputs
    },
  ], [categorias]);

  // Función para cargar categorías desde el backend
  const getCategorias = async () => {
    console.log('📂 Iniciando carga de categorías...');
    console.log('🌐 URL de categorías:', `${backend_url}/categorias`);
    setLoadingCategorias(true);
    try {
      const res = await axios.get(`${backend_url}/categorias`);
      console.log('📋 Respuesta de categorías:', res.data);
      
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
      notify('Error al cargar categorías', 'error');
      setCategorias([]);
    } finally {
      setLoadingCategorias(false);
      console.log('🏁 Carga de categorías finalizada');
    }
  };

  // Función para cargar promociones
  const cargarPromociones = async () => {
    console.log('🎉 Iniciando carga de promociones...');
    setLoadingPromociones(true);
    try {
      console.log('📞 Llamando al servicio de promociones...');
      promocionService.getPromocionesParaProductos().subscribe({
        next: (promocionesData) => {
          console.log('✅ Promociones cargadas exitosamente:', promocionesData.length);
          setPromociones(promocionesData);
          setLoadingPromociones(false);
        },
        error: (error) => {
          console.error('❌ Error en observable de promociones:', error);
          setPromociones([]);
          setLoadingPromociones(false);
        }
      });
    } catch (error) {
      console.error('❌ Error general al cargar promociones:', error);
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
        }
      });
    } catch (error) {
      console.error('❌ Error general al cargar insumos vendibles:', error);
      setTodosLosInsumos([]);
    }
  };

  // Función para obtener productos (fallback a método básico)
  const cargarProductosConCapacidad = async () => {
    setLoading(true);
    
    try {
      console.log('🔄 Iniciando carga de productos...');
      
      // Intentar primero con el servicio de producción avanzado
      try {
        console.log('📊 Intentando servicio de producción avanzado...');
        const productosConCapacidad = await productionService.getAllWithProductionCapacity();
        
        if (productosConCapacidad && productosConCapacidad.length > 0) {
          console.log('✅ Productos cargados con capacidad de producción:', productosConCapacidad.length);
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
        const dataSources = [response.data.data, response.data.content, response.data.items, response.data.results];
        const foundArray = dataSources.find(Array.isArray);
        productos = foundArray || [];
      }
      
      console.log('📋 Productos obtenidos de la API:', productos.length);
      
      // Convertir a formato con capacidad de producción mock
      const productosConCapacidadMock = productos.map(producto => ({
        ...producto,
        capacidadProduccion: {
          articuloManufacturadoId: String(producto.id),
          nombre: producto.denominacion,
          maxProduccion: 100, // Mock: siempre disponible
          puedeSerFabricado: true, // Mock: siempre fabricable
          insumos: [],
          insumosLimitantes: [],
          mensaje: 'Disponible'
        }
      }));
      
      setTodosLosProductos(productosConCapacidadMock);
      console.log('✅ Productos procesados y guardados exitosamente');
      
    } catch (error) {
      console.error('❌ Error al cargar productos:', error);
      notify('Error al cargar productos', 'error');
      setTodosLosProductos([]);
    } finally {
      setLoading(false);
      console.log('🏁 Carga de productos finalizada');
    }
  };

  // Función para aplicar todos los filtros y paginación
  const aplicarFiltrosYPaginacion = () => {
    console.log('🔍 Aplicando filtros y paginación. Productos totales:', todosLosProductos.length, 'Insumos vendibles:', todosLosInsumos.length);
    
    // Combinar productos manufacturados e insumos vendibles
    let filtrados: ProductoUnificado[] = [];
    
    // Agregar productos manufacturados que se pueden fabricar
    const productosDisponibles = todosLosProductos.filter(p => p.capacidadProduccion.puedeSerFabricado);
    filtrados = [...productosDisponibles];
    
    // Agregar insumos vendibles (siempre disponibles para venta)
    filtrados = [...filtrados, ...todosLosInsumos];

    // Filtro por búsqueda de texto
    if (inputValue) {
      filtrados = filtrados.filter((product) =>
        (product?.denominacion || '').toLowerCase().includes(inputValue.toLowerCase())
      );
    }

    // Filtro por categoría
    if (filtros.categoria && filtros.categoria.length > 0) {
      filtrados = filtrados.filter(p => 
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
        filtrados = filtrados.sort((a, b) => (a.denominacion || '').localeCompare(b.denominacion || ''));
        break;
      case 'nombre-za':
        filtrados = filtrados.sort((a, b) => (b.denominacion || '').localeCompare(a.denominacion || ''));
        break;
      default:
        break;
    }

    // Calcular paginación
    const totalFiltrados = filtrados.length;
    const totalPaginasCalculadas = Math.ceil(totalFiltrados / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const productosPaginados = filtrados.slice(startIndex, endIndex);

    setProductosVisibles(productosPaginados);
    setTotalItems(totalFiltrados);
    setTotalPages(totalPaginasCalculadas);
    
    console.log('📊 Resultado de filtros:', {
      totalFiltrados,
      totalPaginasCalculadas,
      productosPaginados: productosPaginados.length,
      currentPage
    });
  };

  const toggleFiltro = (key: string, value: string) => {
    setFiltros((prev) => {
      const arr = prev[key] || [];
      if (arr.includes(value)) {
        return { ...prev, [key]: arr.filter((v) => v !== value) };
      } else {
        return { ...prev, [key]: [...arr, value] };
      }
    });
    setCurrentPage(1); // Resetear a primera página al cambiar filtros
  };

  const limpiarFiltros = () => {
    setFiltros({});
    setPrecioMin('');
    setPrecioMax('');
    setCurrentPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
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
    cargarInsumosVendibles(); // Cargar insumos vendibles
    getCategorias(); // Cargar categorías al montar el componente
    cargarPromociones(); // Cargar promociones al montar el componente
  }, []);

  useEffect(() => {
    if (filtro && categorias.length > 0) {
      const categoriaEncontrada = categorias.find(cat => cat.denominacion === filtro);
      if (categoriaEncontrada) {
        setFiltros(prev => ({ ...prev, categoria: [filtro] }));
      }
    }
  }, [filtro, categorias]);

  // Aplicar filtros y paginación cuando cambien las dependencias
  useEffect(() => {
    aplicarFiltrosYPaginacion();
  }, [todosLosProductos, todosLosInsumos, currentPage, inputValue, filtros, precioMin, precioMax, orden]);

  // Función para agregar promoción al carrito
  const handleAgregarPromocionAlCarrito = (promocion: PromocionDto) => {
    if (!isAuthenticated) {
      notify('Debes iniciar sesión para agregar promociones al carrito', 'warning');
      return;
    }

    if (!promocion.id) {
      notify('Error: Información de promoción incompleta', 'error');
      return;
    }

    // Verificar que la promoción tenga productos definidos (priorizar detalles sobre articulos)
    const productosPromocion = promocion.detalles && promocion.detalles.length > 0 
      ? promocion.detalles 
      : promocion.articulos;

    if (!productosPromocion || productosPromocion.length === 0) {
      console.error('❌ Promoción sin productos válidos:', { detalles: promocion.detalles, articulos: promocion.articulos });
      notify('Esta promoción no tiene productos definidos', 'error');
      return;
    }

    try {
      console.log('🛒 Agregando promoción expandida al carrito:', promocion);
      console.log('📦 Productos en promoción:', productosPromocion);
      console.log('🔍 Estructura COMPLETA de promoción:', JSON.stringify(promocion, null, 2));
      console.log('🔍 Estructura de detalles:', promocion.detalles);
      console.log('🔍 Estructura de articulos:', promocion.articulos);
      
      // Calcular precio total si se compraran los productos por separado
      let precioTotalIndividual = 0;
      
      if (promocion.detalles && promocion.detalles.length > 0) {
        // Usar detalles con cantidades específicas
        precioTotalIndividual = promocion.detalles.reduce((total: number, detalle: any) => {
          // El backend envía 'articuloManufacturado' en lugar de 'articulo'
          const articulo = detalle.articuloManufacturado || detalle.articulo;
          
          // Validar estructura del detalle
          if (!detalle || !articulo) {
            console.warn('⚠️ Detalle sin artículo válido en cálculo de precio:', detalle);
            return total;
          }
          const precioUnitario = articulo.precioVenta || 0;
          const cantidad = detalle.cantidad || 1;
          console.log(`💰 Precio cálculo - Artículo: ${articulo.denominacion}, Precio: ${precioUnitario}, Cantidad: ${cantidad}`);
          return total + (precioUnitario * cantidad);
        }, 0);
      } else if (promocion.articulos && promocion.articulos.length > 0) {
        // Fallback a estructura retrocompatible
        precioTotalIndividual = promocion.articulos.reduce((total, articulo) => {
          // Validar estructura del artículo
          if (!articulo) {
            console.warn('⚠️ Artículo inválido en cálculo de precio:', articulo);
            return total;
          }
          return total + (articulo.precioVenta || 0);
        }, 0);
      }
      
      const precioPromocional = promocion.precioPromocional || 0;
      const descuento = precioTotalIndividual - precioPromocional;
      
      console.log('💰 Cálculo de promoción:', {
        precioIndividual: precioTotalIndividual,
        precioPromocional: precioPromocional,
        descuento: descuento,
        tieneDetalles: !!(promocion.detalles && promocion.detalles.length > 0)
      });

      // 1. Primero agregar todos los productos individuales de la promoción
      let productosAgregadosExitosamente = 0;
      
      console.log('🔄 INICIANDO PROCESO DE AGREGAR PRODUCTOS INDIVIDUALES...');
      console.log('📊 ¿Tiene detalles?', !!(promocion.detalles && promocion.detalles.length > 0));
      console.log('📊 ¿Tiene articulos?', !!(promocion.articulos && promocion.articulos.length > 0));
      
      if (promocion.detalles && promocion.detalles.length > 0) {
        console.log(`📦 PROCESANDO ${promocion.detalles.length} DETALLES...`);
        // Usar detalles con cantidades específicas
        promocion.detalles.forEach((detalle, index) => {
          console.log(`🔍 DETALLE ${index + 1}:`, JSON.stringify(detalle, null, 2));
          // El backend envía 'articuloManufacturado' en lugar de 'articulo'
          const articulo = detalle.articuloManufacturado || detalle.articulo;
          console.log(`🔍 ARTÍCULO EXTRAÍDO:`, JSON.stringify(articulo, null, 2));
          
          // Validar que el detalle tenga la estructura esperada
          // Revisar si el artículo tiene id directamente o si está anidado
          const articuloId = articulo?.id || (articulo as any)?.articuloManufacturado?.id;
          console.log(`🔍 ID DEL ARTÍCULO:`, articuloId);
          
          if (!articulo || !articuloId) {
            console.error('❌ Detalle sin artículo válido:', detalle);
            console.error('❌ Estructura del artículo:', articulo);
            return;
          }
          
          const detallePedidoProducto = {
            idArticuloManufacturado: String(articuloId),
            cantidad: detalle.cantidad || 1, // Usar cantidad específica del detalle
            producto: articulo as any
          };
          
          console.log(`📤 ENVIANDO A CARRITO:`, JSON.stringify(detallePedidoProducto, null, 2));
          addToCart(detallePedidoProducto);
          productosAgregadosExitosamente++;
          console.log(`✅ Producto agregado: ${articulo.denominacion} (cantidad: ${detalle.cantidad}, precio: $${articulo.precioVenta})`);
        });
      } else if (promocion.articulos) {
        console.log(`📦 PROCESANDO ${promocion.articulos.length} ARTÍCULOS (RETROCOMPATIBLE)...`);
        // Fallback a estructura retrocompatible
        promocion.articulos.forEach((articulo, index) => {
          console.log(`🔍 ARTÍCULO ${index + 1}:`, JSON.stringify(articulo, null, 2));
          // Validar que el artículo tenga la estructura esperada
          if (!articulo || !articulo.id) {
            console.error('❌ Artículo sin ID válido:', articulo);
            return;
          }
          
          const detallePedidoProducto = {
            idArticuloManufacturado: String(articulo.id),
            cantidad: 1, // Cantidad por defecto para retrocompatibilidad
            producto: articulo as any
          };
          
          console.log(`📤 ENVIANDO A CARRITO (retrocompatible):`, JSON.stringify(detallePedidoProducto, null, 2));
          addToCart(detallePedidoProducto);
          productosAgregadosExitosamente++;
          console.log(`✅ Producto agregado (retrocompatible): ${articulo.denominacion} (cantidad: 1, precio: $${articulo.precioVenta})`);
        });
      } else {
        console.log('❌ NO HAY NI DETALLES NI ARTÍCULOS EN LA PROMOCIÓN');
      }

      // 2. Verificar que al menos se agregó un producto
      console.log(`📊 RESUMEN: ${productosAgregadosExitosamente} productos agregados exitosamente`);
      if (productosAgregadosExitosamente === 0) {
        notify('No se pudieron agregar productos de esta promoción. Verifica la información.', 'error');
        return;
      }

      // 3. Agregar UN SOLO descuento total al final (no uno por producto)
      if (descuento > 0) {
        const detalleDescuento = {
          idArticuloManufacturado: `descuento-promo-${promocion.id}`,
          cantidad: 1,
          esDescuentoPromocion: true,
          promocion: promocion,
          precioUnitario: -descuento, // Precio negativo para el descuento total
          producto: {
            id: `descuento-promo-${promocion.id}`,
            denominacion: `🎉 Descuento: ${promocion.denominacion}`,
            descripcion: `Ahorro total por promoción`,
            precioVenta: -descuento,
            urlImagen: '/discount-icon.png',
            // Propiedades requeridas pero no relevantes para descuentos
            fechaAlta: '',
            fechaBaja: '',
            activo: true,
            categoria: null,
            detalles: [],
            imagenes: [],
            tiempoEstimadoCocina: 0
          }
        };
        
        addToCart(detalleDescuento as any);
        console.log(`💸 Descuento total agregado: -$${descuento} (${precioTotalIndividual} - ${precioPromocional})`);
      }
      
      notify(`¡Promoción "${promocion.denominacion}" agregada! Ahorro: $${descuento.toFixed(2)}`, 'success');
      console.log('✅ Promoción expandida agregada exitosamente al carrito');
      
    } catch (error) {
      console.error('❌ Error al agregar promoción:', error);
      notify('Error al agregar promoción al carrito', 'error');
    }
  };

  return loading ? (
    <div className="flex justify-center items-center min-h-[calc(100vh-200px)] bg-dark-primary">
      <MoonLoader size={100} color="#00E0FF" />
    </div>
  ) : (
    <div className="page-container bg-dark-primary pb-6 font-body">
      <div className="mx-auto max-w-screen-2xl overflow-hidden md:px-8 flex flex-col lg:flex-row gap-6">
        <aside className="w-full lg:w-72 lg:min-w-[250px] lg:max-w-xs bg-dark-surface rounded-xl shadow-card-dark p-6 mt-8 h-fit self-start">
          <h3 className="text-2xl font-display font-bold mb-5 text-text-dark-primary border-b border-border-dark-subtle pb-3">Filtros</h3>
          
          {/* Filtros activos */}
          {(Object.values(filtros).some(arr => arr.length > 0) || precioMin || precioMax) && (
            <div className="mb-4 border-b border-border-dark-subtle pb-4">
              <h4 className="text-sm font-semibold text-text-dark-secondary mb-2">Activos:</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(filtros).flatMap(([key, values]) =>
                  values.map((val) => (
                    <span key={key+val} className="inline-flex items-center gap-1.5 bg-accent-cyan/20 text-accent-cyan px-2.5 py-1 rounded-full text-xs font-semibold">
                      {val}
                      <button onClick={() => toggleFiltro(key, val)} className="hover:text-accent-cyan-hover"><XMarkIcon className="w-4 h-4" /></button>
                    </span>
                  ))
                )}
                {(precioMin || precioMax) && (
                  <span className="inline-flex items-center gap-1.5 bg-accent-magenta/20 text-accent-magenta px-2.5 py-1 rounded-full text-xs font-semibold">
                    Precio: {precioMin && `$${precioMin}`} {precioMax && `- $${precioMax}`}
                    <button onClick={() => { setPrecioMin(''); setPrecioMax(''); }} className="hover:text-accent-magenta-hover"><XMarkIcon className="w-4 h-4" /></button>
                  </span>
                )}
                <button className="ml-auto text-xs text-accent-magenta hover:text-accent-magenta-hover underline font-semibold" onClick={limpiarFiltros}>Limpiar Filtros</button>
              </div>
            </div>
          )}
          
          <div className="space-y-4">
            {filtrosGenericos.map((filtroItem) => (
              <Disclosure key={filtroItem.key} defaultOpen>
                {({ open }) => (
                  <div className="border-b border-border-dark-subtle pb-3 last:border-b-0">
                    <Disclosure.Button className="flex w-full justify-between items-center rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-text-dark-primary hover:bg-dark-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan/70 transition-colors">
                      <span>{filtroItem.nombre}</span>
                      <ChevronUpIcon className={`h-5 w-5 text-text-dark-secondary transition-transform duration-200 ${open ? '' : 'rotate-180'}`} />
                    </Disclosure.Button>
                    <Disclosure.Panel className="px-3 pt-3 pb-1 text-sm text-text-dark-secondary">
                      {filtroItem.key === 'precio' ? (
                        <div className="flex gap-2 items-center">
                          <input
                            type="number"
                            placeholder="Mín"
                            className="w-full rounded-md border border-border-dark-subtle bg-dark-primary px-2.5 py-1.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/70 focus:ring-1 focus:ring-accent-cyan focus:border-accent-cyan outline-none transition-colors"
                            value={precioMin}
                            onChange={e => setPrecioMin(e.target.value)}
                          />
                          <span className="text-text-dark-secondary">-</span>
                          <input
                            type="number"
                            placeholder="Máx"
                            className="w-full rounded-md border border-border-dark-subtle bg-dark-primary px-2.5 py-1.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/70 focus:ring-1 focus:ring-accent-cyan focus:border-accent-cyan outline-none transition-colors"
                            value={precioMax}
                            onChange={e => setPrecioMax(e.target.value)}
                          />
                        </div>
                      ) : (
                        <ul className="flex flex-col gap-2.5">
                          {filtroItem.opciones.map((op) => (
                            <li key={op}>
                              <label className="flex items-center gap-2.5 cursor-pointer group">
                                <input
                                  type="checkbox"
                                  checked={filtros[filtroItem.key]?.includes(op) || false}
                                  onChange={() => toggleFiltro(filtroItem.key, op)}
                                  className="h-4 w-4 rounded border-border-dark-subtle text-accent-cyan bg-dark-primary focus:ring-accent-cyan focus:ring-offset-dark-surface transition-colors"
                                />
                                <span className="group-hover:text-accent-cyan transition-colors">{op}</span>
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
        
        <div className="flex-1 flex flex-col p-3 mt-0 lg:mt-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center mb-6 pb-4 border-b border-border-dark-subtle">
            <div>
              <h2 className="text-3xl lg:text-4xl font-display font-bold text-text-dark-primary">
                Nuestra Selección CyberChic
              </h2>
              <p className="text-text-dark-secondary mt-1">
                {totalItems} productos disponibles ({todosLosProductos.filter(p => p.capacidadProduccion.puedeSerFabricado).length} manufacturados + {todosLosInsumos.length} productos directos)
              </p>
            </div>
            <div className="flex gap-3 items-center flex-wrap">
              <div className="relative flex-grow sm:flex-grow-0">
                <input
                  type="text"
                  className="w-full rounded-md border border-border-dark-subtle bg-dark-surface px-3 py-2 pl-10 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/70 focus:ring-1 focus:ring-accent-cyan focus:border-accent-cyan outline-none transition-colors sm:w-auto"
                  placeholder="Buscar delicias..."
                  value={inputValue}
                  onChange={handleSearchChange}
                />
                <FontAwesomeIcon
                  icon={faSearch}
                  className="absolute top-1/2 left-3 transform -translate-y-1/2 text-text-dark-secondary/70 h-4 w-4"
                />
              </div>
              <div className="relative flex-grow sm:flex-grow-0">
                <label htmlFor="sortOrder" className="sr-only">Ordenar por:</label>
                <select
                  id="sortOrder"
                  className="w-full appearance-none rounded-md border border-border-dark-subtle bg-dark-surface px-3 py-2 text-sm text-text-dark-primary focus:ring-1 focus:ring-accent-cyan focus:border-accent-cyan outline-none transition-colors pr-8"
                  value={orden}
                  onChange={handleOrderChange}
                >
                  <option value="mas-vendidos">Más vendidos</option>
                  <option value="precio-asc">Precio: Menor a Mayor</option>
                  <option value="precio-desc">Precio: Mayor a Menor</option>
                  <option value="nombre-az">Nombre: A-Z</option>
                  <option value="nombre-za">Nombre: Z-A</option>
                </select>
                <ChevronUpIcon className="h-5 w-5 text-text-dark-secondary absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none rotate-180" />
              </div>
            </div>
          </div>

          {/* Sección de Promociones */}
          {!loadingPromociones && promociones.length > 0 && (
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-text-dark-primary mb-4">
                🎉 Promociones Especiales
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                {promociones.slice(0, 6).map((promocion) => (
                  <div
                    key={promocion.id}
                    className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded-xl p-4 transition-all duration-300 hover:shadow-lg"
                  >
                    <h4 className="text-lg font-bold text-text-dark-primary mb-2">
                      {promocion.denominacion}
                    </h4>
                    {promocion.descripcion && (
                      <p className="text-sm text-text-dark-secondary mb-3">
                        {promocion.descripcion}
                      </p>
                    )}
                    {promocion.precioPromocional && (
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xl font-bold text-green-400">
                          ${promocion.precioPromocional.toFixed(2)}
                        </span>
                        <span className="bg-green-500/20 text-green-400 px-2 py-1 rounded text-xs font-semibold">
                          Oferta Especial
                        </span>
                      </div>
                    )}
                    {promocion.articulos && promocion.articulos.length > 0 && (
                      <div className="text-xs text-text-dark-secondary">
                        <span className="font-medium">Incluye: </span>
                        {promocion.articulos.slice(0, 2).map((articulo, index) => (
                          <span key={index}>
                            {articulo.denominacion}
                            {index < Math.min(promocion.articulos?.length || 0, 2) - 1 ? ', ' : ''}
                          </span>
                        ))}
                        {(promocion.articulos?.length || 0) > 2 && (
                          <span> y más...</span>
                        )}
                      </div>
                    )}

                    {/* Botón agregar al carrito */}
                    <button
                      onClick={() => handleAgregarPromocionAlCarrito(promocion)}
                      disabled={!isAuthenticated}
                      className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm transition-all duration-300 mt-4 ${
                        isAuthenticated
                          ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:from-green-600 hover:to-emerald-600 shadow-lg hover:shadow-xl hover:shadow-green-200/50 transform hover:-translate-y-1 active:scale-95'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                      }`}
                    >
                      <ShoppingCartIcon className="h-4 w-4" />
                      <span>
                        {isAuthenticated ? 'Agregar promoción' : 'Inicia sesión'}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loadingPromociones && (
            <div className="mb-8">
              <div className="flex items-center justify-center p-6 bg-dark-surface rounded-xl">
                <MoonLoader color="#00d4ff" size={30} />
                <span className="ml-3 text-text-dark-secondary">Cargando promociones...</span>
              </div>
            </div>
          )}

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
            <div className="text-center py-12">
              <img src="/no-results.svg" alt="No hay productos" className="mx-auto mb-6 h-40 w-40 opacity-70" />
              <h3 className="text-2xl font-display text-text-dark-primary mb-2">
                Sin Delicias CyberChic por Aquí
              </h3>
              <p className="text-text-dark-secondary max-w-md mx-auto">
                Parece que tu búsqueda no encontró resultados, o no hay productos que coincidan con los filtros seleccionados. ¡Intenta con otros términos o ajusta los filtros!
              </p>
            </div>
          )}
        </div>
      </div>
      <ToastAlert />
    </div>
  );
};
