import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from '../Botones/Button';
import { faHome } from '@fortawesome/free-solid-svg-icons';

interface BannerProps {
  text: string;
  icon?: JSX.Element;
  content?: JSX.Element;
  homeButton?: boolean;
  onHomeClick?: () => void;
  className?: string;
  textClassName?: string;
  buttonClassName?: string;
}

export const Banner = ({ 
  text, 
  icon, 
  content, 
  homeButton, 
  onHomeClick, 
  className = 'bg-dark-surface text-text-dark-primary',
  textClassName = 'text-xl md:text-2xl', 
  buttonClassName = 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover'
}: BannerProps) => {

  return (
    <div className={`mx-auto max-w-screen-2xl p-4 md:px-8`}>
      <div
        className={`relative flex flex-col flex-wrap rounded-lg p-6 md:p-8 shadow-card-dark sm:flex-nowrap sm:items-center sm:justify-center sm:gap-4 md:gap-6 ${className}`}
      >
        <div className="flex items-center gap-3">
          {icon && <span className="text-2xl md:text-3xl opacity-80">{icon}</span>}
          <h2 className={`${textClassName}`}>{text}</h2>
        </div>

        {content && <div className="mt-4 sm:mt-0 sm:ml-6 flex-grow">{content}</div>}

        {homeButton && (
          <div className="mt-4 sm:mt-0 sm:ml-auto">
            <Button
              content={
                <span className="flex items-center">
                  <FontAwesomeIcon icon={faHome} className="mr-2" />
                  Volver al Inicio
                </span>
              }
              type="button"
              callback={onHomeClick}
              className={`px-5 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all duration-150 font-semibold text-sm ${buttonClassName}`}
            />
          </div>
        )}
      </div>
    </div>
  );
};
