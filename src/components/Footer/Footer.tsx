import { faBurger, faFaceKissBeam, faMapMarkerAlt, faPhone, faEnvelope, faUtensils, faMotorcycle, faShoppingBag, faHeart } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';

export const Footer = () => {
  const currentYear = new Date().getFullYear();
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    // Efecto de aparición al cargar la página
    setTimeout(() => {
      setIsVisible(true);
    }, 200);
  }, []);

  return (
    <footer 
      className={`bg-dark-surface pt-16 border-t border-border-dark-subtle mt-auto transition-opacity duration-700 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
      aria-label="Pie de página principal"
    >
      {/* Decoración superior CyberChic */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent-cyan via-accent-magenta to-accent-cyan opacity-60 transform -translate-y-full pointer-events-none"></div>
      
      <div className="container mx-auto px-6 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
          {/* Información de la marca */}
          <div className="flex flex-col gap-5">
            <Link to="/" className="inline-block transition-transform duration-300 hover:scale-105 group" aria-label="Ir al inicio">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 flex items-center justify-center border-2 border-accent-cyan rounded-full group-hover:border-accent-magenta transition-colors duration-300 flex-shrink-0">
                  <span className="font-display text-3xl text-accent-cyan group-hover:text-accent-magenta transition-colors duration-300">S</span>
                </div>
                <span className="font-display text-4xl text-text-dark-primary group-hover:text-accent-cyan transition-colors duration-300">Sabroso</span>
              </div>
            </Link>
            <p className="text-text-dark-secondary text-sm leading-relaxed font-body">
              Reinventando sabores desde 1995. Sumérgete en una experiencia culinaria CyberChic donde la tradición se encuentra con el futuro. Ingredientes frescos, calidad y pasión en cada plato.
            </p>
            <div className="flex space-x-3 mt-2">
              <a href="#" className="text-text-dark-secondary hover:text-accent-cyan transition-all duration-300 hover:-translate-y-0.5 p-2 rounded-full hover:bg-dark-primary" aria-label="Facebook">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" /></svg>
              </a>
              <a href="#" className="text-text-dark-secondary hover:text-accent-magenta transition-all duration-300 hover:-translate-y-0.5 p-2 rounded-full hover:bg-dark-primary" aria-label="Instagram">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06s-3.056-.012-4.123-.06c-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427C2.013 14.315 2 13.975 2 11.26s.013-2.784.06-3.808c.049-1.064.218-1.791.465-2.427A4.902 4.902 0 014.678 3.253a4.902 4.902 0 011.772-1.153c.636-.247 1.363-.416 2.427-.465C9.685 2.013 10.025 2 12.315 2zm0 1.838c-2.17 0-2.424.008-3.274.047-.85.04-1.31.174-1.617.29-.39.15-.668.33-.963.625-.295.295-.475.573-.625.963-.116.307-.25.767-.29 1.617-.039.85-.047 1.104-.047 3.274s.008 2.424.047 3.274c.04.85.174 1.31.29 1.617.15.39.33.668.625.963.295.295.573.475.963.625.307.116.767.25 1.617.29.85.039 1.104.047 3.274.047s2.424-.008 3.274-.047c.85-.04 1.31-.174 1.617-.29.39-.15.668-.33.963-.625.295-.295.475-.573.625-.963.116-.307.25-.767.29-1.617.039-.85.047-1.104.047-3.274s-.008-2.424-.047-3.274c-.04-.85-.174-1.31-.29-1.617a2.902 2.902 0 00-.625-.963 2.902 2.902 0 00-.963-.625c-.307-.116-.767-.25-1.617-.29-.85-.039-1.104-.047-3.274-.047zm0 2.162a5.001 5.001 0 100 10.002 5.001 5.001 0 000-10.002zm0 1.838a3.163 3.163 0 110 6.326 3.163 3.163 0 010-6.326zm6.406-1.44a1.2 1.2 0 11-2.4 0 1.2 1.2 0 012.4 0z" clipRule="evenodd" /></svg>
              </a>
              <a href="#" className="text-text-dark-secondary hover:text-accent-cyan transition-all duration-300 hover:-translate-y-0.5 p-2 rounded-full hover:bg-dark-primary" aria-label="Twitter">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" /></svg>
              </a>
            </div>
          </div>

          {/* Enlaces de navegación */}
          <div className="flex flex-col gap-5">
            <h3 className="text-xl font-display font-bold text-text-dark-primary">Navegar</h3>
            <div className="w-12 h-1 bg-accent-cyan rounded-full"></div>
            <ul className="flex flex-col space-y-3 font-body">
              <li><Link to="/" className="group text-text-dark-secondary hover:text-accent-cyan transition-colors flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 bg-text-dark-secondary/70 rounded-full group-hover:bg-accent-cyan group-hover:w-2.5 transition-all duration-200"></span>
                Inicio
              </Link></li>
              <li><Link to="/Productos" className="group text-text-dark-secondary hover:text-accent-cyan transition-colors flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 bg-text-dark-secondary/70 rounded-full group-hover:bg-accent-cyan group-hover:w-2.5 transition-all duration-200"></span>
                Productos
              </Link></li>
              <li><Link to="/Carrito" className="group text-text-dark-secondary hover:text-accent-cyan transition-colors flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 bg-text-dark-secondary/70 rounded-full group-hover:bg-accent-cyan group-hover:w-2.5 transition-all duration-200"></span>
                Carrito
              </Link></li>
              <li><Link to="/TuPedido" className="group text-text-dark-secondary hover:text-accent-cyan transition-colors flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 bg-text-dark-secondary/70 rounded-full group-hover:bg-accent-cyan group-hover:w-2.5 transition-all duration-200"></span>
                Tu Pedido
              </Link></li>
              <li><Link to="/Preguntas" className="group text-text-dark-secondary hover:text-accent-cyan transition-colors flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 bg-text-dark-secondary/70 rounded-full group-hover:bg-accent-cyan group-hover:w-2.5 transition-all duration-200"></span>
                Preguntas Frecuentes
              </Link></li>
            </ul>
          </div>

          {/* Información de contacto */}
          <div className="flex flex-col gap-5">
            <h3 className="text-xl font-display font-bold text-text-dark-primary">Contacto</h3>
            <div className="w-12 h-1 bg-accent-cyan rounded-full"></div>
            <ul className="space-y-4 font-body">
              <li><a 
                href="https://maps.google.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-3 text-text-dark-secondary hover:text-accent-cyan transition-all group"
                aria-label="Ver ubicación en Google Maps"
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-dark-primary text-accent-cyan group-hover:bg-accent-cyan group-hover:text-dark-primary transition-all duration-200">
                  <FontAwesomeIcon icon={faMapMarkerAlt} className="text-sm" />
                </span>
                <span>Mendoza, Argentina</span>
              </a></li>
              <li><a 
                href="tel:+542611234567" 
                className="flex items-center gap-3 text-text-dark-secondary hover:text-accent-cyan transition-all group"
                aria-label="Llamar por teléfono"
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-dark-primary text-accent-cyan group-hover:bg-accent-cyan group-hover:text-dark-primary transition-all duration-200">
                  <FontAwesomeIcon icon={faPhone} className="text-sm" />
                </span>
                <span>+54 261 123-4567</span>
              </a></li>
              <li><a 
                href="mailto:info@sabroso.com"
                className="flex items-center gap-3 text-text-dark-secondary hover:text-accent-cyan transition-all group"
                aria-label="Enviar correo electrónico"
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-dark-primary text-accent-cyan group-hover:bg-accent-cyan group-hover:text-dark-primary transition-all duration-200">
                  <FontAwesomeIcon icon={faEnvelope} className="text-sm"/>
                </span>
                <span>info@sabroso.com</span>
              </a></li>
            </ul>
          </div>

          {/* Formas de servicio */}
          <div className="flex flex-col gap-5">
            <h3 className="text-xl font-display font-bold text-text-dark-primary">Nuestro Servicio</h3>
            <div className="w-12 h-1 bg-accent-magenta rounded-full"></div>
            <ul className="flex flex-col space-y-4 font-body">
              <li className="flex items-center gap-3 text-text-dark-secondary group">
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-dark-primary text-accent-magenta flex-shrink-0">
                  <FontAwesomeIcon icon={faShoppingBag} className="text-sm" />
                </span>
                <span>Take Away</span>
              </li>
              <li className="flex items-center gap-3 text-text-dark-secondary group">
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-dark-primary text-accent-magenta flex-shrink-0">
                  <FontAwesomeIcon icon={faMotorcycle} className="text-sm"/>
                </span>
                <span>Delivery Rápido</span>
              </li>
              <li className="flex items-center gap-3 text-text-dark-secondary group">
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-dark-primary text-accent-magenta flex-shrink-0">
                  <FontAwesomeIcon icon={faUtensils} className="text-sm" />
                </span>
                <span>Alimentos Frescos</span>
              </li>
              <li className="mt-4">
                <img src="/mediosPago.png" alt="Medios de Pago" className="h-10 transition-opacity filter brightness-0 invert hover:opacity-80" />
              </li>
            </ul>
          </div>
        </div>
      </div>
      
      {/* Pie del footer */}
      <div className="border-t border-border-dark-subtle bg-dark-primary">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between py-5 px-6">
          <p className="text-sm text-text-dark-secondary flex items-center gap-1.5 font-body">
            &copy; {currentYear} Sabroso. Hecho con <FontAwesomeIcon icon={faHeart} className="text-accent-magenta text-xs" /> por Leo.
          </p>
          <div className="flex items-center gap-6 mt-4 md:mt-0 font-body">
            <a href="#" className="text-sm text-text-dark-secondary hover:text-accent-cyan transition-colors">
              Términos y Condiciones
            </a>
            <a href="#" className="text-sm text-text-dark-secondary hover:text-accent-cyan transition-colors">
              Política de Privacidad
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
