import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from '../Botones/Button';
import { faHome } from '@fortawesome/free-solid-svg-icons';

interface Banner {
  color: string;
  text: string;
  icon: JSX.Element;
  content?: JSX.Element;
  homeButton?: boolean;
  callback?: () => void;
}

export const Banner = ({ color, text, icon, callback, homeButton, content }: Banner) => {
  // Fallback para colores no soportados por Tailwind (como 'rose', 'green', etc.)
  const colorMap: Record<string, string> = {
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    green: 'bg-green-500',
    red: 'bg-red-500',
    blue: 'bg-blue-500',
    yellow: 'bg-yellow-500',
    neutral: 'bg-neutral-500',
  };
  const bgColor = colorMap[color] || 'bg-amber-500';

  return (
    <div className="bg-normal-50">
      <div className="mx-auto max-w-screen-2xl p-4 md:px-8">
        <div
          className={`relative flex flex-col flex-wrap rounded-lg ${bgColor} p-8 shadow-lg sm:flex-nowrap sm:items-center sm:justify-center sm:gap-3 sm:pr-8 md:gap-6 md:px-8`}
        >
          <h2 className="text-xl text-neutral-100 md:text-2xl">
            {icon} {text}
          </h2>
          {content}
          {homeButton && (
            <Button
              content={
                <p>
                  Volver al Inicio <FontAwesomeIcon icon={faHome} size="xl" />
                </p>
              }
              type="button"
              color="negro"
              textSize="text-lg"
              callback={callback}
            />
          )}
        </div>
      </div>
    </div>
  );
};
