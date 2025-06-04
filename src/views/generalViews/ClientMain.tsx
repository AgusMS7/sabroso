import { Link } from 'react-router-dom';
import routes from '../../Interfaces/NavigationInterfaces/UserRoutes.json';
import { useState, useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faUtensils, faTruck, faHeart, faStar, faArrowDown, faBurger, faPizzaSlice, faHotdog } from '@fortawesome/free-solid-svg-icons';

export const ClientMain = () => {
  const [scrollPosition, setScrollPosition] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  
  // Imágenes y títulos para el carrusel
  const heroSlides = [
    { image: "/burgasMain.jpg", title: "HAMBURGUESAS", icon: faBurger },
    { image: "/pizza2.jpg", title: "PIZZAS", icon: faPizzaSlice },
    { image: "/panchos.jpg", title: "PANCHOS", icon: faHotdog }
  ];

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
    const interval = setInterval(() => {
      setActiveIndex(prev => (prev + 1) % heroSlides.length);
    }, 6000);
    
    return () => clearInterval(interval);
  }, [heroSlides.length]);

  // Testimonios de clientes
  const testimonios = [
    {
      nombre: "Ana García",
      comentario: "¡Las hamburguesas son increíbles! El pan casero y la carne a punto hacen la diferencia.",
      estrellas: 5,
      imagen: "/usFranco.png"
    },
    {
      nombre: "Carlos Rodríguez",
      comentario: "El delivery siempre llega a tiempo y la comida caliente. Mis favoritos son los panchos especiales.",
      estrellas: 5,
      imagen: "/usOcti.jpg"
    },
    {
      nombre: "Laura Mendoza",
      comentario: "Las pizzas son geniales, masa perfecta y los ingredientes siempre frescos. Recomendado.",
      estrellas: 4,
      imagen: "/perfilmg3.jpg"
    }
  ];

  return (
    <div className="page-container flex w-full flex-col">
      {/* Hero Section con Carrusel Inmersivo */}
      <section 
        ref={heroRef} 
        className="relative min-h-screen flex items-center overflow-hidden bg-dark-primary"
        style={{ height: '100vh' }}
      >
        {/* Carrusel de fondos con transición suave */}
        {heroSlides.map((slide, index) => (
          <div 
            key={index}
            className="absolute inset-0 z-0 overflow-hidden transition-opacity duration-1500"
            style={{ 
              opacity: activeIndex === index ? 1 : 0,
              zIndex: activeIndex === index ? 1 : 0
            }}
          >
            <div 
              className="absolute inset-0 transition-transform duration-10000 ease-out"
              style={{
                transform: `scale(${activeIndex === index ? (1 + scrollPosition * 0.0003) : 1.05})`,
                willChange: 'transform'
              }}
            >
              <img
                src={slide.image}
                loading={index === 0 ? "eager" : "lazy"}
                alt={`Sabroso - ${slide.title}`}
                className="h-full w-full object-cover object-center"
              />
              
              {/* Overlay gradiente dinámico CyberChic */}
              <div className="absolute inset-0 bg-gradient-to-br from-dark-primary/90 via-dark-surface/70 to-accent-cyan/30"></div>
            </div>
          </div>
        ))}
        
        {/* Contenido del Hero con animaciones por cada slide */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div 
            className="max-w-3xl mx-auto sm:ml-0 text-center sm:text-left bg-dark-surface/80 rounded-xl p-8 shadow-card-dark backdrop-blur-md"
            style={{
              opacity: Math.max(0, 1 - scrollPosition / 600),
              transform: `translateY(${Math.min(0, -scrollPosition / 10)}px)`,
              transition: "opacity 0.4s ease, transform 0.4s ease"
            }}
          >
            {/* Logo Sabroso pequeño animado solo en móvil (reemplazar si tienes nuevo logo) */}
            <div className="mb-8 inline-block sm:hidden">
              {/* Asumiendo un logo circular como en el Header para consistencia */}
              <div className="w-20 h-20 flex items-center justify-center border-2 border-accent-cyan rounded-full bg-dark-surface/50">
                <span className="font-display text-5xl text-accent-cyan">S</span>
              </div>
            </div>
            
            {/* Icono animado del slide actual */}
            <div className="hidden sm:flex items-center justify-center w-16 h-16 mb-6 rounded-full bg-accent-cyan/30 backdrop-blur-sm border border-accent-cyan/50">
              <FontAwesomeIcon 
                icon={heroSlides[activeIndex].icon} 
                className="text-text-dark-primary text-2xl animate-bounce-slow"
              />
            </div>
            
            {/* Título principal con animación */}
            <div className="relative h-48">
              {heroSlides.map((slide, index) => (
                <h1 
                  key={index}
                  className="font-display absolute inset-0 text-6xl md:text-7xl lg:text-8xl font-bold text-text-dark-primary leading-none tracking-tight mb-6 transition-all duration-700"
                  style={{
                    opacity: activeIndex === index ? 1 : 0,
                    transform: `translateY(${activeIndex === index ? 0 : 20}px)`,
                  }}
                >
                  <span className="block mb-2">SABROSO</span>
                  <span className="text-accent-cyan block">{slide.title}</span>
                </h1>
              ))}
            </div>
            
            {/* Línea decorativa animada */}
            <div className="w-20 h-1 bg-accent-cyan mb-8 mx-auto sm:mx-0"></div>
            
            {/* Descripción refinada */}
            <p className="mb-10 text-lg md:text-xl text-text-dark-secondary max-w-xl font-body leading-relaxed mx-auto sm:mx-0">
              Donde cada <span className="text-accent-magenta font-semibold">bocado</span> es una <span className="text-accent-magenta font-semibold">experiencia única</span>. Sabores auténticos, ingredientes frescos y pasión por la buena comida.
            </p>

            {/* Botones de llamada a la acción con efectos mejorados */}
            <div className="flex flex-col space-y-4 sm:flex-row sm:space-y-0 sm:space-x-6 justify-center sm:justify-start">
              <Link
                to="/Productos"
                className="group relative overflow-hidden flex items-center justify-center gap-2 rounded-md bg-accent-cyan px-8 py-4 text-base font-medium text-dark-primary transition-all hover:bg-accent-cyan-hover shadow-md hover:shadow-lg transform hover:-translate-y-px"
              >
                <span className="relative z-10">Nuestros productos</span>
                <FontAwesomeIcon 
                  icon={faArrowRight} 
                  className="relative z-10 transition-transform duration-300 group-hover:translate-x-2" 
                />
              </Link>

              <Link
                to="/Nosotros"
                className="group relative overflow-hidden flex items-center justify-center gap-2 rounded-md border-2 border-accent-magenta bg-transparent px-8 py-4 text-base font-medium text-accent-magenta transition-all hover:text-text-dark-primary hover:bg-accent-magenta shadow-md hover:shadow-lg transform hover:-translate-y-px"
              >
                <span className="relative z-10">Nuestra historia</span>
              </Link>
            </div>
          </div>
        </div>
        
        {/* Indicador de slide actual */}
        <div 
          className="absolute bottom-32 left-0 right-0 z-10 flex justify-center gap-2"
          style={{
            opacity: isVisible ? 0.8 : 0,
            transform: `translateY(${isVisible ? '0' : '20px'})`,
            transition: "opacity 0.5s ease, transform 0.5s ease"
          }}
        >
          {heroSlides.map((_, index) => (
            <button 
              key={index}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${activeIndex === index ? 'bg-accent-cyan w-8' : 'bg-dark-surface/50 hover:bg-accent-cyan/70'}`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Ver slide ${index + 1}`}
            />
          ))}
        </div>
        
        {/* Indicador de scroll */}
        <div 
          className="absolute bottom-10 left-0 right-0 z-10 flex justify-center"
          style={{
            opacity: isVisible ? 0.8 : 0,
            transform: `translateY(${isVisible ? '0' : '20px'})`,
            transition: "opacity 0.5s ease, transform 0.5s ease"
          }}
        >
          <button
            aria-label="Scroll para ver más"
            className="flex flex-col items-center text-text-dark-secondary hover:text-accent-cyan transition-colors duration-300"
            onClick={() => window.scrollTo({top: window.innerHeight, behavior: 'smooth'})}
          >
            <span className="text-sm font-body mb-2">Descubre más</span>
            <div className="p-2 rounded-full bg-dark-surface/30 backdrop-blur-sm hover:bg-accent-cyan/20 transition-all animate-bounce-slow border border-text-dark-secondary/30">
              <FontAwesomeIcon icon={faArrowDown} className="h-5 w-5" />
            </div>
          </button>
        </div>
      </section>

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
          
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {routes.map((route) => (
              <Link
                to={`/Productos?filtro=${route.name}`}
                key={route.name}
                className="group relative flex h-80 items-end overflow-hidden rounded-lg shadow-card-dark transition-all hover:-translate-y-1.5 hover:shadow-xl ring-1 ring-border-dark-subtle hover:ring-accent-cyan/70"
              >
                <img
                  src={route.imagen}
                  loading="lazy"
                  alt={route.name}
                  className="absolute inset-0 h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-dark-primary/90 via-dark-surface/50 to-transparent"></div>

                <div className="relative p-6 transition-all duration-300 group-hover:translate-y-[-8px]">
                  <h3 className="font-display text-3xl font-bold capitalize text-text-dark-primary">
                    {route.name}
                  </h3>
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
      
      {/* Testimonios */}
      <section className="py-24 bg-dark-primary">
        <div className="mx-auto max-w-screen-xl px-4 md:px-8">
          <div className="mb-16 text-center">
            <span className="mb-2 inline-block rounded-full bg-accent-magenta/20 px-4 py-1.5 text-sm font-medium text-accent-magenta">Testimonios</span>
            <h2 className="mb-6 font-display text-4xl font-bold text-text-dark-primary md:text-5xl">
              LA VOZ DE NUESTROS CLIENTES
            </h2>
            <div className="mx-auto mb-8 h-1.5 w-24 rounded bg-accent-cyan"></div>
            <p className="mx-auto max-w-2xl text-lg text-text-dark-secondary font-body">
              Opiniones de quienes ya han disfrutado de nuestros platos. Nos enorgullecemos de la satisfacción de nuestros clientes.
            </p>
          </div>
          
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {testimonios.map((testimonio, index) => (
              <div 
                key={index} 
                className="relative rounded-lg bg-dark-surface p-8 shadow-card-dark transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:ring-1 hover:ring-accent-cyan/50"
              >
                <div className="absolute -top-5 left-8 text-5xl text-accent-cyan/30">"</div>
                <p className="mb-8 text-text-dark-secondary font-body italic">"{testimonio.comentario}"</p>
                <div className="flex items-center border-t border-border-dark-subtle pt-4">
                  <img 
                    src={testimonio.imagen} 
                    alt={testimonio.nombre} 
                    className="h-14 w-14 rounded-full object-cover ring-2 ring-accent-magenta ring-offset-2 ring-offset-dark-surface"
                  />
                  <div className="ml-4">
                    <h3 className="font-bold text-text-dark-primary font-display">{testimonio.nombre}</h3>
                    <div className="flex text-accent-cyan">
                      {[...Array(testimonio.estrellas)].map((_, i) => (
                        <FontAwesomeIcon key={i} icon={faStar} className="h-4 w-4" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-16 flex justify-center">
            <Link
              to="/Productos"
              className="group relative overflow-hidden rounded-md bg-accent-magenta px-8 py-4 text-lg font-semibold text-dark-primary transition-all hover:bg-accent-magenta-hover hover:shadow-lg transform hover:-translate-y-px focus:outline-none focus:ring-2 focus:ring-accent-magenta focus:ring-offset-2 focus:ring-offset-dark-primary"
            >
              <span className="relative z-10 flex items-center gap-2">
                ¡Prueba nuestros sabores ahora!
                <FontAwesomeIcon icon={faArrowRight} className="transition-transform group-hover:translate-x-2" />
              </span>
            </Link>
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
        {/* Overlay con gradiente CyberChic */}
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
            <Link
              to="/Contacto"
              className="group relative overflow-hidden rounded-md border-2 border-accent-magenta bg-transparent px-8 py-4 text-lg font-medium text-accent-magenta transition-all hover:text-dark-primary hover:bg-accent-magenta hover:border-accent-magenta-hover hover:shadow-lg transform hover:-translate-y-px focus:outline-none focus:ring-2 focus:ring-accent-magenta focus:ring-offset-2 focus:ring-offset-dark-surface"
            >
              <span className="relative z-10">Contacto</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
