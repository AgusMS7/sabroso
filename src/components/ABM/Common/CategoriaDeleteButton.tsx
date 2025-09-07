import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTriangleExclamation, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { ConfirmationModal } from '../../Modal/ConfirmationModal';
import { categoriaService } from '../../../API/Services/CategoriaService';

interface Props {
  id: string;
  denominacion: string;
  onConfirmDelete: () => void;
  buttonClassName?: string;
}

export const CategoriaDeleteButton = ({ id, denominacion, onConfirmDelete, buttonClassName }: Props) => {
  const [mode, setMode] = useState<'idle' | 'confirm' | 'blocked'>('idle');

  const handleClick = async () => {
    try {
      const tiene = await categoriaService.tieneArticulos(id);
      setMode(tiene ? 'blocked' : 'confirm');
    } catch {
      setMode('confirm');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClassName || 'text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors'}
        title="Eliminar Categoría"
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button>

      {mode === 'confirm' && (
        <ConfirmationModal
          triggerButtonContent={<></>}
          callback={() => { onConfirmDelete(); }}
          contentText={`¿Eliminar la categoría "${denominacion}"?`}
          confirmationText="Eliminar"
          aditionalInfo={`Esta acción eliminará la categoría y no se puede deshacer.`}
          triggerButtonClassName="hidden"
        />
      )}

      {mode === 'blocked' && (
        <ConfirmationModal
          triggerButtonContent={<></>}
          callback={() => { /* solo cerrar */ }}
          contentText={`No se puede eliminar "${denominacion}"`}
          confirmationText="Entendido"
          aditionalInfo={<div className="text-text-dark-secondary text-sm">
            <p className="flex items-center gap-2 text-accent-magenta font-medium">
              <FontAwesomeIcon icon={faTriangleExclamation} />
              Esta categoría tiene productos asociados.
            </p>
            <p className="mt-1">Primero elimina o reasigna los productos a otra categoría.</p>
          </div>}
          triggerButtonClassName="hidden"
          hideCancel
        />
      )}
    </>
  );
};

export default CategoriaDeleteButton;
