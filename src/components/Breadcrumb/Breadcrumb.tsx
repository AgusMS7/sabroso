import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHome, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { parseUnidadDeMedida } from '../../Utils/StringUtils';
import { useState, useEffect } from 'react';

export const Breadcrumb = () => {
  const location = useLocation();
  const [isVisible, setIsVisible] = useState(false);
  
  // Efecto para animación de entrada
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);
  
  const generarBreadcrumb = () => {
    const apariciones = location.pathname.split('/');
    return apariciones;
  };
  
  const generarEnlace = (pathnames: string[], index: number) => {
    const porcionesDeLinkNecesarias = pathnames.slice(0, index + 1);
    const url = porcionesDeLinkNecesarias.join('/');
    return url;
  };

  return (
    <nav 
      className={`flex flex-wrap items-center gap-1 bg-white/70 dark:bg-neutral-800/70 backdrop-blur-md p-4 rounded-xl shadow-sm text-base mb-6 border border-neutral-100 dark:border-neutral-700 transition-all duration-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}
    >
      {generarBreadcrumb().map((link, index) =>
        link === '' && index === 0 ? (
          <Link
            key={link + '' + index}
            to={'/'}
            className={`${
              index === generarBreadcrumb().length - 1
                ? 'text-sabroso-500'
                : 'text-neutral-700 dark:text-neutral-200'
            } flex gap-1 items-center hover:text-sabroso-600 dark:hover:text-sabroso-400 transition-colors`}
          >
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-sabroso-100 dark:bg-sabroso-900/30">
              <FontAwesomeIcon
                icon={faHome}
                size="xs"
                className="text-sabroso-500"
              />
            </div>
            {index < generarBreadcrumb().length - 1 && (
              <FontAwesomeIcon 
                icon={faChevronRight} 
                size="xs" 
                className="text-neutral-400 dark:text-neutral-500 mx-1" 
              />
            )}
          </Link>
        ) : link === 'edit' || link == 'ABM' || link =="Detalle" ? (
          <h6 className="flex gap-1 text-neutral-700 dark:text-neutral-200 items-center" key={link}>
            <span className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-700 text-sm">
              {parseUnidadDeMedida(link)}
            </span>
            {index < generarBreadcrumb().length - 1 && (
              <FontAwesomeIcon 
                icon={faChevronRight} 
                size="xs" 
                className="text-neutral-400 dark:text-neutral-500 mx-1" 
              />
            )}
          </h6>
        ) : (
          <Link
            to={generarEnlace(generarBreadcrumb(), index)}
            key={link + '' + index}
            className={`${
              index === generarBreadcrumb().length - 1
                ? 'text-sabroso-500 font-medium bg-sabroso-50 dark:bg-sabroso-900/20 px-2 py-0.5 rounded'
                : 'text-neutral-700 dark:text-neutral-200'
            } flex gap-1 items-center hover:text-sabroso-600 dark:hover:text-sabroso-400 transition-colors`}
          >
            {parseUnidadDeMedida(link)}
            {index !== generarBreadcrumb().length - 1 && (
              <FontAwesomeIcon 
                icon={faChevronRight} 
                size="xs" 
                className="text-neutral-400 dark:text-neutral-500 mx-1" 
              />
            )}
          </Link>
        )
      )}
    </nav>
  );
};
