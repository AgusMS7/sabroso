import { faFaceSadCry, faHome } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from '../../components/Botones/Button';
import { useNavigate } from 'react-router-dom';

export const NotFoundView = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 py-6 sm:py-8 lg:py-12">
      <div className="mx-auto max-w-screen-lg px-4 md:px-8">
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="flex flex-col items-center justify-center sm:items-start md:py-24 lg:py-32">
            {/* Error Badge */}
            <div className="mb-6 inline-flex items-center rounded-full bg-amber-500/20 px-4 py-2 border border-amber-500/30">
              <FontAwesomeIcon icon={faFaceSadCry} className="mr-2 text-amber-400" />
              <span className="text-sm font-semibold uppercase text-amber-400 tracking-wide">
                Error 404
              </span>
            </div>

            {/* Main Title */}
            <h1 className="mb-4 text-center text-3xl lg:text-4xl font-bold text-white sm:text-left leading-tight">
              ¡Parece que te perdiste!
            </h1>

            {/* Subtitle */}
            <p className="mb-8 text-center text-lg text-gray-300 sm:text-left max-w-md leading-relaxed">
              La página que buscas no existe o ha sido movida. No te preocupes, te ayudamos a encontrar el camino de vuelta.
            </p>

            {/* Action Button */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                content={
                  <span className='flex gap-3 items-center font-medium'>
                    <FontAwesomeIcon icon={faHome} size="lg" />
                    Volver al inicio
                  </span>
                }
                color="amarillo"
                callback={() => navigate('/')}
                type="button"
              />
            </div>
          </div>

          {/* Image Section */}
          <div className="relative h-80 overflow-hidden rounded-2xl bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 shadow-2xl md:h-auto">
            <img
              src="https://th.bing.com/th/id/OIP.Luz1-U8J0zTbkjwgM-lylQHaFj?w=600&h=450&rs=1&pid=ImgDetMain"
              loading="lazy"
              alt="Página no encontrada"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-amber-600/40 to-orange-600/40 mix-blend-multiply"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 via-transparent to-transparent"></div>
            
            {/* Decorative Element */}
            <div className="absolute bottom-6 left-6 right-6">
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
                <p className="text-white/90 text-sm font-medium">
                  &quot;El mejor sabor te está esperando en casa&quot;
                </p>
                <p className="text-white/70 text-xs mt-1">
                  - Sabroso
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
