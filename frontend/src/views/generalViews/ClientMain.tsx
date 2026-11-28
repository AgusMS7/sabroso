import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faUtensils, faTruck, faHeart, faArrowDown, faGift, faBolt, faFire } from '@fortawesome/free-solid-svg-icons';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { categoriaService } from '../../API/Services/CategoriaService';
import { CategoriaDto } from '../../API/Types/categoria.types';
import { useSucursal } from '../../context/SucursalProvider';
import { notify } from '../../components/Toast/ToastAlert';

interface HeroSlide {
  id: string | number;
  image: string;
  title: string;
  subtitle: string;
  isIntro?: boolean;
  isPromocion?: boolean;
  isComingSoon?: boolean;
  isQuality?: boolean;
  icon?: typeof faFire;
  tipoPromocion?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  activa?: boolean;
  precios?: {
    porcentajeDescuento: number;
    precioOriginal: number;
    precioPromocional: number;
    ahorro: number;
  };
  detalles?: unknown[];
}

export const ClientMain = () => {
  const { sucursalActiva } = useSucursal();
  const [scrollPosition, setScrollPosition] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [promociones, setPromociones] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<CategoriaDto[]>([]);
  const [loading, setLoading] = useState(true);

  // Función para cargar promociones activas
  const cargarPromociones = async () => {
    if (!sucursalActiva) {
      console.log('⏳ No hay sucursal activa, esperando...');
      return;
    }

    try {
      console.log('🔍 ClientMain: Cargando promociones para carrusel...', {
        sucursalId: sucursalActiva.id,
        sucursalNombre: sucursalActiva.nombre
      });

      // Primero intentar con el endpoint de promociones como productos
      try {
        const promocionesData = await PromocionService.getPromocionesComoProductos(sucursalActiva.id);
        console.log('📋 ClientMain: Promociones como productos encontradas:', promocionesData);
        console.log('📋 ClientMain: Detalle primera promoción:', promocionesData[0]);
        setPromociones(promocionesData);
        console.log('✅ ClientMain: Promociones cargadas exitosamente:', promocionesData.length);
        return;
      } catch (productosError) {
        console.warn('⚠️ Endpoint /productos no disponible, usando promociones vigentes:', productosError);
      }

      // Fallback: usar promociones vigentes y filtrar por sucursal
      const promocionesVigentes = await PromocionService.getPromocionesVigentes({ sucursalId: sucursalActiva.id });
      console.log('📋 Promociones vigentes encontradas:', promocionesVigentes);

      // Convertir a formato esperado por el carrusel
      const promocionesParaCarrusel = promocionesVigentes.map(promocion => ({
        id: promocion.id,
        denominacion: promocion.denominacion,
        descripcion: promocion.descripcion,
        precio: promocion.precioPromocional || 0,
        precioOriginal: 0, // Se calculará en el carrusel
        urlImagen: promocion.urlImagen,
        tipo: promocion.tipoPromocion,
        tipoPromocion: promocion.tipoPromocion, // Agregar explícitamente
        activa: promocion.activa,
        vigencia: {
          fechaDesde: promocion.fechaDesde,
          fechaHasta: promocion.fechaHasta,
        },
        detalles: promocion.detalles || []
      }));

      setPromociones(promocionesParaCarrusel);
      console.log('✅ Promociones vigentes cargadas exitosamente:', promocionesParaCarrusel.length);
    } catch (error) {
      console.error('❌ Error al cargar promociones:', error);
      // No mostrar error al usuario para evitar spam, usar fallback
      setPromociones([]);
    }
  };

  // Función para cargar categorías
  const cargarCategorias = async () => {
    try {
      const categoriasData = await categoriaService.getCategorias();
      setCategorias(categoriasData);
    } catch (error) {
      console.error('Error al cargar categorías:', error);
      notify('Error al cargar categorías', 'error');
    }
  };

  // Cargar datos solo cuando hay sucursal activa
  useEffect(() => {
    if (!sucursalActiva) {
      // Si no hay sucursal activa, mantener loading state
      setLoading(true);
      return;
    }

    const cargarDatos = async () => {
      setLoading(true);
      await Promise.all([cargarPromociones(), cargarCategorias()]);
      setLoading(false);
    };
    cargarDatos();
  }, [sucursalActiva]); // Dependencia en sucursalActiva

  // Función para extraer precios de PromocionProductoDto o promociones normales
  const calcularPreciosPromocion = (promocion: any) => {
    // Si viene del endpoint /productos (PromocionProductoDto)
    if (promocion.precioOriginal !== undefined && promocion.precio !== undefined) {
      const precioOriginal = Number(promocion.precioOriginal) || 0;
      const tipoPromocion = promocion.tipoPromocion || promocion.tipo;
      let precioFinal = Number(promocion.precio) || 0;
      let ahorro = 0;
      let porcentajeDescuento = 0;

      // Verificar si el precio necesita ser recalculado para tipo DESCUENTO
      if (tipoPromocion === 'DESCUENTO' && precioFinal <= 100 && precioFinal > 0) {
        // El precio es en realidad un porcentaje, recalcular
        porcentajeDescuento = precioFinal;
        ahorro = precioOriginal * (porcentajeDescuento / 100);
        precioFinal = Math.max(0, precioOriginal - ahorro);
      } else if (tipoPromocion === 'PRECIO_FIJO') {
        // Para precio fijo, calcular ahorro
        ahorro = Math.max(0, precioOriginal - precioFinal);
        porcentajeDescuento = precioOriginal > 0 ? Math.round((ahorro / precioOriginal) * 100) : 0;
      } else {
        // Usar datos que vienen calculados
        ahorro = Number(promocion.descuento?.ahorro) || Math.max(0, precioOriginal - precioFinal);
        porcentajeDescuento = Number(promocion.descuento?.porcentaje) ||
          (precioOriginal > 0 ? Math.round((ahorro / precioOriginal) * 100) : 0);
      }

      return {
        precioOriginal: precioOriginal,
        precioPromocional: precioFinal,
        ahorro: ahorro,
        porcentajeDescuento: porcentajeDescuento
      };
    }

    // Si viene del fallback (promociones normales), calcular precios
    const detalles = promocion.detalles || [];
    const precioOriginalCalculado = detalles.reduce((total: number, detalle: any) => {
      let precioVenta = 0;
      let cantidad = Number(detalle.cantidad) || 1;

      // Manejar diferentes estructuras de datos
      if (detalle.precioUnitario) {
        // Estructura desde PromocionProductoDto
        precioVenta = Number(detalle.precioUnitario) || 0;
      } else if (detalle.articuloManufacturado?.precioVenta) {
        // Estructura desde promociones vigentes
        precioVenta = Number(detalle.articuloManufacturado.precioVenta) || 0;
      } else if (detalle.articulo && typeof detalle.articulo === 'object' && detalle.articulo.precioVenta) {
        // Otra estructura posible
        precioVenta = Number(detalle.articulo.precioVenta) || 0;
      }

      return total + (precioVenta * cantidad);
    }, 0);

    // Calcular precio final según el tipo de promoción
    let precioPromocionalFinal = 0;
    let ahorro = 0;
    let porcentajeDescuento = 0;

    const valorPromocion = Number(promocion.precioPromocional) || 0;
    const tipoPromocion = promocion.tipoPromocion || promocion.tipo; // Usar tipo como fallback

    if (tipoPromocion === 'PRECIO_FIJO') {
      // Precio fijo: precioPromocional es el precio final
      precioPromocionalFinal = valorPromocion > 0 ? valorPromocion : precioOriginalCalculado;
      ahorro = Math.max(0, precioOriginalCalculado - precioPromocionalFinal);
      porcentajeDescuento = precioOriginalCalculado > 0
        ? Math.round((ahorro / precioOriginalCalculado) * 100)
        : 0;
    } else if (tipoPromocion === 'DESCUENTO') {
      // Descuento porcentual: precioPromocional es el porcentaje
      const descuentoPorcentaje = Math.min(100, Math.max(0, valorPromocion));
      porcentajeDescuento = descuentoPorcentaje;
      ahorro = precioOriginalCalculado * (descuentoPorcentaje / 100);
      precioPromocionalFinal = Math.max(0, precioOriginalCalculado - ahorro);
    } else {
      // Fallback: si no hay tipo definido, usar precio original
      precioPromocionalFinal = precioOriginalCalculado;
      porcentajeDescuento = 0;
      ahorro = 0;
    }

    return {
      precioOriginal: precioOriginalCalculado,
      precioPromocional: precioPromocionalFinal,
      ahorro: ahorro,
      porcentajeDescuento: porcentajeDescuento
    };
  };

  // Preparar slides dinámicos con pantalla de introducción + promociones
  const heroSlides = React.useMemo<HeroSlide[]>(() => {
    const introSlide = {
      id: "intro-promociones",
      image: "/burgasMain.jpg",
      title: "OFERTAS ESPECIALES",
      subtitle: "Los mejores precios te están esperando",
      isIntro: true,
      icon: faFire
    };

    if (promociones.length > 0) {
      const promocionSlides = promociones.map(promocion => {
        const precios = calcularPreciosPromocion(promocion);

        return {
          id: promocion.id,
          image: promocion.urlImagen || "/placeholder-promocion.svg",
          title: promocion.denominacion.toUpperCase(),
          subtitle: promocion.descripcion || "Promoción especial",
          tipoPromocion: promocion.tipoPromocion || promocion.tipo, // Verificar ambos campos
          fechaDesde: promocion.vigencia?.fechaDesde,
          fechaHasta: promocion.vigencia?.fechaHasta,
          activa: promocion.activa,
          isPromocion: true,
          icon: faGift,
          precios: precios,
          detalles: promocion.detalles || []
        };
      });
      
      return [introSlide, ...promocionSlides];
    } else {
      // Si no hay promociones, mostrar slides informativos
      return [
        introSlide,
        { 
          id: "coming-soon", 
          image: "/pizza2.jpg", 
          title: "PRÓXIMAMENTE", 
          subtitle: "Nuevas promociones increíbles",
          isComingSoon: true,
          icon: faHeart 
        },
        { 
          id: "quality", 
          image: "/panchos.jpg", 
          title: "CALIDAD PREMIUM", 
          subtitle: "Siempre los mejores ingredientes",
          isQuality: true,
          icon: faUtensils 
        }
      ];
    }
  }, [promociones]);

  // Efecto para manejar el desplazamiento y crear animaciones
  useEffect(() => {
    const handleScroll = () => {
      setScrollPosition(window.scrollY);
      
      // Detectar si el Hero está visible
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect();
        setIsVisible(rect.top >= -rect.height / 2 && rect.bottom >= 0);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  // Efecto para cambiar automáticamente entre diapositivas
  useEffect(() => {
    if (heroSlides.length === 0) return;

    const interval = setInterval(() => {
      setActiveIndex(prev => (prev + 1) % heroSlides.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [heroSlides.length]);

  // Función para obtener el ícono según el tipo de promoción
  
  return (
    <div className="page-container flex w-full flex-col">
      {/* Hero Section con Carrusel Comercial Rediseñado */}
      <section 
        ref={heroRef} 
        className="relative min-h-screen flex items-center overflow-hidden bg-dark-primary"
        style={{ height: '100vh' }}
      >
        {/* Carrusel de fondos con transición suave */}
        {heroSlides.map((slide, index) => (
          <div 
            key={slide.id || index}
            className="absolute inset-0 z-0 overflow-hidden transition-opacity duration-1500"
            style={{ 
              opacity: activeIndex === index ? 1 : 0,
              zIndex: activeIndex === index ? 1 : 0
            }}
          >
            <div 
              className="absolute inset-0 transition-transform duration-10000 ease-out"
              style={{
                transform: `scale(${activeIndex === index ? (1 + scrollPosition * 0.0002) : 1.03})`,
                willChange: 'transform'
              }}
            >
              <img
                src={slide.image}
                loading={index === 0 ? "eager" : "lazy"}
                alt={`Sabroso - ${slide.title}`}
                className="h-full w-full object-cover object-center"
              />
              
              {/* Overlay más dramático para mayor contraste */}
              <div className="absolute inset-0 bg-gradient-to-r from-dark-primary/95 via-dark-primary/80 to-dark-primary/60"></div>
              <div className="absolute inset-0 bg-gradient-to-t from-dark-primary/90 via-transparent to-transparent"></div>
            </div>
          </div>
        ))}
        
        {/* Contenido principal rediseñado */}
        <div className="relative z-10 w-full h-full flex items-center">
          <div className="container mx-auto px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-8 items-center min-h-[80vh]">
              
              {/* Columna principal del contenido */}
              <div className="lg:col-span-7 xl:col-span-6">
                {heroSlides.map((slide, index) => (
                  <div
                    key={slide.id || index}
                    className="transition-all duration-700"
                    style={{
                      opacity: activeIndex === index ? 1 : 0,
                      transform: `translateX(${activeIndex === index ? 0 : -30}px)`,
                      position: activeIndex === index ? 'relative' : 'absolute',
                      top: activeIndex === index ? 'auto' : 0,
                      left: activeIndex === index ? 'auto' : 0,
                      right: activeIndex === index ? 'auto' : 0,
                    }}
                  >
                    {slide.isIntro ? (
                      // Pantalla de introducción mejorada
                      <div className="space-y-8">
                        <div className="space-y-4">
                          <div className="inline-flex items-center gap-2 bg-accent-magenta/20 px-4 py-2 rounded-full">
                            <FontAwesomeIcon icon={faFire} className="text-accent-magenta animate-pulse" />
                            <span className="text-accent-magenta font-bold text-sm uppercase tracking-wide">
                              Ofertas Limitadas
                            </span>
                          </div>
                          
                          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-none">
                            <span className="block text-accent-cyan mb-2">SABROSO</span>
                            <span className="block text-accent-magenta">{slide.title}</span>
                          </h1>
                          
                          <p className="text-xl md:text-2xl text-gray-300 max-w-lg">
                            {slide.subtitle}
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-4 text-accent-cyan">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 bg-accent-cyan rounded-full animate-pulse"></div>
                            <div className="w-2 h-2 bg-accent-cyan rounded-full animate-pulse" style={{animationDelay: '0.3s'}}></div>
                            <div className="w-2 h-2 bg-accent-cyan rounded-full animate-pulse" style={{animationDelay: '0.6s'}}></div>
                          </div>
                          <span className="text-lg font-medium">Descubre nuestras ofertas</span>
                        </div>
                      </div>
                    ) : slide.isPromocion ? (
                      // Slide de promoción completamente rediseñado
                      <div className="space-y-8">
                        <div className="space-y-6">
                          <div className="inline-flex items-center gap-2 bg-green-500/20 px-4 py-2 rounded-full">
                            <FontAwesomeIcon icon={faBolt} className="text-green-400" />
                            <span className="text-green-400 font-bold text-sm uppercase tracking-wide">
                              Oferta Especial
                            </span>
                          </div>
                          
                          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight">
                            {slide.title}
                          </h1>
                          
                          <p className="text-lg md:text-xl text-gray-300 max-w-2xl">
                            {slide.subtitle}
                          </p>
                        </div>
                      </div>
                    ) : slide.isComingSoon ? (
                      // Slide de próximamente mejorado
                      <div className="space-y-8">
                        <div className="space-y-4">
                          <div className="inline-flex items-center gap-2 bg-accent-cyan/20 px-4 py-2 rounded-full">
                            <FontAwesomeIcon icon={faHeart} className="text-accent-cyan animate-pulse" />
                            <span className="text-accent-cyan font-bold text-sm uppercase tracking-wide">
                              Muy Pronto
                            </span>
                          </div>
                          
                          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-none">
                            <span className="block text-accent-magenta">{slide.title}</span>
                          </h1>
                          
                          <p className="text-xl md:text-2xl text-gray-300 max-w-lg">
                            {slide.subtitle}
                          </p>
                        </div>
                      </div>
                    ) : (
                      // Slide de calidad mejorado
                      <div className="space-y-8">
                        <div className="space-y-4">
                          <div className="inline-flex items-center gap-2 bg-accent-cyan/20 px-4 py-2 rounded-full">
                            <FontAwesomeIcon icon={faUtensils} className="text-accent-cyan" />
                            <span className="text-accent-cyan font-bold text-sm uppercase tracking-wide">
                              Excelencia
                            </span>
                          </div>
                          
                          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-none">
                            <span className="block mb-2">SABROSO</span>
                            <span className="block text-accent-cyan">{slide.title}</span>
                          </h1>
                          
                          <p className="text-xl md:text-2xl text-gray-300 max-w-lg">
                            {slide.subtitle}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                
                {/* Botones de acción mejorados */}
                <div className="mt-12 flex flex-col sm:flex-row gap-4">
                  {heroSlides[activeIndex]?.isPromocion ? (
                    <>
                      <Link
                        to="/Productos"
                        className="group relative overflow-hidden bg-accent-magenta hover:bg-accent-magenta/90 text-white px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 transform hover:scale-105 hover:shadow-xl flex items-center justify-center gap-3"
                      >
                        <FontAwesomeIcon icon={faBolt} className="group-hover:animate-pulse" />
                        <span>¡Ordenar Ahora!</span>
                        <FontAwesomeIcon 
                          icon={faArrowRight} 
                          className="transition-transform duration-300 group-hover:translate-x-2" 
                        />
                      </Link>
                      <Link
                        to="/Productos"
                        className="group relative overflow-hidden border-2 border-accent-cyan text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-3"
                      >
                        <span>Ver Menú Completo</span>
                      </Link>
                    </>
                  ) : (
                    <Link
                      to="/Productos"
                      className="group relative overflow-hidden bg-accent-cyan hover:bg-accent-cyan/90 text-dark-primary px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 transform hover:scale-105 hover:shadow-xl flex items-center justify-center gap-3"
                    >
                      <span>Explorar Productos</span>
                      <FontAwesomeIcon 
                        icon={faArrowRight} 
                        className="transition-transform duration-300 group-hover:translate-x-2" 
                      />
                    </Link>
                  )}
                </div>
              </div>
              
              {/* Columna de precio (solo para promociones) */}
              {heroSlides[activeIndex]?.isPromocion && (
                <div className="lg:col-span-5 xl:col-span-6 flex justify-center lg:justify-end">
                  <div
                    className="transition-all duration-700"
                    style={{
                      opacity: activeIndex < heroSlides.length && heroSlides[activeIndex]?.isPromocion ? 1 : 0,
                      transform: `translateX(${activeIndex < heroSlides.length && heroSlides[activeIndex]?.isPromocion ? 0 : 30}px)`,
                    }}
                  >
                    {heroSlides[activeIndex] && heroSlides[activeIndex].precios && (
                      <div className="bg-dark-surface/90 backdrop-blur-xl rounded-2xl p-8 border border-accent-cyan/30 shadow-2xl max-w-md">
                        {/* Badge de descuento */}
                        {heroSlides[activeIndex].precios.porcentajeDescuento > 0 && (
                          <div className="absolute -top-4 -right-4 bg-accent-magenta text-white rounded-full w-16 h-16 flex items-center justify-center font-bold text-lg shadow-lg">
                            -{heroSlides[activeIndex].precios.porcentajeDescuento}%
                          </div>
                        )}
                        
                        <div className="text-center space-y-6">
                          <div>
                            <p className="text-gray-400 text-sm uppercase tracking-wide mb-2">Precio Normal</p>
                            <p className="text-gray-500 text-2xl font-bold line-through">
                              ${heroSlides[activeIndex].precios.precioOriginal.toFixed(2)}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-accent-cyan text-sm uppercase tracking-wide mb-2">Precio Promocional</p>
                            <p className="text-accent-cyan text-4xl md:text-5xl font-bold">
                              ${heroSlides[activeIndex].precios.precioPromocional.toFixed(2)}
                            </p>
                          </div>
                          
                          {heroSlides[activeIndex].precios.ahorro > 0 && (
                            <div className="bg-green-500/20 rounded-xl p-4 border border-green-500/30">
                              <p className="text-green-400 font-bold text-lg">
                                ¡Ahorras ${heroSlides[activeIndex].precios.ahorro.toFixed(2)}!
                              </p>
                            </div>
                          )}
                          
                          {/* Productos incluidos */}
                          {heroSlides[activeIndex].detalles && heroSlides[activeIndex].detalles.length > 0 && (
                            <div className="border-t border-gray-600 pt-6">
                              <p className="text-gray-400 text-sm uppercase tracking-wide mb-3">Incluye:</p>
                              <div className="space-y-2">
                                {heroSlides[activeIndex].detalles.slice(0, 3).map((detalle: any, idx: number) => {
                                  // Debug para entender la estructura de datos
                                  console.log('🔍 Carrusel - Detalle estructura:', detalle);

                                  // Manejar diferentes estructuras de datos del backend
                                  let nombreProducto = '';
                                  let precioUnitario = 0;
                                  let cantidad = detalle.cantidad || 1;

                                  // Estructura desde PromocionProductoDto (endpoint /productos)
                                  if (detalle.articulo && detalle.precioUnitario) {
                                    nombreProducto = detalle.articulo;
                                    precioUnitario = Number(detalle.precioUnitario) || 0;
                                  }
                                  // Estructura desde promociones vigentes (fallback)
                                  else if (detalle.articuloManufacturado?.denominacion) {
                                    nombreProducto = detalle.articuloManufacturado.denominacion;
                                    precioUnitario = Number(detalle.articuloManufacturado.precioVenta) || 0;
                                  }
                                  // Fallback adicional
                                  else {
                                    nombreProducto = detalle.denominacion || 'Producto';
                                    precioUnitario = Number(detalle.precioVenta || detalle.precio) || 0;
                                  }

                                  const subtotal = precioUnitario * cantidad;

                                  return (
                                    <div key={idx} className="flex justify-between text-sm">
                                      <span className="text-gray-300">
                                        {cantidad}x {nombreProducto}
                                      </span>
                                      <span className="text-gray-400">
                                        ${subtotal.toFixed(2)}
                                      </span>
                                    </div>
                                  );
                                })}
                                {heroSlides[activeIndex].detalles.length > 3 && (
                                  <p className="text-accent-cyan text-sm font-medium">
                                    +{heroSlides[activeIndex].detalles.length - 3} productos más
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Indicadores de slide rediseñados */}
        <div 
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10 flex gap-3"
          style={{
            opacity: isVisible ? 1 : 0,
            transition: "opacity 0.5s ease"
          }}
        >
          {heroSlides.map((_, index) => (
            <button 
              key={index}
              className={`transition-all duration-300 ${
                activeIndex === index 
                  ? 'w-8 h-3 bg-accent-cyan rounded-full' 
                  : 'w-3 h-3 bg-white/30 hover:bg-white/60 rounded-full'
              }`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Ver slide ${index + 1}`}
            />
          ))}
        </div>
        
        {/* Indicador de scroll rediseñado */}
        <div 
          className="absolute bottom-8 right-8 z-10"
          style={{
            opacity: isVisible ? 0.8 : 0,
            transition: "opacity 0.5s ease"
          }}
        >
          <button
            aria-label="Scroll para ver más"
            className="group flex flex-col items-center text-white/80 hover:text-accent-cyan transition-colors duration-300"
            onClick={() => window.scrollTo({top: window.innerHeight, behavior: 'smooth'})}
          >
            <span className="text-sm font-medium mb-2 group-hover:text-accent-cyan">Continuar</span>
            <div className="p-3 rounded-full bg-white/10 backdrop-blur-sm hover:bg-accent-cyan/20 transition-all animate-bounce group-hover:animate-none border border-white/20">
              <FontAwesomeIcon icon={faArrowDown} className="h-4 w-4" />
            </div>
          </button>
        </div>
      </section>

      {/* Resto del contenido sin cambios... */}
      {/* Categorías de productos */}
      <section className="py-24 bg-dark-primary">
        <div className="mx-auto max-w-screen-xl px-4 md:px-8">
          <div className="mb-16 text-center">
            <span className="mb-2 inline-block rounded-full bg-accent-magenta/20 px-4 py-1.5 text-sm font-medium text-accent-magenta dark:bg-accent-magenta/30 dark:text-accent-magenta">Menú selecto</span>
            <h2 className="mb-6 font-display text-5xl font-bold text-text-dark-primary md:text-6xl">
              NUESTRAS ESPECIALIDADES
            </h2>
            <div className="mx-auto mb-8 h-1.5 w-24 rounded bg-accent-cyan"></div>
            <p className="mx-auto max-w-2xl text-lg text-text-dark-secondary font-body">
              Descubre nuestras categorías y encuentra tu próximo favorito. Preparamos cada plato con ingredientes de primera calidad y mucho amor.
            </p>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-accent-cyan border-t-transparent"></div>
            </div>
          ) : categorias.length > 0 ? (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {categorias.map((categoria) => (
                <Link
                  to={`/Productos?filtro=${categoria.denominacion}`}
                  key={categoria.id}
                  className="group relative flex h-80 items-end overflow-hidden rounded-lg shadow-card-dark transition-all hover:-translate-y-1.5 hover:shadow-xl ring-1 ring-border-dark-subtle hover:ring-accent-cyan/70"
                >
                  <img
                    src={categoria.urlImagen || "/placeholder-category.svg"}
                    loading="lazy"
                    alt={categoria.denominacion}
                    className="absolute inset-0 h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = "/placeholder-category.svg";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-primary/90 via-dark-surface/50 to-transparent"></div>

                  <div className="relative p-6 transition-all duration-300 group-hover:translate-y-[-8px]">
                    <h3 className="font-display text-3xl font-bold capitalize text-text-dark-primary">
                      {categoria.denominacion}
                    </h3>
                    {categoria.descripcion && (
                      <p className="text-sm text-text-dark-secondary mt-1">
                        {categoria.descripcion}
                      </p>
                    )}
                    <div className="mt-2 flex items-center">
                      <p className="text-sm font-medium text-accent-cyan">
                        Ver productos
                      </p>
                      <FontAwesomeIcon
                        icon={faArrowRight}
                        className="ml-2 h-3 w-3 text-accent-cyan transition-transform group-hover:translate-x-2"
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="flex justify-center mb-6">
                <div className="w-20 h-20 flex items-center justify-center border-2 border-accent-cyan/30 rounded-full bg-dark-surface/50">
                  <FontAwesomeIcon icon={faUtensils} className="text-3xl text-accent-cyan/50" />
                </div>
              </div>
              <h3 className="text-2xl font-display font-bold text-text-dark-primary mb-4">
                Próximamente Categorías
              </h3>
              <p className="text-text-dark-secondary max-w-md mx-auto">
                Estamos preparando nuestro menú. Mientras tanto, puedes explorar nuestros productos disponibles.
              </p>
              <Link
                to="/Productos"
                className="inline-flex items-center gap-2 mt-6 px-6 py-3 bg-accent-cyan text-dark-primary font-medium rounded-md hover:bg-accent-cyan-hover transition-colors"
              >
                Ver Productos
                <FontAwesomeIcon icon={faArrowRight} />
              </Link>
            </div>
          )}
        </div>
      </section>
      
      {/* Características destacadas */}
      <section className="py-24 bg-dark-surface">
        <div className="mx-auto max-w-screen-xl px-4 md:px-8">
          <div className="mb-16 text-center">
            <span className="mb-2 inline-block rounded-full bg-accent-cyan/20 px-4 py-1.5 text-sm font-medium text-accent-cyan">Por qué elegirnos</span>
            <h2 className="mb-6 font-display text-4xl font-bold text-text-dark-primary md:text-5xl">
              LA MEJOR EXPERIENCIA PARA TI
            </h2>
            <div className="mx-auto mb-8 h-1.5 w-24 rounded bg-accent-magenta"></div>
          </div>
          
          <div className="grid gap-8 md:grid-cols-3">
            <div className="group flex flex-col items-center rounded-lg bg-dark-primary p-8 text-center shadow-card-dark transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:ring-1 hover:ring-accent-cyan/50">
              <div className="mb-6 transform rounded-full bg-accent-cyan/20 p-5 transition-transform group-hover:scale-110">
                <FontAwesomeIcon icon={faUtensils} className="h-8 w-8 text-accent-cyan" />
              </div>
              <h3 className="mb-4 text-xl font-bold text-text-dark-primary font-display">Calidad Premium</h3>
              <p className="text-text-dark-secondary font-body">
                Ingredientes frescos y cuidadosamente seleccionados para asegurar el mejor sabor en cada bocado.
              </p>
            </div>
            
            <div className="group flex flex-col items-center rounded-lg bg-dark-primary p-8 text-center shadow-card-dark transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:ring-1 hover:ring-accent-magenta/50">
              <div className="mb-6 transform rounded-full bg-accent-magenta/20 p-5 transition-transform group-hover:scale-110">
                <FontAwesomeIcon icon={faTruck} className="h-8 w-8 text-accent-magenta" />
              </div>
              <h3 className="mb-4 text-xl font-bold text-text-dark-primary font-display">Entrega Rápida</h3>
              <p className="text-text-dark-secondary font-body">
                Delivery ágil para que disfrutes tu comida caliente y en perfectas condiciones. ¡Te lo aseguramos!
              </p>
            </div>
            
            <div className="group flex flex-col items-center rounded-lg bg-dark-primary p-8 text-center shadow-card-dark transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:ring-1 hover:ring-accent-cyan/50">
              <div className="mb-6 transform rounded-full bg-accent-cyan/20 p-5 transition-transform group-hover:scale-110">
                <FontAwesomeIcon icon={faHeart} className="h-8 w-8 text-accent-cyan" />
              </div>
              <h3 className="mb-4 text-xl font-bold text-text-dark-primary font-display">Hecho con Amor</h3>
              <p className="text-text-dark-secondary font-body">
                Cada plato es preparado con dedicación y el toque único que solo Sabroso puede darte.
              </p>
            </div>
          </div>
        </div>
      </section>
      
      {/* Call to Action */}
      <section className="relative py-28 flex items-center justify-center min-h-[420px]">
        {/* Imagen de fondo con overlay oscuro */}
        <div 
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: "url('/burgasMain.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundAttachment: "fixed",
            filter: 'brightness(0.3) blur(1.5px)',
          }}
        ></div>
        {/* Overlay con gradiente Sabroso */}
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-dark-primary/90 via-dark-surface/80 to-accent-magenta/40"></div>
        <div className="relative z-20 mx-auto max-w-2xl px-6 text-center flex flex-col items-center justify-center">
          <h2 className="mb-6 font-display text-4xl font-bold text-accent-cyan md:text-5xl lg:text-6xl drop-shadow-lg">
            ¿TIENES HAMBRE? ¡ORDENA AHORA!
          </h2>
          <div className="mx-auto mb-10 h-1.5 w-24 rounded bg-accent-cyan"></div>
          <p className="mx-auto mb-12 max-w-xl text-lg md:text-xl font-body text-text-dark-secondary drop-shadow">
            Haz tu pedido online y disfruta de la mejor comida en la comodidad de tu hogar.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
            <Link
              to="/Productos"
              className="group relative overflow-hidden rounded-md bg-accent-cyan px-8 py-4 text-lg font-medium text-dark-primary transition-all hover:bg-accent-cyan-hover hover:shadow-lg transform hover:-translate-y-px focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:ring-offset-2 focus:ring-offset-dark-surface"
            >
              <span className="relative z-10">Ver menú</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
