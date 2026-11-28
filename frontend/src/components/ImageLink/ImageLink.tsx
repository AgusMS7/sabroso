import { Link } from 'react-router-dom';
import { Route } from '../../Interfaces/NavigationInterfaces/NavigationInterface';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight } from '@fortawesome/free-solid-svg-icons';

export const ImageLink = ({ type, imagen, name, route, dropdown }: Route) => {
  return (
    <Link
      to={`${type}/${route}`}
      key={route}
      className="group relative flex h-80 items-end overflow-hidden rounded-xl bg-neutral-100 shadow-lg transition-all duration-300 hover:-translate-y-2 hover:shadow-xl dark:bg-neutral-800"
    >
      {/* Imagen de fondo con efecto zoom */}
      <img
        src={imagen}
        loading="lazy"
        alt={name}
        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-110"
      />

      {/* Overlay con degradado mejorado */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-black/30 transition-opacity duration-300 group-hover:opacity-80"></div>
      
      {/* Contenido con animación */}
      <div className="relative w-full p-6 transition-transform duration-300 group-hover:translate-y-[-8px]">
        <div className="mb-2 flex items-center">
          <span className="mr-2 inline-block rounded-full bg-sabroso-500/80 px-3 py-1 text-xs font-medium text-white">
            {type}
          </span>
        </div>
        
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">
          {dropdown || name}
        </h3>
        
        <p className="text-sm text-neutral-200 mb-4 max-w-xs opacity-80">
          {name}
        </p>
        
        {/* Botón flotante con animación */}
        <div className="flex items-center">
          <span className="mr-2 text-sabroso-300 text-sm font-medium group-hover:text-sabroso-400 transition-colors">
            Gestionar
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sabroso-500/30 text-white transition-transform duration-300 group-hover:bg-sabroso-500/50 group-hover:translate-x-1">
            <FontAwesomeIcon icon={faArrowRight} className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};
