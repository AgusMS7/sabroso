import { faBurger, faFaceKissBeam, faMapMarkerAlt, faPhone, faEnvelope, faUtensils, faMotorcycle, faShoppingBag } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Link } from 'react-router-dom';

export const Footer = () => {
  return (
    <footer className="bg-neutral-900 text-neutral-100 pt-10 border-t border-amber-600 dark:border-amber-800">
      {/* Sección principal del footer */}
      <div className="container mx-auto px-6 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Enlaces de navegación */}
          <div className="flex flex-col gap-3">
            <h2 className="mb-2 font-bold uppercase tracking-wider text-amber-500 dark:text-amber-400 border-b border-amber-600 dark:border-amber-800 pb-2">El Buen Sabor</h2>
            <div className="flex flex-col space-y-2">
              <Link to="/" className="hover:text-amber-400 transition-colors flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                Inicio
              </Link>
              <Link to="/Productos" className="hover:text-amber-400 transition-colors flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                Productos
              </Link>
              <Link to="/Carrito" className="hover:text-amber-400 transition-colors flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                Carrito
              </Link>
              <Link to="/TuPedido" className="hover:text-amber-400 transition-colors flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                Tu Pedido
              </Link>
            </div>
          </div>

          {/* Información de contacto */}
          <div className="flex flex-col gap-3">
            <h2 className="mb-2 font-bold uppercase tracking-wider text-amber-500 dark:text-amber-400 border-b border-amber-600 dark:border-amber-800 pb-2">Contacto</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-neutral-300 dark:text-neutral-400 hover:text-amber-400 dark:hover:text-amber-400 transition-colors">
                <div className="bg-amber-800 dark:bg-amber-900 p-2 rounded-full">
                  <FontAwesomeIcon icon={faMapMarkerAlt} className="text-amber-400" />
                </div>
                <span>Mendoza, Argentina</span>
              </div>
              <div className="flex items-center gap-3 text-neutral-300 dark:text-neutral-400 hover:text-amber-400 dark:hover:text-amber-400 transition-colors">
                <div className="bg-amber-800 dark:bg-amber-900 p-2 rounded-full">
                  <FontAwesomeIcon icon={faPhone} className="text-amber-400" />
                </div>
                <span>+54 261 123-4567</span>
              </div>
              <div className="flex items-center gap-3 text-neutral-300 dark:text-neutral-400 hover:text-amber-400 dark:hover:text-amber-400 transition-colors">
                <div className="bg-amber-800 dark:bg-amber-900 p-2 rounded-full">
                  <FontAwesomeIcon icon={faEnvelope} className="text-amber-400" />
                </div>
                <span>info@elbuen-sabor.com</span>
              </div>
            </div>
          </div>

          {/* Formas de retiro */}
          <div className="flex flex-col gap-3">
            <h2 className="mb-2 font-bold uppercase tracking-wider text-amber-500 dark:text-amber-400 border-b border-amber-600 dark:border-amber-800 pb-2">Formas de Retiro</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-neutral-800 dark:bg-neutral-700 p-4 rounded-lg text-center flex flex-col items-center gap-2 shadow-lg hover:shadow-amber-900/20 transition-all">
                <FontAwesomeIcon icon={faShoppingBag} className="text-amber-400 text-2xl" />
                <span className="text-sm font-medium">Take Away</span>
              </div>
              <div className="bg-neutral-800 dark:bg-neutral-700 p-4 rounded-lg text-center flex flex-col items-center gap-2 shadow-lg hover:shadow-amber-900/20 transition-all">
                <FontAwesomeIcon icon={faMotorcycle} className="text-amber-400 text-2xl" />
                <span className="text-sm font-medium">Delivery</span>
              </div>
            </div>
          </div>

          {/* Mensaje de bienvenida */}
          <div className="flex flex-col items-center justify-center">
            <div className="bg-gradient-to-r from-amber-600 to-amber-500 dark:from-amber-700 dark:to-amber-600 rounded-lg p-5 shadow-lg text-center hover:shadow-amber-900/30 transition-all duration-300 transform hover:-translate-y-1 w-full">
              <div className="flex flex-col items-center gap-3">
                <FontAwesomeIcon icon={faUtensils} className="text-white text-3xl mb-2" />
                <h5 className="text-xl font-bold text-white">¡Nos encanta que nos visites!</h5>
                <FontAwesomeIcon icon={faFaceKissBeam} className="text-white text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pie del footer */}
      <div className="bg-neutral-950 dark:bg-black border-t border-amber-900/30 dark:border-amber-800/30">
        <div className="container mx-auto flex items-center justify-center py-6 px-4">
          <div className="flex items-center gap-3">
            <FontAwesomeIcon icon={faBurger} size="xl" className="text-amber-500 animate-pulse" />
            <div className="flex flex-col">
              <span className="text-xl font-bold text-amber-500">El Buen Sabor</span>
              <span className="text-xs text-neutral-400">© 2025 Todos los derechos reservados</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
