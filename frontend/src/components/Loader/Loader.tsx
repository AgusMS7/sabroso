import { MoonLoader } from 'react-spinners';
import { Button } from '../Botones/Button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';

interface LoaderInterface {
  texto?: string;
  closeLoading?: React.Dispatch<React.SetStateAction<boolean>>;
  showCloseLoading?: boolean;
}

export const Loader = (loader: LoaderInterface) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-dark-primary/90 backdrop-blur-sm p-4">
      {loader.showCloseLoading && (
        <div className="absolute top-6 right-6">
          <Button
            className="bg-dark-surface/80 hover:bg-dark-surface text-text-dark-secondary hover:text-accent-cyan py-2 px-4 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out flex items-center gap-2 text-sm"
            type="button"
            callback={() => {
              if (loader.closeLoading) {
                loader.closeLoading(false);
              }
            }}
            title="Cancelar carga"
            content={
              <>
                <FontAwesomeIcon icon={faXmark} size="lg" />
                <span className='hidden sm:inline'>Cancelar</span>
              </>
            }
          />
        </div>
      )}
      <MoonLoader color={'#00FFFF'} size={80} speedMultiplier={0.7} />
      <h2 className="text-2xl md:text-3xl font-display text-text-dark-primary text-center">{loader.texto}</h2>
    </div>
  );
};
